"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clapperboard, Film, Sparkles, Crown, Fingerprint, CheckCircle2, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const slides = [
  { tag: "SELAMAT DATANG", title: "Welcome to DRAMAX", text: "Selamat datang di DRAMAX, tempat berbagai kisah seru dari banyak negara berkumpul. Siapkan dirimu untuk menemukan cerita baru, karakter menarik, dan momen yang akan membuatmu ingin terus menonton.", icon: Clapperboard },
  { tag: "CERITA TANPA BATAS", title: "Temukan drama favoritmu", text: "Jelajahi koleksi drama pendek dengan alur cerita yang beragam. Ikuti setiap episode, temukan kisah yang paling kamu sukai, dan nikmati pengalaman menonton yang praktis kapan pun kamu punya waktu.", icon: Film },
  { tag: "PILIH SESUKAMU", title: "Banyak genre untukmu", text: "Mulai dari romantis yang menghangatkan hati, aksi penuh ketegangan, komedi yang menghibur, hingga fantasi dan misteri yang bikin penasaran. Selalu ada cerita yang cocok dengan suasana hatimu.", icon: Sparkles },
  { tag: "PENGALAMAN LEBIH", title: "Kenali DRAMAX Premium", text: "Ingin pengalaman menonton yang lebih lengkap? Kenali pilihan paket DRAMAX Premium dan temukan keuntungan yang tersedia. Informasi paket serta metode pembayaran dapat kamu lihat langsung di halaman Premium.", icon: Crown },
  { tag: "MULAI PETUALANGAN", title: "Gabung bersama DRAMAX", text: "Perjalanan ceritamu dimulai di sini. Buat akun baru atau masuk ke akun yang sudah kamu miliki untuk menjelajahi katalog, menyimpan drama favorit, dan melanjutkan tontonanmu di DRAMAX.", icon: Clapperboard },
];

export default function WelcomePage() {
  const router = useRouter();
  const [slide, setSlide] = useState(0);
  const [destination, setDestination] = useState<"choose" | "register" | "login" | null>(null);
  const [holding, setHolding] = useState(false);
  const [complete, setComplete] = useState(false);
  const [returningUser, setReturningUser] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [countdown, setCountdown] = useState(5);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    createClient().auth.getSession().then(({ data, error }) => {
      if (active) setAuthenticated(!error && Boolean(data.session));
    }).catch(() => { if (active) setAuthenticated(false); });
    if (window.localStorage.getItem("dramax_welcome_seen") === "1") {
      setReturningUser(true);
      setDestination("choose");
    }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!complete || authenticated !== true) return;
    const deadline = Date.now() + 5000;
    setCountdown(5);
    const interval = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining <= 0) {
        window.clearInterval(interval);
        router.replace("/");
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [complete, authenticated, router]);

  function startHold(event: React.PointerEvent<HTMLButtonElement>) {
    if (complete || holding) return;
    event.preventDefault();
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      setComplete(true);
    }, 1600);
  }

  function cancelHold() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!complete) setHolding(false);
  }

  function finish(mode: "register" | "login") {
    window.localStorage.setItem("dramax_welcome_seen", "1");
    router.push(mode === "register" ? "/login?mode=register" : "/login");
  }

  const CurrentIcon = slides[slide].icon;

  return (
    <main className="welcome-screen">
      <div className="welcome-glow welcome-glow-one" />
      <div className="welcome-glow welcome-glow-two" />
      <header className="welcome-header">
        <Link href="/" className="welcome-brand">DRA<span>MAX</span></Link>
        <span>YOUR DRAMA EXPERIENCE</span>
      </header>

      {!destination ? (
        <section className="welcome-content">
          <div className="welcome-art">
            <div className="welcome-orbit orbit-one" />
            <div className="welcome-orbit orbit-two" />
            <div className="welcome-icon"><CurrentIcon size={58} strokeWidth={1.35} /></div>
            <span className="welcome-spark spark-one">✦</span><span className="welcome-spark spark-two">✧</span>
          </div>
          <div className="welcome-copy">
            <span className="welcome-kicker">{slides[slide].tag}</span>
            <h1>{slides[slide].title}</h1>
            <p>{slides[slide].text}</p>
          </div>
          <div className="welcome-controls">
            <div className="welcome-dots">{slides.map((item, index) => <button key={item.tag} aria-label={"Slide " + (index + 1)} className={index === slide ? "active" : ""} onClick={() => setSlide(index)} />)}</div>
            <div className="welcome-actions">
              <button className="welcome-skip" onClick={() => setSlide(4)}>Lewati</button>
              {slide < 4 ? <button className="welcome-next" onClick={() => setSlide(slide + 1)}>Selanjutnya <ArrowRight size={17} /></button> : <button className="welcome-next" onClick={() => setDestination("choose")}>Daftar / Login <ArrowRight size={17} /></button>}
            </div>
          </div>
        </section>
      ) : (
        <section className="fingerprint-content">
          <button className="fingerprint-back" onClick={() => { setDestination(null); setComplete(false); }}><ArrowLeft size={16} /> Kembali</button>
          <span className="welcome-kicker">DRAMAX FINGERPRINT EXPERIENCE</span>
          <h1>{complete ? "Siap melanjutkan!" : returningUser ? "Selamat datang kembali" : "Sentuh untuk melanjutkan"}</h1>
          <p>{complete ? authenticated === true ? "Verifikasi berhasil. Kamu akan langsung diarahkan ke beranda DRAMAX." : "Verifikasi berhasil. Silakan pilih untuk melanjutkan." : returningUser ? "Senang melihatmu lagi di DRAMAX. Tekan dan tahan sidik jari untuk melanjutkan." : "Tekan dan tahan gambar sidik jari menggunakan jempol atau jari lainnya."}</p>
          <button
            type="button"
            className={"fingerprint-scan " + (holding ? "is-scanning" : "") + (complete ? " is-complete" : "")}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            aria-label="Tekan dan tahan animasi sidik jari"
          >
            {complete ? <CheckCircle2 size={94} strokeWidth={1.25} /> : <Fingerprint size={104} strokeWidth={1.1} />}
            <span className="fingerprint-progress" />
          </button>
          <div className="fingerprint-hint">{complete ? "VERIFIKASI ANIMASI BERHASIL" : holding ? "TAHAN TERUS..." : "TEKAN & TAHAN DI SINI"}</div>
          <div className="fingerprint-disclaimer">Informasi: Ini hanya animasi interaktif untuk hiburan. DRAMAX tidak memindai, membaca, atau menyimpan sidik jari maupun data biometrik asli.</div>
          {complete && authenticated === true && <div className="fingerprint-auto-redirect"><LoaderCircle size={17} className="fingerprint-countdown-spinner" /><span>Tunggu, sedang memuat beranda...</span><strong>{countdown} detik</strong></div>}{complete && authenticated === false && <div className="fingerprint-choice"><button className="welcome-next fingerprint-finish" onClick={() => finish("register")}>Daftar <ArrowRight size={17} /></button><button className="welcome-next fingerprint-finish fingerprint-login" onClick={() => finish("login")}>Login <ArrowRight size={17} /></button></div>}{complete && authenticated === null && <div className="fingerprint-auto-redirect"><LoaderCircle size={17} className="fingerprint-countdown-spinner" /><span>Memeriksa sesi akun...</span></div>}
        </section>
      )}
      <footer className="welcome-footer">© 2026 DRAMAX · Cerita yang bikin ketagihan.</footer>
    </main>
  );
}
