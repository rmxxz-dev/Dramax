"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clapperboard, Film, Sparkles, Crown, Fingerprint, CheckCircle2 } from "lucide-react";

const slides = [
  { tag: "SELAMAT DATANG", title: "Welcome to DRAMAX", text: "Dunia drama pendek penuh cerita seru dimulai dari sini.", icon: Clapperboard },
  { tag: "CERITA TANPA BATAS", title: "Temukan drama favoritmu", text: "Jelajahi berbagai cerita menarik dan ikuti setiap episode yang bikin penasaran.", icon: Film },
  { tag: "PILIH SESUKAMU", title: "Banyak genre untukmu", text: "Romantis, aksi, komedi, fantasi, misteri, dan masih banyak lagi.", icon: Sparkles },
  { tag: "PENGALAMAN LEBIH", title: "Kenali DRAMAX Premium", text: "Lihat pilihan paket Premium untuk pengalaman menonton yang lebih lengkap.", icon: Crown },
  { tag: "MULAI PETUALANGAN", title: "Gabung bersama DRAMAX", text: "Buat akun atau masuk untuk mulai menikmati cerita pilihanmu.", icon: Clapperboard },
];

export default function WelcomePage() {
  const router = useRouter();
  const [slide, setSlide] = useState(0);
  const [destination, setDestination] = useState<"choose" | "register" | "login" | null>(null);
  const [holding, setHolding] = useState(false);
  const [complete, setComplete] = useState(false);
  const [returningUser, setReturningUser] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (window.localStorage.getItem("dramax_welcome_seen") === "1") {
      setReturningUser(true);
      setDestination("choose");
    }
  }, []);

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

  function continueToAuth(mode: "register" | "login") {
    setDestination(mode);
    setComplete(false);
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
          <p>{complete ? "Terima kasih! Kamu bisa melanjutkan ke halaman akun." : returningUser ? "Senang melihatmu lagi di DRAMAX. Tekan dan tahan sidik jari untuk melanjutkan." : "Tekan dan tahan gambar sidik jari menggunakan jempol atau jari lainnya."}</p>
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
          {complete && <div className="fingerprint-choice"><button className="welcome-next fingerprint-finish" onClick={() => finish("register")}>Daftar <ArrowRight size={17} /></button><button className="welcome-next fingerprint-finish fingerprint-login" onClick={() => finish("login")}>Login <ArrowRight size={17} /></button></div>}
        </section>
      )}
      <footer className="welcome-footer">© 2026 DRAMAX · Cerita yang bikin ketagihan.</footer>
    </main>
  );
}
