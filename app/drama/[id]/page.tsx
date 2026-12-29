"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Heart, Play, Lock, Star, Flag, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function getYouTubeEmbedUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    let videoId = "";
    if (url.hostname === "youtu.be" || url.hostname === "www.youtu.be") {
      videoId = url.pathname.slice(1).split("/")[0];
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") videoId = url.searchParams.get("v") || "";
      else if (url.pathname.startsWith("/embed/") || url.pathname.startsWith("/shorts/")) videoId = url.pathname.split("/")[2] || "";
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(videoId)
      ? "https://www.youtube-nocookie.com/embed/" + videoId
      : null;
  } catch {
    return null;
  }
}

export default function DramaDetail() {
  const params = useParams<{ id: string }>();
  const [drama, setDrama] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sb = createClient();
        const { data: d, error: dramaError } = await sb.from("drama").select("*").eq("id", params.id).single();
        if (dramaError) throw dramaError;
        const { data: eps, error: episodesError } = await sb.from("episodes").select("*")
          .eq("drama_id", params.id).not("published_at", "is", null).order("episode_number");
        if (episodesError) throw episodesError;
        const { data: { user } } = await sb.auth.getUser();
        let isFavorite = false;
        if (user) {
          const { data: f } = await sb.from("favorites").select("drama_id")
            .eq("user_id", user.id).eq("drama_id", params.id).maybeSingle();
          isFavorite = !!f;
        }
        if (active) {
          setDrama(d);
          setEpisodes(eps || []);
          setFavorite(isFavorite);
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Drama tidak ditemukan.");
      }
    })();
    return () => { active = false; };
  }, [params.id]);

  async function toggle() {
    const sb = createClient();
    const { data: { user }, error: authError } = await sb.auth.getUser();
    if (authError) {
      setError("Status login tidak dapat diperiksa. Coba lagi.");
      return;
    }
    if (!user) {
      location.href = "/login";
      return;
    }
    setError("");
    if (favorite) {
      const { error: deleteError } = await sb.from("favorites").delete()
        .eq("user_id", user.id).eq("drama_id", params.id);
      if (deleteError) {
        setError("Favorit gagal diperbarui: " + deleteError.message);
        return;
      }
      setFavorite(false);
    } else {
      const { error: insertError } = await sb.from("favorites").insert({ user_id: user.id, drama_id: params.id });
      if (insertError) {
        setError("Favorit gagal disimpan: " + insertError.message);
        return;
      }
      setFavorite(true);
    }
  }

  const embedUrl = getYouTubeEmbedUrl(drama?.official_watch_url);

  return (
    <main className="detail-page">
      <header className="detail-top">
        <Link href="/"><ArrowLeft /> DRAMAX</Link>
        <button className="outline-btn" onClick={toggle}><Heart size={16} />{favorite ? "Tersimpan" : "Favorit"}</button>
      </header>
      {error && <p className="center">{error}</p>}
      {drama && <>
        <section className="detail-hero" style={{ backgroundImage: "linear-gradient(90deg,#09080f 5%,rgba(9,8,15,.82) 50%,rgba(9,8,15,.2)),url(" + (drama.banner_url || drama.poster_url || "") + ")" }}>
          <div>
            <span className="eyebrow">{drama.country} · {(drama.genre || []).join(" / ")}</span>
            <h1>{drama.title}</h1>
            <p>{drama.synopsis}</p>
            <span className="tag">{drama.is_premium ? "PREMIUM" : "GRATIS"}</span>
            {drama.official_watch_url && !embedUrl && (
              <a className="primary" href={drama.official_watch_url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 16 }}>
                Tonton di Sumber Resmi <ExternalLink size={15} />
              </a>
            )}
          </div>
        </section>

        {embedUrl && (
          <section className="episode-section" aria-label="Pemutar video resmi">
            <h2>Tonton langsung di DRAMAX</h2>
            <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", overflow: "hidden", borderRadius: 14, background: "#000" }}>
              <iframe
                src={embedUrl}
                title={"Pemutar resmi " + drama.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
              />
            </div>
            <p className="muted" style={{ marginTop: 10 }}>Video diputar melalui pemutar resmi YouTube. Jika pemilik video menonaktifkan penyematan, gunakan sumber resmi.</p>
            <a href={drama.official_watch_url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 8 }}>
              Buka sumber resmi <ExternalLink size={14} />
            </a>
          </section>
        )}

        <section className="detail-community-links">
          <Link href={"/drama/" + params.id + "/reviews"}><Star size={16} /> Ulasan</Link>
          <Link href={"/drama/" + params.id + "/report"}><Flag size={16} /> Laporkan masalah</Link>
        </section>
        <section className="episode-section">
          <h2>Daftar Episode <small>{episodes.length} episode</small></h2>
          <div className="episode-list">
            {episodes.map(ep => (
              <Link className="episode-row" href={"/watch/" + ep.id} key={ep.id}>
                <span className="episode-number">{ep.episode_number}</span>
                <span><b>{"Episode " + ep.episode_number}</b><small>{ep.duration_seconds ? Math.round(ep.duration_seconds / 60) + " menit" : "Drama pendek"}</small></span>
                {ep.is_premium ? <Lock size={16} /> : <Play size={16} />}
              </Link>
            ))}
          </div>
          {!episodes.length && <p className="muted">{drama.official_watch_url ? "Tayangan tersedia melalui sumber resmi di atas." : "Belum ada episode yang dipublikasikan."}</p>}
        </section>
      </>}
    </main>
  );
}
