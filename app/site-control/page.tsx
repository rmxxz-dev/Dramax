"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type SiteSetting = { id: number; is_online: boolean; reason: string; updated_at: string | null };

export default function SiteControlPage() {
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [setting, setSetting] = useState<SiteSetting | null>(null);
  const [reasonType, setReasonType] = useState("Maintenance");
  const [reasonDetail, setReasonDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { window.location.assign("/login"); return; }
    const { data: profile } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (!profile || !["admin", "owner"].includes(profile.role)) {
      setError("Akses ditolak. Halaman ini hanya untuk Admin dan Owner.");
      setReady(true);
      return;
    }
    setAllowed(true);
    const { data, error: readError } = await sb.from("site_control").select("id,is_online,reason,updated_at").eq("id", 1).maybeSingle();
    if (readError) setError("Tabel kontrol belum tersedia. Jalankan SQL supabase/site_control.sql. " + readError.message);
    else if (data) {
      setSetting(data as SiteSetting);
      const saved = data.reason || "";
      const known = ["Maintenance", "Update", "Perbaikan", "Sedang Ada Gangguan", "Peningkatan Sistem", "Pemeliharaan Server", "Pemeliharaan Database", "Peningkatan Keamanan", "Optimasi Performa", "Persiapan Fitur Baru", "Kendala Jaringan", "Pemulihan Layanan", "Penyesuaian Layanan", "Lainnya"];
      const match = known.find((item) => saved === item || saved.startsWith(item + " — "));
      setReasonType(match || "Maintenance");
      setReasonDetail(match ? saved.slice(match.length).replace(/^ — /, "") : saved);
    }
    else setError("Pengaturan belum dibuat. Jalankan SQL supabase/site_control.sql di Supabase.");
    setReady(true);
  }

  useEffect(() => { void load(); }, []);

  async function changeStatus(isOnline: boolean) {
    if (!setting) return;
    const fullReason = [reasonType, reasonDetail.trim()].filter(Boolean).join(" — ");
    if (!isOnline && !reasonType) { setError("Pilih alasan sebelum mematikan website."); return; }
    const promptText = isOnline ? "Nyalakan kembali DRAMAX untuk semua pengunjung?" : "Matikan DRAMAX dan tampilkan halaman maintenance kepada pengunjung?";
    if (!window.confirm(promptText)) return;
    setBusy(true); setError(""); setNotice("");
    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    const { data, error: updateError } = await sb.from("site_control")
      .update({ is_online: isOnline, reason: isOnline ? "" : fullReason, updated_at: new Date().toISOString(), updated_by: user?.id ?? null })
      .eq("id", 1).select("id,is_online,reason,updated_at").single();
    setBusy(false);
    if (updateError || !data) { setError(updateError?.message || "Gagal menyimpan status website."); return; }
    setSetting(data as SiteSetting); setReasonType("Maintenance"); setReasonDetail("");
    setNotice(isOnline ? "DRAMAX berhasil dinyalakan kembali." : "DRAMAX dimatikan untuk pengunjung.");
  }

  if (!ready) return <main className="site-control-page"><p>Memeriksa akses...</p></main>;
  if (!allowed) return <main className="site-control-page"><section className="site-control-card"><h1>Akses ditolak</h1><p>{error}</p><Link href="/">Kembali ke DRAMAX</Link></section></main>;

  return <main className="site-control-page">
    <header className="site-control-top"><Link href="/" className="welcome-brand">DRA<span>MAX</span></Link><Link href="/admin">Dashboard Pengelola</Link></header>
    <section className="site-control-card">
      <span className="eyebrow">DRAMAX SYSTEM CONTROL</span>
      <h1>Kontrol Website</h1>
      <p className="muted">Atur status layanan DRAMAX dari halaman terpisah, tanpa masuk ke Dashboard Owner.</p>
      {error && <p className="notice error">{error}</p>}
      {notice && <p className="notice success">{notice}</p>}
      {setting && <>
        <div className={"site-status " + (setting.is_online ? "online" : "offline")}><span className="site-status-dot" /><div><small>STATUS WEBSITE</small><strong>{setting.is_online ? "WEBSITE AKTIF" : "WEBSITE DIMATIKAN"}</strong></div></div>
        {!setting.is_online && <div className="site-current-reason"><small>ALASAN SAAT INI</small><p>{setting.reason || "Tidak ada keterangan."}</p></div>}
        <div className="site-reason-label"><label htmlFor="site-reason-type">Alasan mematikan website</label><select id="site-reason-type" value={reasonType} onChange={e => setReasonType(e.target.value)}><option value="Maintenance">Maintenance</option><option value="Update">Update</option><option value="Perbaikan">Perbaikan</option><option value="Sedang Ada Gangguan">Sedang Ada Gangguan</option><option value="Peningkatan Sistem">Peningkatan Sistem</option><option value="Pemeliharaan Server">Pemeliharaan Server</option><option value="Pemeliharaan Database">Pemeliharaan Database</option><option value="Peningkatan Keamanan">Peningkatan Keamanan</option><option value="Optimasi Performa">Optimasi Performa</option><option value="Persiapan Fitur Baru">Persiapan Fitur Baru</option><option value="Kendala Jaringan">Kendala Jaringan</option><option value="Pemulihan Layanan">Pemulihan Layanan</option><option value="Penyesuaian Layanan">Penyesuaian Layanan</option><option value="Lainnya">Lainnya</option></select><textarea rows={3} maxLength={400} value={reasonDetail} onChange={e => setReasonDetail(e.target.value)} placeholder="Tambahkan keterangan (opsional), misalnya: pembaruan sistem dan peningkatan keamanan." /></div>
        <div className="site-control-actions">
          <button type="button" disabled={busy || !setting.is_online} onClick={() => void changeStatus(false)} className="site-off-button">{busy ? "Menyimpan..." : "Matikan Website"}</button>
          <button type="button" disabled={busy || setting.is_online} onClick={() => void changeStatus(true)} className="site-on-button">{busy ? "Menyimpan..." : "Nyalakan Website"}</button>
        </div>
        <p className="site-control-note">Hanya Admin dan Owner yang dapat mengubah status. Halaman login dan kontrol tetap tersedia untuk pengelola.</p>
        {setting.updated_at && <small className="site-updated">Terakhir diperbarui: {new Date(setting.updated_at).toLocaleString("id-ID")}</small>}
      </>}
    </section>
  </main>;
}
