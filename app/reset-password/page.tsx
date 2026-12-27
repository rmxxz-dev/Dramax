"use client";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setMessage("");
    if (password !== confirm) { setError("Konfirmasi password tidak sama."); return; }
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) setError(error.message);
    else setMessage("Password berhasil diperbarui. Silakan masuk kembali.");
  }
  return <main className="simple-page"><section className="simple-card">
    <Link href="/login">← Kembali ke login</Link><h1>Buat password baru</h1>
    <p>Masukkan password baru untuk akun DRAMAX.</p>
    {error && <p className="notice error">{error}</p>}
    {message && <p className="notice success">{message}</p>}
    <form onSubmit={submit} className="auth-form">
      <label>Password baru<input type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <label>Ulangi password<input type="password" minLength={8} required value={confirm} onChange={e=>setConfirm(e.target.value)} /></label>
      <button className="loginbtn" disabled={busy}>{busy ? "Menyimpan..." : "Simpan password baru"}</button>
    </form>
  </section></main>;
}
