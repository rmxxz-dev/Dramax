"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Report={id:string;reason:string;details:string;status:string;created_at:string;drama_id:string|null;episode_id:string|null};
export default function ReportsAdmin(){
 const [items,setItems]=useState<Report[]>([]),[error,setError]=useState(""),[ready,setReady]=useState(false);
 async function load(){const {data,error}=await createClient().from("content_reports").select("*").order("created_at",{ascending:false});if(error)setError(error.message);setItems(data||[]);}
 useEffect(()=>{(async()=>{const sb=createClient();const {data:{user}}=await sb.auth.getUser();if(!user){location.href="/login";return;}const {data:p}=await sb.from("profiles").select("role").eq("id",user.id).single();if(!p||!["owner","developer","admin"].includes(p.role)){setError("Akses ditolak.");return;}setReady(true);await load();})();},[]);
 async function update(id:string,status:string){const {error}=await createClient().from("content_reports").update({status}).eq("id",id);if(error)setError(error.message);else await load();}
 if(!ready)return <main className="library-page"><Link href="/admin">← Dashboard</Link><p>{error||"Memeriksa akses..."}</p></main>;
 return <main className="library-page"><Link href="/admin">← Dashboard Owner</Link><h1>Laporan Konten</h1>{error&&<p className="notice error">{error}</p>}{items.map(x=><article className="admin-panel" key={x.id}><div className="flex justify-between gap-3"><b>{x.reason.replaceAll("_"," ")}</b><span className="tag">{x.status}</span></div><p>{x.details||"Tanpa keterangan."}</p><small className="muted">{new Date(x.created_at).toLocaleString("id-ID")} · {x.drama_id?"Drama: "+x.drama_id:"Episode: "+x.episode_id}</small><div className="flex flex-wrap gap-2 mt-3">{["open","reviewing","resolved","dismissed"].map(s=><button className="outline-btn" key={s} onClick={()=>update(x.id,s)}>{s}</button>)}</div></article>)}{!items.length&&<p className="muted">Belum ada laporan.</p>}</main>;
}
