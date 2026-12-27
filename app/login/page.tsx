"use client";
import Link from "next/link";
import {useState} from "react";
import {ArrowLeft,Mail,Lock,Clapperboard} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
export default function LoginPage(){
 const [mode,setMode]=useState<"login"|"register"|"forgot">("login");
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [name,setName]=useState("");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setMessage("");try{const sb=createClient();
 if(mode==="register"){const {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:name},emailRedirectTo:location.origin+"/auth/callback"}});if(error)throw error;setMessage(data.session?"Akun berhasil dibuat.":"Periksa email untuk verifikasi akun sebelum masuk.");}
 else if(mode==="forgot"){const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/reset-password"});if(error)throw error;setMessage("Jika email terdaftar, tautan reset akan dikirim.");}
 else{const {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;location.href="/";}
 }catch(e){setError(e instanceof Error?e.message:"Terjadi kesalahan.");}finally{setBusy(false);}}
 async function google(){try{const {error}=await createClient().auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+"/auth/callback"}});if(error)throw error;}catch(e){setError(e instanceof Error?e.message:"Google login gagal.");}}
 return <main className="auth-layout"><section className="auth-art"><Link href="/" className="auth-logo">DRA<span>MAX</span></Link><div><div className="eyebrow">YOUR NEXT OBSESSION</div><h1>Satu akun.<br/>Ribuan cerita.</h1><p>Masuk dan lanjutkan perjalananmu di dunia drama pendek favorit.</p></div><small>© 2026 DRAMAX</small></section><section className="auth-panel"><div className="auth-card"><Link href="/" className="back-link"><ArrowLeft size={14}/> Kembali ke beranda</Link><div className="auth-icon"><Clapperboard/></div><h2>{mode==="login"?"Selamat datang kembali":mode==="register"?"Buat akun DRAMAX":"Reset password"}</h2><p className="auth-sub">Masuk dan lanjutkan perjalananmu di DRAMAX.</p>
 <form onSubmit={submit} className="auth-form">{mode==="register"&&<label>Nama tampilan<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Nama kamu"/></label>}
 <label>Email<div className="field"><Mail size={16}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="nama@email.com"/></div></label>
 {mode!=="forgot"&&<label>Password<div className="field"><Lock size={16}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} placeholder="Minimal 8 karakter"/></div></label>}
 {mode==="login"&&<button type="button" className="forgot" onClick={()=>setMode("forgot")}>Lupa password?</button>}
 <button className="loginbtn auth-submit" disabled={busy}>{busy?"Memproses...":mode==="login"?"Masuk":mode==="register"?"Daftar sekarang":"Kirim tautan reset"}</button></form>
 {message&&<p className="notice success">{message}</p>}{error&&<p className="notice error">{error}</p>}
 {mode!=="forgot"&&<button className="google-btn" onClick={google}>G · Lanjutkan dengan Google</button>}
 <div className="auth-switch">{mode==="login"?"Belum punya akun? ":"Sudah punya akun? "}<button onClick={()=>{setMode(mode==="login"?"register":"login");setError("");setMessage("");}}>{mode==="login"?"Daftar":"Masuk"}</button></div>
 {mode==="forgot"&&<div className="auth-switch"><button onClick={()=>setMode("login")}>Kembali ke masuk</button></div>}
 </div></section></main>;
}
