"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Hls from "hls.js";
import { createClient } from "@/lib/supabase/client";

type Episode = { id: string; drama_id: string; episode_number: number; title: string | null; duration_seconds: number | null; is_premium: boolean };
type Drama = { id: string; title: string; poster_url: string | null; banner_url: string | null };

export default function Watch() {
  const params = useParams<{ episodeId: string }>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const lastSavedRef = useRef(0);
  const resumeAtRef = useRef(0);
  const resumeAppliedRef = useRef(false);
  const viewRecordedRef = useRef(false);
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [drama, setDrama] = useState<Drama | null>(null);
  const [streamUrl, setStreamUrl] = useState("");
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [levels, setLevels] = useState<{ height: number; index: number }[]>([]);
  const [quality, setQuality] = useState(-1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        viewRecordedRef.current = false;
        const sb = createClient();
        const { data: { user } } = await sb.auth.getUser();
        if (cancelled) return;
        setUserId(user?.id || null);
        resumeAtRef.current = 0;
        resumeAppliedRef.current = false;

        const { data: ep, error: episodeError } = await sb
          .from("episodes")
          .select("id,drama_id,episode_number,title,duration_seconds,is_premium")
          .eq("id", params.episodeId)
          .single();
        if (episodeError || !ep) throw new Error("Episode tidak ditemukan atau belum dipublikasikan.");

        if (user) {
          const { data: savedProgress } = await sb.from("watch_history")
            .select("progress_seconds,completed")
            .eq("user_id", user.id).eq("episode_id", ep.id).maybeSingle();
          if (savedProgress && !savedProgress.completed) {
            resumeAtRef.current = Math.max(0, Number(savedProgress.progress_seconds) || 0);
          }
        }

        if (ep.is_premium) {
          if (!user) throw new Error("Episode Premium. Silakan masuk terlebih dahulu.");
          // Sync expiry on the server before checking the customer's entitlement.
          const { error: syncError } = await sb.rpc("sync_my_premium_expiry");
          if (syncError) throw new Error("Status Premium belum dapat diverifikasi. Coba muat ulang.");
          const { data: profile, error: profileError } = await sb
            .from("profiles")
            .select("role,premium_status,premium_expires_at")
            .eq("id", user.id)
            .single();
          const expiry = profile?.premium_expires_at ? new Date(profile.premium_expires_at).getTime() : null;
          const isOwner = profile?.role === "owner";
          const stillActive = isOwner || (profile?.premium_status === "active" &&
            (expiry === null || (Number.isFinite(expiry) && expiry > Date.now())));
          if (profileError || !stillActive) {
            throw new Error("Episode ini khusus pelanggan Premium yang masih aktif.");
          }
        }

        const { data: stream, error: streamError } = await sb
          .from("episode_streams").select("video_hls_url").eq("episode_id", ep.id).single();
        if (streamError || !stream?.video_hls_url) {
          throw new Error("Sumber video belum tersedia atau akses streaming tidak diizinkan.");
        }
        let playbackUrl = stream.video_hls_url;
        if (!playbackUrl.startsWith("http://") && !playbackUrl.startsWith("https://")) {
          const { data: signed, error: signedError } = await sb.storage
            .from("drama-videos")
            .createSignedUrl(playbackUrl, 4 * 60 * 60);
          if (signedError || !signed?.signedUrl) {
            throw new Error("Akses file video gagal dibuat. Periksa izin penyimpanan.");
          }
          playbackUrl = signed.signedUrl;
        }
        const { data: d } = await sb
          .from("drama").select("id,title,poster_url,banner_url").eq("id", ep.drama_id).single();
        if (cancelled) return;
        setEpisode(ep as Episode);
        setDrama(d as Drama | null);
        setStreamUrl(playbackUrl);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Episode tidak tersedia.");
      }
    })();
    return () => { cancelled = true; };
  }, [params.episodeId]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;
    let hls: Hls | null = null;
    const isMp4 = (() => {
      try { return new URL(streamUrl).pathname.toLowerCase().endsWith(".mp4"); }
      catch { return streamUrl.toLowerCase().split("?")[0].endsWith(".mp4"); }
    })();
    if (isMp4) {
      video.src = streamUrl;
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
    } else if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLevels(hls?.levels.map((level, index) => ({ height: level.height, index })) || []);
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) setError("Video gagal dimuat. Periksa URL HLS dan izin CORS penyedia video.");
      });
    } else {
      setError("Browser ini tidak mendukung pemutaran HLS.");
    }
    return () => {
      hls?.destroy();
      hlsRef.current = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [streamUrl]);

  const isArchiveEmbed = streamUrl.includes("archive.org/embed/");

  function changeQuality(value: string) {
    const selected = Number(value);
    setQuality(selected);
    if (hlsRef.current) hlsRef.current.currentLevel = selected;
  }

  async function saveProgress(currentTime: number, duration: number) {
    if (!userId || !episode || currentTime < 1 || currentTime - lastSavedRef.current < 15) return;
    lastSavedRef.current = currentTime;
    const { error: saveError } = await createClient().from("watch_history").upsert({
      user_id: userId,
      episode_id: episode.id,
      progress_seconds: Math.floor(currentTime),
      completed: Number.isFinite(duration) && duration > 0 && currentTime >= duration - 5,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,episode_id" });
    if (saveError) console.error("DRAMAX watch history:", saveError.message);
  }

  return (
    <main className="watch-page">
      <header><Link href={drama ? "/drama/" + drama.id : "/"}>← Kembali</Link><b>DRAMAX</b></header>
      {error ? (
        <div className="watch-error"><p>{error}</p><Link href="/premium">Lihat Premium</Link></div>
      ) : episode && streamUrl ? (
        <>
          {isArchiveEmbed ? (
            <div className="video-wrap">
              <iframe src={streamUrl} title={drama?.title || "Pemutar video DRAMAX"} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen style={{ width: "100%", aspectRatio: "16 / 9", border: 0, background: "#000" }} />
            </div>
          ) : <>
          <div className="video-wrap">
            <video
              ref={videoRef}
              controls
              playsInline
              onPlay={() => {
                if (!viewRecordedRef.current && episode) {
                  viewRecordedRef.current = true;
                  void createClient().rpc("record_episode_view", {
                    target_episode_id: episode.id,
                    target_view_key: crypto.randomUUID(),
                  }).then(({ error: viewError }) => {
                    if (viewError) console.error("DRAMAX view analytics:", viewError.message);
                  });
                }
              }}
              preload="metadata"
              onLoadedMetadata={(event) => {
                setError("");
                const video = event.currentTarget;
                const saved = resumeAtRef.current;
                if (!resumeAppliedRef.current && saved > 10 && (!Number.isFinite(video.duration) || saved < video.duration - 10)) {
                  video.currentTime = saved;
                  resumeAppliedRef.current = true;
                }
              }}
              onError={() => {
                const code = videoRef.current?.error?.code;
                const reason = code === 2 ? "Koneksi terputus saat mengambil video." : code === 3 ? "Format atau data video tidak dapat dibaca." : code === 4 ? "File video tidak ditemukan atau formatnya tidak didukung." : "Video gagal dimuat. Periksa sumber video dan koneksi internet.";
                setError(reason);
              }}
              poster={drama?.banner_url || drama?.poster_url || undefined}
              onTimeUpdate={(event) => {
                void saveProgress(event.currentTarget.currentTime, event.currentTarget.duration);
              }}
              onEnded={(event) => {
                void saveProgress(event.currentTarget.duration, event.currentTarget.duration);
              }}
            />
          </div>
          {levels.length > 0 && (
            <label className="quality-select">Kualitas video
              <select value={quality} onChange={(event) => changeQuality(event.target.value)}>
                <option value={-1}>Otomatis</option>
                {levels.map(level => <option key={level.index} value={level.index}>{level.height}p</option>)}
              </select>
            </label>
          )}
          <section className="watch-info">
            <span className="eyebrow">EPISODE {episode.episode_number}</span>
            <h1>{episode.title || ("Episode " + episode.episode_number)}</h1>
            <p>{drama?.title}</p>
          </section>
          </>}
        </>
      ) : <div className="watch-error"><p>Memuat episode...</p></div>}
    </main>
  );
}
