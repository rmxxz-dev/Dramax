"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Play, ChevronRight, Sparkles, Flame, Crown, Home, Compass, Heart, History, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type PromoBanner = { id:string; title:string; subtitle:string; image_url:string|null; href:string; };

type Drama = {
  id: string;
  title: string;
  country: string;
  genre: string[];
  episodes: number;
  image: string;
};

const categories = ["Semua", "China", "Korea", "Thailand", "Indonesia", "Animasi", "Action", "Romantis", "Komedi", "Petualangan", "Fantasi", "Sci-Fi", "Horor", "Misteri", "Thriller", "Keluarga", "Drama"];

function Poster({ drama }: { drama: Drama }) {
  return (
    <article className="poster">
      <Link href={`/drama/${drama.id}`} style={{ color: "inherit", textDecoration: "none" }}>
        <div className="poster-img" style={{ backgroundImage: drama.image ? `url("${drama.image}")` : "none" }}>
          {!drama.image && <span className="poster-placeholder">DRAMAX</span>}
        </div>
        <div className="poster-title">{drama.title}</div>
        <div className="poster-meta">{drama.country} · {drama.episodes} Episode{drama.episodes === 1 ? "" : "s"} · {drama.genre.slice(0, 2).join(" / ") || "Drama"}</div>
      </Link>
    </article>
  );
}

export default function HomePage() {
  const [category, setCategory] = useState("Semua");
  const [catalog, setCatalog] = useState<Drama[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const sb = createClient();
    let active = true;

    sb.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    });
    const { data: authListener } = sb.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session));
    });

    sb.from("promo_banners").select("id,title,subtitle,image_url,href").eq("is_active",true).order("sort_order").then(({data})=>{if(active)setBanners((data||[]) as PromoBanner[]);});

    sb.from("drama")
      .select("id,title,country,genre,poster_url,episodes(count)")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setCatalogError("Katalog belum bisa dimuat. Coba muat ulang halaman.");
          setCatalog([]);
        } else {
          setCatalog((data || []).map((item: any) => ({
            id: item.id,
            title: item.title,
            country: item.country,
            genre: Array.isArray(item.genre) ? item.genre : [],
            episodes: Array.isArray(item.episodes)
              ? item.episodes.reduce((total: number, row: { count?: number }) => total + (row.count || 0), 0)
              : 0,
            image: item.poster_url || "",
          })));
        }
        setCatalogLoading(false);
      });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const filtered = useMemo(() => catalog.filter((drama) => {
    const matchesCategory = category === "Semua" ||
      drama.country === category || drama.genre.includes(category);
    return matchesCategory && drama.title.toLowerCase().includes(query.toLowerCase());
  }), [catalog, category, query]);

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="brand" style={{ color: "white", textDecoration: "none" }}>DRA<span>MAX</span></Link>
        <nav className="navlinks">
          <Link className="active" href="/">Beranda</Link>
          <a href="#kategori">Kategori</a>
          <a href="#populer">Populer</a>
          <Link href="/favorites">Favorit</Link>
          <Link href="/history">Riwayat</Link>
        </nav>
        <div className="grow" />
        <label className="searchbox"><Search size={15} color="#a9a1b5" /><input aria-label="Cari drama" placeholder="Cari drama..." value={query} onChange={event => setQuery(event.target.value)} /></label>
        <Link href={signedIn ? "/profile" : "/login"}><button className="loginbtn">{signedIn ? "Profil Saya" : "Masuk"}</button></Link>
      </header>

      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow"><Sparkles size={12} style={{ display: "inline", verticalAlign: "middle" }} /> DRAMA PILIHAN MINGGU INI</div>
          <h1>Cerita hebat,<br /><span style={{ color: "#c27cff" }}>rasa tanpa batas.</span></h1>
          <p>Masuk ke dunia drama pendek dari berbagai negara. Kisah penuh kejutan, romansa, dan emosi yang siap menemani waktumu.</p>
          <div className="tags"><span className="tag">Drama Asia</span><span className="tag">Subtitle Indonesia</span><span className="tag">Episode singkat</span></div>
          <Link className="primary" href="#populer"><Play size={15} fill="currentColor" /> Jelajahi Drama</Link>
        </div>
      </section>

      {banners.length>0&&<section className="promo-banner-list">{banners.map(b=><Link key={b.id} href={b.href||"/premium"} className="promo-banner-card" style={b.image_url?{backgroundImage:`linear-gradient(90deg,rgba(9,8,15,.94),rgba(9,8,15,.45)),url("${b.image_url}")`}:{}}><div><span className="eyebrow">PROMO DRAMAX</span><h2>{b.title}</h2>{b.subtitle&&<p>{b.subtitle}</p>}</div><span className="promo-banner-cta">Lihat selengkapnya →</span></Link>)}</section>}

      <section className="section" id="kategori">
        <div className="section-head">
          <div><h2>Jelajahi Kategori</h2><div className="section-sub">Temukan cerita sesuai suasana hatimu.</div></div>
          <Compass color="#bd72ff" size={20} />
        </div>
        <div className="chips">{categories.map(item => <button key={item} onClick={() => setCategory(item)} className={`chip ${category === item ? "selected" : ""}`}>{item}</button>)}</div>
      </section>

      <section className="section" id="populer">
        <div className="section-head">
          <div><h2><Flame size={19} color="#c084fc" style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} />Drama Pilihan</h2><div className="section-sub">Drama yang sudah dipublikasikan oleh tim DRAMAX.</div></div>
          <a className="textlink" href="#kategori">Lihat kategori <ChevronRight size={13} style={{ display: "inline", verticalAlign: "middle" }} /></a>
        </div>
        {catalogLoading ? <div className="empty">Memuat katalog DRAMAX...</div> :
          catalogError ? <div className="empty">{catalogError}</div> :
          filtered.length ? <div className="poster-grid">{filtered.map(drama => <Poster key={drama.id} drama={drama} />)}</div> :
          <div className="empty">{catalog.length ? "Drama tidak ditemukan. Coba kata kunci atau kategori lain." : "Belum ada drama yang dipublikasikan. Nantikan koleksi pertama DRAMAX."}</div>}
      </section>

      <section className="banner">
        <div><h3><Crown size={18} color="#d5a4ff" style={{ display: "inline", verticalAlign: "middle", marginRight: 8 }} />Nikmati pengalaman DRAMAX Premium</h3><p>Nikmati tayangan pilihan dengan pengalaman menonton yang lebih nyaman.</p></div>
        <Link className="primary" href="/premium">Lihat Premium <ChevronRight size={14} /></Link>
      </section>

      <footer className="footer"><div><b style={{ color: "#c27cff" }}>DRAMAX</b> · Cerita yang bikin ketagihan.</div><div className="flex flex-wrap items-center justify-center gap-4"><Link href="/privacy">Kebijakan Privasi</Link><Link href="/terms">Syarat & Ketentuan</Link><span>© 2026 DRAMAX</span></div></footer>
      <nav className="mobile-nav">
        <Link className="active" href="/"><Home /><span>Beranda</span></Link>
        <a href="#kategori"><Compass /><span>Kategori</span></a>
        <Link href="/favorites"><Heart /><span>Favorit</span></Link>
        <Link href="/history"><History /><span>Riwayat</span></Link>
        <Link href={signedIn ? "/profile" : "/login"}><UserRound /><span>{signedIn ? "Saya" : "Masuk"}</span></Link>
      </nav>
    </main>
  );
}
