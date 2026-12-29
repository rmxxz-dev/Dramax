"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, Camera, Check, Copy, Crown, Download, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type MemberProfile = {
  display_name: string | null;
  username?: string | null;
  role: string;
  premium_status: string;
  premium_expires_at: string | null;
  avatar_url: string | null;
  member_number: string | null;
  member_since: string | null;
};

const dateLabel = (value: string | null) => value
  ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
  : "—";

export default function MemberCardPage() {
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showBack, setShowBack] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    let active = true;
    setOrigin(window.location.origin);
    (async () => {
      const sb = createClient();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { window.location.replace("/login"); return; }
      setEmail(user.email || "");
      const { data, error: readError } = await sb.from("profiles")
        .select("display_name,username,role,premium_status,premium_expires_at,avatar_url,member_number,member_since")
        .eq("id", user.id).maybeSingle();
      if (!active) return;
      if (readError) setError("Profil member belum bisa dimuat: " + readError.message);
      else if (data) setProfile(data as MemberProfile);
      else setError("Data profil belum ditemukan.");
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const isOwner = profile?.role === "owner" || profile?.role === "developer";
  const isActive = isOwner || (profile?.premium_status === "active" &&
    (!profile?.premium_expires_at || new Date(profile.premium_expires_at).getTime() > Date.now()));
  const tier = isOwner ? "OWNER" : isActive ? "PREMIUM MEMBER" : "DRAMAX MEMBER";
  const status = isActive ? "ACTIVE MEMBER" : "STANDARD MEMBER";
  const memberNo = profile?.member_number || "DRX-PENDING";
  const verifyUrl = origin ? origin + "/member-card/verify/" + encodeURIComponent(memberNo) : "";

  const initials = useMemo(() => (profile?.display_name || email.split("@")[0] || "D").slice(0, 1).toUpperCase(), [profile?.display_name, email]);

  async function uploadAvatar(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Foto harus berformat JPG, PNG, atau WEBP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { setBusy(false); window.location.replace("/login"); return; }
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = user.id + "/" + crypto.randomUUID() + "." + ext;
    const { error: uploadError } = await sb.storage.from("profile-avatars").upload(path, file, {
      contentType: file.type, cacheControl: "3600", upsert: false
    });
    if (uploadError) { setBusy(false); setError("Foto gagal diunggah: " + uploadError.message); return; }
    const url = sb.storage.from("profile-avatars").getPublicUrl(path).data.publicUrl;
    const { error: saveError } = await sb.rpc("update_my_profile", {
      p_display_name: profile?.display_name || email.split("@")[0] || "Member DRAMAX",
      p_avatar_url: url
    });
    if (saveError) {
      await sb.storage.from("profile-avatars").remove([path]);
      setBusy(false); setError("Foto terunggah tetapi belum tersimpan ke profil: " + saveError.message); return;
    }
    setProfile(current => current ? { ...current, avatar_url: url } : current);
    setBusy(false); setNotice("Foto profil berhasil diperbarui.");
  }

  async function shareCard() {
    const text = "Kartu Member DRAMAX · " + memberNo + " · " + verifyUrl;
    try {
      if (navigator.share) await navigator.share({ title: "DRAMAX Member Card", text, url: verifyUrl });
      else { await navigator.clipboard.writeText(text); setNotice("Tautan kartu member disalin."); }
    } catch { /* User may close the native share sheet. */ }
  }

  async function copyNumber() {
    await navigator.clipboard.writeText(memberNo);
    setNotice("Nomor member berhasil disalin.");
  }

  if (loading) return <main className="member-card-page"><p>Menyiapkan kartu member...</p></main>;

  return (
    <main className="member-card-page">
      <header className="member-card-topbar">
        <Link href="/profile"><ArrowLeft size={17}/> Profil Saya</Link>
        <span>DRA<strong>MAX</strong> MEMBER</span>
      </header>
      <section className="member-card-intro">
        <span className="eyebrow">DIGITAL MEMBERSHIP ID</span>
        <h1>Kartu Member DRAMAX</h1>
        <p>Kartu identitas digital akun DRAMAX kamu. Foto dan status keanggotaan mengikuti profil akun.</p>
      </section>
      {error && <p className="notice error">{error}</p>}
      {notice && <p className="notice success">{notice}</p>}

      <section className={"drx-member-card " + (isActive ? "is-premium" : "is-standard")}>
        <div className="drx-card-glow"/>
        <div className="drx-card-head">
          <div className="drx-card-brand">DRA<span>MAX</span><small>DIGITAL MEMBER CARD</small></div>
          <span className="drx-card-tier"><Crown size={13}/>{tier}</span>
        </div>
        {!showBack ? (
          <>
            <div className="drx-card-main">
              <div className="drx-card-avatar">
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="Foto profil member"/> : <span>{initials}</span>}
                <i><BadgeCheck size={15}/></i>
              </div>
              <div className="drx-card-person">
                <small>MEMBER NAME</small>
                <h2>{profile?.display_name || "Member DRAMAX"}</h2>
                <p>@{profile?.username || email.split("@")[0] || "member"}</p>
                <strong><ShieldCheck size={13}/>{status}</strong>
              </div>
            </div>
            <div className="drx-card-details">
              <div><small>MEMBER NUMBER</small><b>{memberNo}</b></div>
              <div><small>MEMBER SINCE</small><b>{dateLabel(profile?.member_since || null)}</b></div>
              <div><small>VALID UNTIL</small><b>{isOwner ? "LIFETIME" : isActive ? dateLabel(profile?.premium_expires_at || null) : "STANDARD ACCESS"}</b></div>
            </div>
          </>
        ) : (
          <div className="drx-card-back">
            <div className="drx-card-qr">
              {verifyUrl ? <img src={"https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=" + encodeURIComponent(verifyUrl)} alt="QR verifikasi kartu member"/> : <span>QR</span>}
            </div>
            <div className="drx-card-back-copy">
              <span>MEMBERSHIP VERIFICATION</span>
              <h2>Scan to verify</h2>
              <p>Gunakan QR untuk membuka halaman verifikasi kartu member DRAMAX.</p>
              <b>{memberNo}</b>
            </div>
          </div>
        )}
        <div className="drx-card-footer"><span>THIS CARD BELONGS TO A DRAMAX MEMBER</span><Sparkles size={16}/></div>
      </section>

      <div className="drx-card-actions">
        <button type="button" className="outline-btn" onClick={() => setShowBack(value => !value)}><RefreshCw size={15}/>{showBack ? "Lihat depan kartu" : "Lihat belakang kartu"}</button>
        <button type="button" className="outline-btn" onClick={shareCard}><Copy size={15}/>Bagikan kartu</button>
        <button type="button" className="loginbtn" onClick={() => window.print()}><Download size={15}/>Simpan / cetak kartu</button>
      </div>

      <section className="drx-card-photo-panel">
        <div className="drx-card-photo-preview">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="Foto profil saat ini"/> : <span>{initials}</span>}
        </div>
        <div><b>Foto profil kartu</b><p>Unggah foto sendiri dari galeri. JPG, PNG, atau WEBP maksimal 5 MB.</p>
          <label className="outline-btn drx-upload-label"><Camera size={15}/>{busy ? "Mengunggah..." : profile?.avatar_url ? "Ganti foto" : "Unggah foto"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => { void uploadAvatar(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
        </div>
      </section>
      <button type="button" className="drx-copy-number" onClick={copyNumber}><Check size={15}/> Salin nomor member {memberNo}</button>
      <p className="drx-card-footnote">Kartu ini menampilkan status keanggotaan saat data akun terakhir dimuat. Status Premium diperbarui otomatis oleh sistem setelah transaksi disetujui atau masa aktif berakhir.</p>
    </main>
  );
}
