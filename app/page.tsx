"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Play, ChevronRight, Sparkles, Flame, Crown, Home, Compass, Heart, History, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Drama = { id:string|number; title:string; country:string; genre:string; episodes:number; rating:string; label?:string; image:string };
const dramas: Drama[] = [
 {id:1,title:"Cinta di Balik Kontrak",country:"China",genre:"Romantis",episodes:68,rating:"9.8",label:"POPULER",image:"https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=700&q=85"},
 {id:2,title:"Takdir Sang Pewaris",country:"China",genre:"Drama",episodes:72,rating:"9.7",label:"BARU",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85"},
 {id:3,title:"Rahasia Hati CEO",country:"Korea",genre:"Romantis",episodes:54,rating:"9.6",image:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=85"},
 {id:4,title:"Istri Kontrak 100 Hari",country:"China",genre:"Romantis",episodes:80,rating:"9.5",label:"TRENDING",image:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=700&q=85"},
 {id:5,title:"Cinta Setelah Hujan",country:"Thailand",genre:"Kehidupan",episodes:40,rating:"9.4",image:"https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=700&q=85"},
 {id:6,title:"Dendam yang Tertunda",country:"Indonesia",genre:"Thriller",episodes:56,rating:"9.3",image:"https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=700&q=85"},
 {id:7,title:"Pernikahan Rahasia",country:"China",genre:"Romantis",episodes:62,rating:"9.7",label:"POPULER",image:"https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=700&q=85"},
 {id:8,title:"Bos Dingin Jatuh Cinta",country:"Korea",genre:"Komedi",episodes:48,rating:"9.2",image:"https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=700&q=85"},
 {id:9,title:"Putri yang Hilang",country:"China",genre:"Drama",episodes:70,rating:"9.6",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85"},
 {id:10,title:"Satu Hati Dua Dunia",country:"Thailand",genre:"Romantis",episodes:36,rating:"9.1",image:"https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=700&q=85"},
 {id:11,title:"Misi Cinta Terakhir",country:"Indonesia",genre:"Aksi",episodes:52,rating:"9.4",image:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=85"},
 {id:12,title:"Di Ujung Janji",country:"China",genre:"Kehidupan",episodes:44,rating:"9.3",image:"https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=85"}
];
const categories = ["Semua","China","Korea","Thailand","Indonesia","Romantis","Drama","Komedi","Thriller"];
function Poster({ drama }: { drama: Drama }) {
 return <article className="poster"><Link href={`/drama/${drama.id}`} style={{color:"inherit",textDecoration:"none"}}><div className="poster-img" style={{backgroundImage:`url("${drama.image}")`}}>{drama.label && <span className="poster-label">{drama.label}</span>}</div><div className="poster-title">{drama.title}</div><div className="poster-meta">{drama.country} · {drama.episodes} Episode · ★ {drama.rating}</div></Link></article>;
}
export default function HomePage() {
 const [category,setCategory] = useState("Semua");
 const [catalog,setCatalog] = useState<Drama[]>(dramas);
 const [signedIn,setSignedIn] = useState(false);
 useEffect(()=>{try{const sb=createClient();sb.auth.getSession().then(({data})=>setSignedIn(Boolean(data.session)));const {data:authListener}=sb.auth.onAuthStateChange((_event,session)=>setSignedIn(Boolean(session)));return ()=>authListener.subscription.unsubscribe();}catch{/* Auth client may be unavailable until deployment config is added. */}},[]);
 useEffect(()=>{try{const sb=createClient();sb.from("drama").select("id,title,country,genre,poster_url,status").eq("status","published").order("created_at",{ascending:false}).then(({data})=>{if(data&&data.length)setCatalog(data.map((d:any)=>({id:d.id,title:d.title,country:d.country,genre:Array.isArray(d.genre)?d.genre[0]||"Drama":"Drama",episodes:0,rating:"—",image:d.poster_url||""})));});}catch{ /* Supabase is configured during deployment. */ }},[]);
 const [query,setQuery] = useState("");
 const filtered = useMemo(()=>catalog.filter(d=>(category==="Semua"||d.country===category||d.genre===category)&&d.title.toLowerCase().includes(query.toLowerCase())),[catalog,category,query]);
 return <main className="shell">
  <header className="topbar"><Link href="/" className="brand" style={{color:"white",textDecoration:"none"}}>DRA<span>MAX</span></Link><nav className="navlinks"><Link className="active" href="/">Beranda</Link><a href="#kategori">Kategori</a><a href="#populer">Populer</a><Link href="/favorites">Favorit</Link><Link href="/history">Riwayat</Link></nav><div className="grow"/><label className="searchbox"><Search size={15} color="#a9a1b5"/><input aria-label="Cari drama" placeholder="Cari drama..." value={query} onChange={e=>setQuery(e.target.value)}/></label><Link href={signedIn?"/profile":"/login"}><button className="loginbtn">{signedIn?"Profil Saya":"Masuk"}</button></Link></header>
  <section className="hero"><div className="hero-content"><div className="eyebrow"><Sparkles size={12} style={{display:"inline",verticalAlign:"middle"}}/> DRAMA PILIHAN MINGGU INI</div><h1>Cerita hebat,<br/><span style={{color:"#c27cff"}}>rasa tanpa batas.</span></h1><p>Masuk ke dunia drama pendek dari berbagai negara. Kisah penuh kejutan, romansa, dan emosi yang siap menemani waktumu.</p><div className="tags"><span className="tag">Drama Asia</span><span className="tag">Subtitle Indonesia</span><span className="tag">Episode singkat</span></div><Link className="primary" href="#populer"><Play size={15} fill="currentColor"/> Jelajahi Drama</Link></div></section>
  <section className="section" id="kategori"><div className="section-head"><div><h2>Jelajahi Kategori</h2><div className="section-sub">Temukan cerita sesuai suasana hatimu.</div></div><Compass color="#bd72ff" size={20}/></div><div className="chips">{categories.map(c=><button key={c} onClick={()=>setCategory(c)} className={`chip ${category===c?"selected":""}`}>{c}</button>)}</div></section>
  <section className="section" id="populer"><div className="section-head"><div><h2><Flame size={19} color="#c084fc" style={{display:"inline",verticalAlign:"middle",marginRight:7}}/>Drama Pilihan</h2><div className="section-sub">Pilihan cerita yang sedang banyak disukai.</div></div><a className="textlink" href="#kategori">Lihat kategori <ChevronRight size={13} style={{display:"inline",verticalAlign:"middle"}}/></a></div><div className="poster-grid">{filtered.length?filtered.map(d=><Poster key={d.id} drama={d}/>):<div className="empty">Drama tidak ditemukan. Coba kata kunci atau kategori lain.</div>}</div></section>
  <section className="banner"><div><h3><Crown size={18} color="#d5a4ff" style={{display:"inline",verticalAlign:"middle",marginRight:8}}/>Nikmati pengalaman DRAMAX Premium</h3><p>Nikmati tayangan pilihan dengan pengalaman menonton yang lebih nyaman.</p></div><Link className="primary" href="/premium">Lihat Premium <ChevronRight size={14}/></Link></section>
  <footer className="footer"><div><b style={{color:"#c27cff"}}>DRAMAX</b> · Cerita yang bikin ketagihan.</div><div>© 2026 DRAMAX. Seluruh hak cipta dilindungi.</div></footer>
  <nav className="mobile-nav"><Link className="active" href="/"><Home/><span>Beranda</span></Link><a href="#kategori"><Compass/><span>Kategori</span></a><a href="/favorites"><Heart/><span>Favorit</span></a><a href="/history"><History/><span>Riwayat</span></a><Link href={signedIn?"/profile":"/login"}><UserRound/><span>{signedIn?"Saya":"Masuk"}</span></Link></nav>
 </main>;
}