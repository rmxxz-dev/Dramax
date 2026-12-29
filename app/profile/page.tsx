"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, BadgeCheck, Bell, Bookmark, Clapperboard, Clock3, Crown,
  CreditCard, Edit3, Film, History, LockKeyhole, LogOut, Mail,
  ShieldCheck, Sparkles, UserRound, X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ProfileData = {
  display_name: string | null;
  username?: string | null;
  role: string;
  premium_status: string;
  premium_expires_at: string | null;
  avatar_url?: string | null;
};

export default function Profile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [counts, setCounts] = useState({ history: 0, favorites: 0, purchases: 0 });

  const initials = useMemo(() => {
    const value = profile?.display_name?.trim() || email.split("@")[0] || "D";
    return value.slice(0, 1).toUpperCase();
  }, [profile?.display_name, email]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const supabase = createClient();
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          window.location.replace("/login");
          return;
        }
        if (!active) return;
        setEmail(user.email ?? "");
        setName(user.user_metadata?.full_name || user.user_metadata?.name || "");

        const [{ data: profileData, error: profileError }, history, favorites, purchases] = await Promise.all([
          supabase.from("profiles")
            .select("display_name, username, role, premium_status, premium_expires_at, avatar_url")
            .eq("id", user.id).maybeSingle(),
          supabase.from("watch_history").select("episode_id", { count: "exact", head: true }),
          supabase.from("favorites").select("drama_id", { count: "exact", head: true }),
          supabase.from("premium_orders").select("id", { count: "exact", head: true })
        ]);
        if (!active) return;

        if (profileError) {
          console.error("DRAMAX profile query failed:", profileError);
          setError(`Data profil gagal dimuat (${profileError.code || "tanpa kode"}): ${profileError.message}`);
        } else if (!profileData) {
          setError("Data profil akun belum ditemukan di database. Akun tetap aman dan kamu tetap bisa menggunakan menu yang tersedia.");
        } else {
          setProfile(profileData as ProfileData);
          setName(profileData.display_name || "");
        }
        setCounts({
          history: history.count || 0,
          favorites: favorites.count || 0,
          purchases: purchases.count || 0
        });
        void supabase.rpc("sync_my_premium_expiry");
      } catch (cause) {
        if (active) {
          const message = cause instanceof Error ? cause.message : "Kesalahan tidak diketahui";
          setError(`Terjadi kendala saat memuat akun: ${message}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, []);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      setError("Nama harus terdiri dari 2 sampai 80 karakter.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    const { error: saveError } = await createClient().rpc("update_my_profile", {
      p_display_name: cleanName,
      p_avatar_url: profile?.avatar_url ?? null
    });
    setSaving(false);
    if (saveError) {
      setError("Nama belum bisa disimpan: " + saveError.message);
      return;
    }
    setProfile(current => current ? { ...current, display_name: cleanName } : {
      display_name: cleanName, role: "member", premium_status: "free", premium_expires_at: null
    });
    setNotice("Nama profil berhasil diperbarui.");
    setEditOpen(false);
  }

  async function sendPasswordReset() {
    if (!email) return;
    setError("");
    setNotice("");
    const { error: resetError } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/reset-password"
    });
    if (resetError) setError("Tautan keamanan gagal dikirim: " + resetError.message);
    else setNotice("Tautan untuk mengganti password sudah diminta. Periksa email dan folder spam.");
  }

  async function logout() {
    await createClient().auth.signOut();
    window.location.replace("/");
  }

  const role = profile?.role ?? "member";
  const premiumStatus = profile?.premium_status ?? "free";
  const isOwner = role === "owner";
  const isPremium = isOwner || (premiumStatus === "active" &&
    (!profile?.premium_expires_at || new Date(profile.premium_expires_at).getTime() > Date.now()));
  const roleLabel = role === "owner" ? "Owner" : role === "developer" ? "Developer" : role === "admin" ? "Admin" : "Member";

  return (
    <main className="profile-page">
      <header className="profile-topbar">
        <Link href="/" className="profile-brand"><ArrowLeft size={17}/><span>DRA<strong>MAX</strong></span></Link>
        <span className="profile-top-label">AKUN SAYA</span>
      </header>

      <div className="profile-wrap">
        <div className="profile-heading">
          <div><span className="profile-eyebrow">PERSONAL SPACE</span><h1>Profil Saya</h1><p>Kelola akun dan nikmati pengalaman DRAMAX.</p></div>
          <Link href="/" className="profile-home-link"><Clapperboard size={16}/> Jelajahi drama</Link>
        </div>

        {notice && <div className="profile-notice success" role="status"><BadgeCheck size={17}/>{notice}</div>}
        {error && <div className="profile-notice warning" role="status">{error}</div>}

        {loading ? <section className="profile-loading">Menyiapkan ruang akun kamu...</section> : <>
          <section className="profile-hero-card">
            <div className="profile-avatar">
              {profile?.avatar_url ? <img src={profile.avatar_url} alt="Foto profil"/> : <span>{initials}</span>}
              <i><BadgeCheck size={15}/></i>
            </div>
            <div className="profile-identity">
              <span className="profile-eyebrow">AKUN DRAMAX</span>
              <h2>{profile?.display_name || "Pengguna DRAMAX"}</h2>
              <p><Mail size={14}/>{email}</p>
              {profile?.username && <p><UserRound size={14}/>@{profile.username}</p>}
              <div className="profile-pills"><span><ShieldCheck size={13}/>{roleLabel}</span><span className={isPremium ? "premium-pill active" : "premium-pill"}><Crown size={13}/>{isOwner ? "Owner · Premium Lifetime" : isPremium ? "Premium aktif" : "Paket Free"}</span></div>
            </div>
            <button className="profile-edit-btn" onClick={() => { setName(profile?.display_name || ""); setEditOpen(true); }}><Edit3 size={15}/> Edit profil</button>
          </section>

          <section className="profile-membership">
            <div className="membership-icon"><Crown size={23}/></div>
            <div className="membership-copy"><span>KEANGGOTAAN</span><h3>{isOwner ? "Premium Owner Seumur Hidup" : isPremium ? "DRAMAX Premium" : "Nikmati lebih banyak dengan Premium"}</h3><p>{isOwner ? "Semua episode Premium terbuka permanen untuk akun Owner. Tidak perlu pembayaran atau perpanjangan." : isPremium && profile?.premium_expires_at ? "Aktif sampai " + new Date(profile.premium_expires_at).toLocaleDateString("id-ID", { dateStyle: "long" }) : "Buka akses drama Premium dan pengalaman menonton lebih lengkap."}</p></div>
            {!isPremium && <Link href="/premium" className="membership-button">Upgrade <Sparkles size={15}/></Link>}
          </section>

          <section className="profile-section">
            <div className="profile-section-title"><div><span className="profile-eyebrow">YOUR ACTIVITY</span><h3>Aktivitas Saya</h3></div></div>
            <div className="profile-stat-grid">
              <Link href="/history" className="profile-stat"><span className="profile-stat-icon"><History size={19}/></span><b>{counts.history}</b><small>Riwayat tontonan</small><i><Clock3 size={15}/></i></Link>
              <Link href="/favorites" className="profile-stat"><span className="profile-stat-icon"><Bookmark size={19}/></span><b>{counts.favorites}</b><small>Drama favorit</small><i><Film size={15}/></i></Link>
              <Link href="/purchases" className="profile-stat"><span className="profile-stat-icon"><CreditCard size={19}/></span><b>{counts.purchases}</b><small>Transaksi Premium</small><i><CreditCard size={15}/></i></Link>
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-title"><div><span className="profile-eyebrow">ACCOUNT CENTER</span><h3>Akun & Pengaturan</h3></div></div>
            <div className="profile-menu">
              <button onClick={() => { setName(profile?.display_name || ""); setEditOpen(true); }}><span className="profile-menu-icon"><UserRound size={18}/></span><span><b>Edit informasi profil</b><small>Ubah nama yang ditampilkan</small></span><span className="profile-chevron">›</span></button>
              <button onClick={sendPasswordReset}><span className="profile-menu-icon"><LockKeyhole size={18}/></span><span><b>Keamanan akun</b><small>Kirim tautan untuk mengganti password</small></span><span className="profile-chevron">›</span></button>
              <Link href="/member-card"><span className="profile-menu-icon gold"><BadgeCheck size={18}/></span><span><b>Kartu Member DRAMAX</b><small>Lihat dan perbarui kartu digital kamu</small></span><span className="profile-chevron">›</span></Link>
              <Link href="/premium"><span className="profile-menu-icon gold"><Crown size={18}/></span><span><b>Paket Premium</b><small>Lihat paket dan status keanggotaan</small></span><span className="profile-chevron">›</span></Link>
              <Link href="/purchases"><span className="profile-menu-icon"><CreditCard size={18}/></span><span><b>Riwayat pembelian</b><small>Lihat transaksi dan bukti aktivasi</small></span><span className="profile-chevron">›</span></Link>
              <Link href="/notifications"><span className="profile-menu-icon"><Bell size={18}/></span><span><b>Notifikasi</b><small>Lihat informasi persetujuan pembayaran</small></span><span className="profile-chevron">›</span></Link>
              {["owner", "admin", "developer"].includes(role) && <Link href="/admin"><span className="profile-menu-icon"><ShieldCheck size={18}/></span><span><b>Dashboard pengelola</b><small>Kelola platform DRAMAX</small></span><span className="profile-chevron">›</span></Link>}
            </div>
          </section>

          <button className="profile-logout" onClick={logout}><LogOut size={17}/> Keluar dari akun</button>
          <footer className="profile-footer">DRAMAX <span>·</span> Hiburan drama dalam genggaman</footer>
        </>}
      </div>

      {editOpen && <div className="profile-modal-backdrop" onClick={() => setEditOpen(false)}><section className="profile-modal" onClick={event => event.stopPropagation()}>
        <div className="profile-modal-head"><div><span className="profile-eyebrow">PERSONAL DATA</span><h2>Edit profil</h2></div><button onClick={() => setEditOpen(false)} aria-label="Tutup"><X size={19}/></button></div>
        <form onSubmit={saveProfile}>
          <label>Nama tampilan<input autoFocus maxLength={80} minLength={2} value={name} onChange={event => setName(event.target.value)} placeholder="Masukkan nama kamu" required/></label>
          <label>Email akun<input value={email} readOnly/></label>
          <p>Email akun tidak dapat diubah dari halaman ini.</p>
          <button className="profile-save-btn" disabled={saving}>{saving ? "Menyimpan..." : "Simpan perubahan"}</button>
        </form>
      </section></div>}
    </main>
  );
}
