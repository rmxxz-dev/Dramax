"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Mail, Lock, Clapperboard, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");

  useEffect(() => {
    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    if (requestedMode === "register") setMode("register");
  }, []);
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const supabase = createClient();
      if (mode === "login") {
        if (identifier.includes("@")) {
          const { error } = await supabase.auth.signInWithPassword({ email: identifier.trim(), password });
          if (error) throw error;
        } else {
          const response = await fetch("/api/auth/username-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: identifier.trim(), password }),
          });
          const result = await response.json();
          if (!response.ok || !result.session) throw new Error(result.error || "Username atau password salah.");
          const { error } = await supabase.auth.setSession(result.session);
          if (error) throw error;
        }
        window.location.assign("/");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin + "/auth/callback",
            data: { username: username.trim().toLowerCase() },
          },
        });
        if (error) throw error;
        setMessage(data.session ? "Akun berhasil dibuat. Kamu sudah masuk." : "Pendaftaran berhasil. Periksa email untuk verifikasi sebelum masuk.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally { setBusy(false); }
  }

  async function forgotPassword() {
    const resetEmail = identifier.includes("@") ? identifier.trim() : email.trim();
    if (!resetEmail) { setError("Masukkan email akun untuk menerima tautan reset password."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(resetEmail, {
        redirectTo: window.location.origin + "/reset-password",
      });
      if (error) throw error;
      setMessage("Jika email terdaftar, tautan reset password akan dikirim. Periksa kotak masuk dan spam.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal meminta reset password.");
    } finally { setBusy(false); }
  }

  return <main className="auth-layout">
    <section className="auth-art">
      <Link href="/" className="auth-logo">DRA<span>MAX</span></Link>
      <div><div className="eyebrow">YOUR NEXT OBSESSION</div><h1>Satu akun.<br/>Ribuan cerita.</h1><p>Masuk dan lanjutkan perjalananmu di dunia drama pendek favorit.</p></div>
      <small>© 2026 DRAMAX</small>
    </section>
    <section className="auth-panel"><div className="auth-card">
      <Link href="/" className="back-link"><ArrowLeft size={14}/> Kembali ke beranda</Link>
      <div className="auth-icon"><Clapperboard size={27}/></div>
      <h2>{mode === "login" ? "Selamat datang kembali" : "Buat akun DRAMAX"}</h2>
      <p className="auth-sub">{mode === "login" ? "Masuk untuk melanjutkan tontonanmu." : "Daftar untuk mulai menikmati drama."}</p>
      {message && <p className="notice success" role="status">{message}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
      <form className="auth-form" onSubmit={submit}>
        {mode === "login" ? (
          <label>Email atau username<div className="field"><UserRound size={16}/><input required autoComplete="username" placeholder="Email atau username" value={identifier} onChange={e=>setIdentifier(e.target.value)}/></div></label>
        ) : (
          <>
            <label>Email<div className="field"><Mail size={16}/><input type="email" required autoComplete="email" placeholder="nama@email.com" value={email} onChange={e=>setEmail(e.target.value)}/></div></label>
            <label>Username<div className="field"><UserRound size={16}/><input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoComplete="username" placeholder="Contoh: dramax_user" value={username} onChange={e=>setUsername(e.target.value.toLowerCase())}/></div><small className="auth-sub">3–24 karakter, hanya huruf, angka, dan garis bawah.</small></label>
          </>
        )}
        <label>Password<div className="field"><Lock size={16}/><input type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="Minimal 8 karakter" value={password} onChange={e=>setPassword(e.target.value)}/></div></label>
        {mode === "login" && <button type="button" className="forgot" onClick={forgotPassword} disabled={busy}>Lupa password?</button>}
        <button className="loginbtn auth-submit" disabled={busy}>{busy ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar sekarang"}</button>
      </form>
      <div className="auth-switch">{mode === "login" ? "Belum punya akun? " : "Sudah punya akun? "}<button type="button" onClick={()=>{setMode(mode === "login" ? "register" : "login");setError("");setMessage("");}}>{mode === "login" ? "Daftar" : "Masuk"}</button></div>
      <p className="auth-sub" style={{fontSize:10,marginTop:25}}>Dengan melanjutkan, kamu menyetujui Syarat Layanan dan Kebijakan Privasi DRAMAX.</p>
    </div></section>
  </main>;
}
