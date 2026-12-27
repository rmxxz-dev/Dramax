"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Bell,CheckCheck,ArrowLeft} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
type Notice={id:string;title:string;body:string;href:string|null;is_read:boolean;created_at:string};
export default function NotificationsPage(){
 const [items,setItems]=useState<Notice[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{(async()=>{const sb=createClient();const {data:{user}}=await sb.auth.getUser();if(!user){location.href="/login";return;}const {data,error}=await sb.from("notifications").select("*").order("created_at",{ascending:false}).limit(100);if(error)setError(error.message);setItems(data||[]);setLoading(false);})();},[]);
 async function markRead(id:string){const {error}=await createClient().from("notifications").update({is_read:true}).eq("id",id);if(error){setError(error.message);return;}setItems(v=>v.map(n=>n.id===id?{...n,is_read:true}:n));}
 async function markAll(){const {data:{user}}=await createClient().auth.getUser();if(!user)return;const {error}=await createClient().from("notifications").update({is_read:true}).eq("user_id",user.id).eq("is_read",false);if(error){setError(error.message);return;}setItems(v=>v.map(n=>({...n,is_read:true})));}
 return <main className="library-page"><Link href="/profile"><ArrowLeft size={16}/> Kembali ke profil</Link><header className="flex items-center justify-between gap-3"><div><span className="eyebrow">DRAMAX ACCOUNT</span><h1><Bell className="inline mr-2"/>Notifikasi</h1></div><button className="outline-btn" onClick={markAll}><CheckCheck size={16}/> Tandai semua dibaca</button></header>{error&&<p className="notice error">{error}</p>}{loading?<p className="muted">Memuat notifikasi...</p>:items.length?<div className="history-list">{items.map(n=><article key={n.id} className="admin-panel" style={{opacity:n.is_read?.7:1}}><div className="flex items-start justify-between gap-3"><b>{n.title}</b>{!n.is_read&&<span className="tag">Baru</span>}</div><p>{n.body}</p><small className="muted">{new Date(n.created_at).toLocaleString("id-ID")}</small><div className="flex gap-4">{n.href&&<Link href={n.href}>Buka</Link>}{!n.is_read&&<button onClick={()=>markRead(n.id)}>Tandai dibaca</button>}</div></article>)}</div>:<p className="muted">Belum ada notifikasi.</p>}</main>;
}
