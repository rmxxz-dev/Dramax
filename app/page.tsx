"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Play, ChevronRight, ChevronLeft, Sparkles, Flame, Crown, Home, Compass, Heart, History, UserRound, Clapperboard } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type PromoBanner = { id:string; title:string; subtitle:string; image_url:string|null; href:string; };
type SiteAnnouncement = { id:string; title:string; body:string; href:string|null; };
type ContinueItem = { progress_seconds:number; completed:boolean; updated_at:string; episodes:{id:string;episode_number:number;duration_seconds:number|null;drama:{title:string;poster_url:string|null}|null}|null };
type ReleaseItem = { id:string; title:string; description:string|null; scheduled_for:string; drama:{title:string}|null };
type HomeSlide = { id:string; eyebrow:string; title:string; subtitle:string; image_url:string|null; href:string; cta:string; };

type Drama = {
  id: string;
  title: string;
  country: string;
  genre: string[];
  episodes: number;
  image: string;
  officialWatchUrl: string | null;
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
        <div className="poster-meta">{drama.country} · {drama.officialWatchUrl ? "Tonton di sumber resmi" : `${drama.episodes} Episode${drama.episodes === 1 ? "" : "s"}`} · {drama.genre.slice(0, 2).join(" / ") || "Drama"}</div>
      </Link>
    </article>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [category, setCategory] = useState("Semua");
  const [catalog, setCatalog] = useState<Drama[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [announcements, setAnnouncements] = useState<SiteAnnouncement[]>([]);
  const [continueItems, setContinueItems] = useState<ContinueItem[]>([]);
  const [preferredGenres, setPreferredGenres] = useState<string[]>([]);
  const [upcomingReleases, setUpcomingReleases] = useState<ReleaseItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [query, setQuery] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);
  const [touchStart, setTouchStart] = useState<number|null>(null);

  useEffect(() => {
    const sb = createClient();
    let active = true;

    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSignedIn(Boolean(data.session));
      if (!data.session) router.replace("/welcome");
      else {
        sb.from("watch_history").select("progress_seconds,completed,updated_at,episodes(id,episode_number,duration_seconds,drama(title,poster_url))")
          .eq("completed",false).order("updated_at",{ascending:false}).limit(8)
          .then(({data:history})=>{if(active)setContinueItems((history||[]) as unknown as ContinueItem[]);});
        sb.from("favorites").select("drama(genre)").limit(60).then(({data:favorites})=>{
          if(!active)return;
          const counts:Record<string,number>={};
          (favorites||[]).forEach((row:any)=>{(Array.isArray(row.drama?.genre)?row.drama.genre:[]).forEach((genre:string)=>{counts[genre]=(counts[genre]||0)+1;});});
          setPreferredGenres(Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([genre])=>genre));
        });
      }
    });
    const { data: authListener } = sb.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session));
    });

    sb.from("promo_banners").select("id,title,subtitle,image_url,href").eq("is_active",true).order("sort_order").then(({data})=>{if(active)setBanners((data||[]) as PromoBanner[]);});
    sb.from("site_announcements").select("id,title,body,href").eq("is_active",true).order("created_at",{ascending:false}).limit(3).then(({data})=>{if(active)setAnnouncements((data||[]) as SiteAnnouncement[]);});
    sb.from("release_schedule").select("id,title,description,scheduled_for,drama(title)").eq("status","scheduled").gte("scheduled_for",new Date().toISOString()).order("scheduled_for",{ascending:true}).limit(5).then(({data})=>{if(active)setUpcomingReleases((data||[]) as unknown as ReleaseItem[]);});

    sb.from("drama")
      .select("id,title,country,genre,poster_url,official_watch_url,episodes(count)")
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
            officialWatchUrl: item.official_watch_url || null,
          })));
        }
        setCatalogLoading(false);
      });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [router]);

  const slides = useMemo<HomeSlide[]>(() => {
    const latest = catalog.slice(0, 5).map((drama) => ({
      id: `latest-${drama.id}`,
      eyebrow: "BARU DIRILIS",
      title: drama.title,
      subtitle: `${drama.country} · ${drama.officialWatchUrl ? "Tersedia di sumber resmi" : `${drama.episodes} episode tersedia`} · ${drama.genre.slice(0, 2).join(" / ") || "Drama"}`,
      image_url: drama.image || null,
      href: `/drama/${drama.id}`,
      cta: "Tonton sekarang",
    }));
    const promotions = banners.map((banner) => ({
      id: `promo-${banner.id}`,
      eyebrow: "PROMO DRAMAX",
      title: banner.title,
      subtitle: banner.subtitle || "Temukan informasi dan penawaran terbaru dari DRAMAX.",
      image_url: banner.image_url,
      href: banner.href || "/premium",
      cta: "Lihat selengkapnya",
    }));
    const premium: HomeSlide = {
      id: "premium-payment",
      eyebrow: "PREMIUM & PEMBAYARAN",
      title: "Nikmati DRAMAX Premium",
      subtitle: "Pilih paket Premium dan lihat informasi metode pembayaran yang tersedia.",
      image_url: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1800&q=90",
      href: "/premium",
      cta: "Lihat paket Premium",
    };
    return [...latest, ...promotions, premium];
  }, [catalog, banners]);

  useEffect(() => {
    if (activeSlide >= slides.length) setActiveSlide(0);
    if (slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length, activeSlide]);

  function moveSlide(direction: number) {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  }

  const filtered = useMemo(() => catalog.filter((drama) => {
    const matchesCategory = category === "Semua" ||
      drama.country === category || drama.genre.includes(category);
    const searchable = [drama.title, drama.country, ...drama.genre].join(" ").toLowerCase();
    return matchesCategory && searchable.includes(query.trim().toLowerCase());
  }), [catalog, category, query]);

  const recommendations = useMemo(() => {
    const ranked = catalog.map(drama => ({
      drama,
      score: preferredGenres.reduce((total, genre) => total + (drama.genre.includes(genre) ? 1 : 0), 0)
    }));
    return ranked.sort((a,b)=>b.score-a.score).slice(0,6).map(item=>item.drama);
  }, [catalog, preferredGenres]);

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

      {announcements.length>0 && <section className="site-announcement-strip" aria-label="Pengumuman DRAMAX">
        {announcements.map(item=><article key={item.id}><span className="site-announcement-mark">INFO</span><div><b>{item.title}</b><p>{item.body}</p></div>{item.href&&<Link href={item.href}>Lihat <ChevronRight size={13}/></Link>}</article>)}
      </section>}

      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow"><Sparkles size={12} style={{ display: "inline", verticalAlign: "middle" }} /> DRAMA PILIHAN MINGGU INI</div>
          <h1>Cerita hebat,<br /><span style={{ color: "#c27cff" }}>rasa tanpa batas.</span></h1>
          <p>Masuk ke dunia drama pendek dari berbagai negara. Kisah penuh kejutan, romansa, dan emosi yang siap menemani waktumu.</p>
          <div className="tags"><span className="tag">Drama Asia</span><span className="tag">Subtitle Indonesia</span><span className="tag">Episode singkat</span></div>
          <Link className="primary" href="#populer"><Play size={15} fill="currentColor" /> Jelajahi Drama</Link>
        </div>
      </section>

      <section
        className="home-carousel"
        aria-label="Banner pilihan DRAMAX"
        onTouchStart={(event) => setTouchStart(event.touches[0]?.clientX ?? null)}
        onTouchEnd={(event) => {
          if (touchStart === null) return;
          const distance = (event.changedTouches[0]?.clientX ?? touchStart) - touchStart;
          if (Math.abs(distance) > 45) moveSlide(distance < 0 ? 1 : -1);
          setTouchStart(null);
        }}
      >
        <div className="home-carousel-track">
          {slides.map((slide, index) => (
            <article
              key={slide.id}
              className={`home-carousel-slide ${index === activeSlide ? "is-active" : ""}`}
              aria-hidden={index !== activeSlide}
              style={{
                backgroundImage: `linear-gradient(90deg,rgba(8,6,14,.78) 0%,rgba(8,6,14,.48) 48%,rgba(8,6,14,.08) 100%),url("${slide.image_url || "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1800&q=85"}")`
              }}
            >
              <div className="home-carousel-copy">
                <span className="eyebrow">{slide.eyebrow}</span>
                <h2>{slide.title}</h2>
                <p>{slide.subtitle}</p>
                <Link className="primary" href={slide.href}>{slide.cta} <ChevronRight size={15} /></Link>
              </div>
            </article>
          ))}
        </div>
        {slides.length > 1 && <>
          <button type="button" className="home-carousel-arrow prev" aria-label="Banner sebelumnya" onClick={() => moveSlide(-1)}><ChevronLeft size={22}/></button>
          <button type="button" className="home-carousel-arrow next" aria-label="Banner berikutnya" onClick={() => moveSlide(1)}><ChevronRight size={22}/></button>
          <div className="home-carousel-dots" aria-label="Pilih banner">
            {slides.map((slide, index) => <button key={slide.id} type="button" aria-label={`Buka banner ${index + 1}`} aria-current={index === activeSlide ? "true" : undefined} className={index === activeSlide ? "active" : ""} onClick={() => setActiveSlide(index)} />)}
          </div>
        </>}
      </section>

      {continueItems.length>0 && <section className="section continue-watching-section">
        <div className="section-head"><div><h2><Play size={18} color="#c084fc" style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Lanjutkan Menonton</h2><div className="section-sub">Lanjutkan episode dari progres terakhir kamu.</div></div><Link className="textlink" href="/history">Semua riwayat <ChevronRight size={13}/></Link></div>
        <div className="continue-watching-grid">{continueItems.filter(item=>item.episodes).map(item=>{
          const ep=item.episodes!;
          const duration=ep.duration_seconds||0;
          const percent=duration>0?Math.min(100,Math.round(item.progress_seconds/duration*100)):0;
          return <Link href={"/watch/"+ep.id} className="continue-watching-card" key={ep.id}>
            <div className="continue-watching-art" style={{backgroundImage:ep.drama?.poster_url ? "url(\""+ep.drama.poster_url+"\")" : "none"}}><span><Play size={18} fill="currentColor"/></span><i style={{width:percent+"%"}}/></div>
            <b>{ep.drama?.title||"Drama DRAMAX"}</b><small>Episode {ep.episode_number} · {Math.floor(item.progress_seconds/60)} menit ditonton</small>
          </Link>;
        })}</div>
      </section>}

      {recommendations.length>0 && <section className="section">
        <div className="section-head"><div><h2><Sparkles size={18} color="#c084fc" style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Rekomendasi untukmu</h2><div className="section-sub">{preferredGenres.length?"Disesuaikan dari genre drama favoritmu.":"Pilihan drama terbaru dari DRAMAX."}</div></div></div>
        <div className="poster-grid">{recommendations.map(drama=><Poster key={"recommended-"+drama.id} drama={drama}/>)}</div>
      </section>}

      {upcomingReleases.length>0 && <section className="section release-schedule-section">
        <div className="section-head"><div><h2><Clapperboard size={18} color="#c084fc" style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Jadwal Rilis Berikutnya</h2><div className="section-sub">Jangan lewatkan episode dan drama yang segera tayang.</div></div></div>
        <div className="release-schedule-list">{upcomingReleases.map(item=><article key={item.id}><div className="release-date"><b>{new Date(item.scheduled_for).toLocaleDateString("id-ID",{day:"2-digit"})}</b><small>{new Date(item.scheduled_for).toLocaleDateString("id-ID",{month:"short"})}</small></div><div><b>{item.title}</b><small>{item.drama?.title||"DRAMAX"} · {new Date(item.scheduled_for).toLocaleString("id-ID",{hour:"2-digit",minute:"2-digit"})}</small>{item.description&&<p>{item.description}</p>}</div></article>)}</div>
      </section>}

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
