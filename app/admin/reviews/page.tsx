"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Review = {
  id:string; rating:number; review:string; is_visible:boolean; created_at:string;
  profiles?:{display_name:string|null}|null;
  drama?:{title:string}|null;
};

export default function ReviewModerationPage() {
  const [items,setItems]=useState<Review[]>([]);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("all");

  async function load() {
    const {data,error:queryError}=await createClient()
      .from("drama_reviews")
      .select("id,rating,review,is_visible,created_at,profiles(display_name),drama(title)")
      .order("created_at",{ascending:false}).limit(250);
    if(queryError)setError("Ulasan belum bisa dimuat: "+queryError.message);
    setItems((data||[]) as unknown as Review[]);
  }

  useEffect(()=>{(async()=>{
    const sb=createClient();const {data:{user}}=await sb.auth.getUser();
    if(!user){location.href="/login";return;}
    const {data:p}=await sb.from("profiles").select("role").eq("id",user.id).single();
    if(!p||!["owner","developer","admin"].includes(p.role)){setError("Akses ditolak.");setReady(true);return;}
    await load();setReady(true);
  })();},[]);

  async function setVisibility(item:Review,visible:boolean) {
    const {error:updateError}=await createClient().from("drama_reviews").update({is_visible:visible}).eq("id",item.id);
    if(updateError){setError(updateError.message);return;}
    setItems(current=>current.map(row=>row.id===item.id?{...row,is_visible:visible}:row));
  }

  const visible=items.filter(item=>filter==="all"||(filter==="shown"?item.is_visible:!item.is_visible));
  if(!ready)return <main className="library-page"><Link href="/admin">← Dashboard</Link><p>{error||"Memeriksa akses..."}</p></main>;

  return <main className="library-page">
    <Link href="/admin"><ArrowLeft size={16}/> Dashboard pengelola</Link>
    <span className="eyebrow">COMMUNITY SAFETY</span>
    <h1>Moderasi Ulasan</h1>
    <p className="muted">Tinjau ulasan penonton dan sembunyikan konten yang melanggar aturan komunitas.</p>
    {error&&<p className="notice error">{error}</p>}
    <div className="flex gap-2 flex-wrap mb-4">
      <button className="outline-btn" onClick={()=>setFilter("all")}>Semua ({items.length})</button>
      <button className="outline-btn" onClick={()=>setFilter("shown")}>Tampil ({items.filter(x=>x.is_visible).length})</button>
      <button className="outline-btn" onClick={()=>setFilter("hidden")}>Disembunyikan ({items.filter(x=>!x.is_visible).length})</button>
    </div>
    <section className="history-list">
      {visible.map(item=><article className="admin-panel" key={item.id}>
        <div className="flex items-start justify-between gap-3"><div><b>{item.profiles?.display_name||"Member DRAMAX"}</b><small className="muted block">{item.drama?.title||"Drama"} · {new Date(item.created_at).toLocaleString("id-ID")}</small></div><span className="tag">{item.is_visible?"Tampil":"Disembunyikan"}</span></div>
        <p className="text-purple-300">{ "★".repeat(item.rating)}{"☆".repeat(5-item.rating)} <Star size={13} className="inline"/></p>
        <p>{item.review||"Rating tanpa komentar."}</p>
        <button className="outline-btn" onClick={()=>setVisibility(item,!item.is_visible)}>{item.is_visible?<><EyeOff size={15}/> Sembunyikan ulasan</>:<><Eye size={15}/> Tampilkan ulasan</>}</button>
      </article>)}
      {!visible.length&&<p className="muted">Tidak ada ulasan pada filter ini.</p>}
    </section>
  </main>;
}
