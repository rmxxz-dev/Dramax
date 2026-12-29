"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, BellRing, CalendarClock, Megaphone, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Announcement = { id:string; title:string; body:string; href:string|null; is_active:boolean; created_at:string };
type Release = { id:string; title:string; description:string|null; scheduled_for:string; status:string; drama_id:string|null; drama?:{title:string}|null };
type Activity = { id:number; action:string; target_type:string|null; details:Record<string,unknown>; created_at:string };

export default function CommunicationsAdminPage() {
  const [allowed,setAllowed] = useState(false);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [announcements,setAnnouncements] = useState<Announcement[]>([]);
  const [releases,setReleases] = useState<Release[]>([]);
  const [activities,setActivities] = useState<Activity[]>([]);
  const [dramas,setDramas] = useState<{id:string;title:string}[]>([]);
  const [broadcast,setBroadcast] = useState({title:"",body:"",href:""});
  const [announcement,setAnnouncement] = useState({title:"",body:"",href:""});
  const [release,setRelease] = useState({title:"",description:"",drama_id:"",scheduled_for:""});

  async function load() {
    setError("");
    const sb = createClient();
    const [a,r,l,d] = await Promise.all([
      sb.from("site_announcements").select("id,title,body,href,is_active,created_at").order("created_at",{ascending:false}).limit(30),
      sb.from("release_schedule").select("id,title,description,scheduled_for,status,drama_id,drama(title)").order("scheduled_for",{ascending:true}).limit(50),
      sb.from("admin_activity_logs").select("id,action,target_type,details,created_at").order("created_at",{ascending:false}).limit(30),
      sb.from("drama").select("id,title").order("title")
    ]);
    const failed = a.error || r.error || l.error || d.error;
    if (failed) setError("Sebagian data belum dapat dimuat. Pastikan SQL Full Feature Upgrade sudah dijalankan. Detail: " + failed.message);
    setAnnouncements((a.data||[]) as Announcement[]);
    setReleases((r.data||[]) as unknown as Release[]);
    setActivities((l.data||[]) as Activity[]);
    setDramas(d.data||[]);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      const sb = createClient();
      const {data:{user}} = await sb.auth.getUser();
      if (!user) { location.href="/login"; return; }
      const {data:p,error:e} = await sb.from("profiles").select("role").eq("id",user.id).single();
      if (!active) return;
      if (e || !["owner","developer"].includes(p?.role||"")) {
        setError("Halaman ini hanya tersedia untuk Owner DRAMAX.");
        setLoading(false);
        return;
      }
      setAllowed(true);
      await load();
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  async function logAction(action:string,targetType:string,details:Record<string,unknown>={}) {
    const sb = createClient();
    const {data:{user}} = await sb.auth.getUser();
    await sb.from("admin_activity_logs").insert({actor_id:user?.id,action,target_type:targetType,details});
  }

  async function sendBroadcast(event:FormEvent) {
    event.preventDefault();
    setBusy(true);setError("");setNotice("");
    const {data,error:rpcError} = await createClient().rpc("owner_broadcast_notification",{
      target_title:broadcast.title.trim(),target_body:broadcast.body.trim(),target_href:broadcast.href.trim()||null
    });
    setBusy(false);
    if(rpcError){setError("Notifikasi belum terkirim. Pastikan migrasi database sudah dijalankan. "+rpcError.message);return;}
    setNotice("Notifikasi berhasil dikirim ke "+Number(data||0).toLocaleString("id-ID")+" akun.");
    setBroadcast({title:"",body:"",href:""});
    await load();
  }

  async function addAnnouncement(event:FormEvent) {
    event.preventDefault();setBusy(true);setError("");setNotice("");
    const sb=createClient();const {data:{user}}=await sb.auth.getUser();
    const {data,error:saveError}=await sb.from("site_announcements").insert({
      title:announcement.title.trim(),body:announcement.body.trim(),href:announcement.href.trim()||null,
      is_active:true,created_by:user?.id
    }).select("id").single();
    setBusy(false);
    if(saveError){setError("Pengumuman gagal disimpan: "+saveError.message);return;}
    await logAction("create_announcement","site_announcement",{id:data?.id,title:announcement.title.trim()});
    setNotice("Pengumuman berhasil diterbitkan.");setAnnouncement({title:"",body:"",href:""});await load();
  }

  async function toggleAnnouncement(item:Announcement) {
    const {error:e}=await createClient().from("site_announcements").update({is_active:!item.is_active}).eq("id",item.id);
    if(e){setError(e.message);return;}
    await logAction(item.is_active?"deactivate_announcement":"activate_announcement","site_announcement",{id:item.id});
    await load();
  }

  async function deleteAnnouncement(item:Announcement) {
    if(!confirm("Hapus pengumuman ini?"))return;
    const {error:e}=await createClient().from("site_announcements").delete().eq("id",item.id);
    if(e){setError(e.message);return;}
    await logAction("delete_announcement","site_announcement",{id:item.id});
    setNotice("Pengumuman dihapus.");await load();
  }

  async function addRelease(event:FormEvent) {
    event.preventDefault();setBusy(true);setError("");setNotice("");
    const sb=createClient();const {data:{user}}=await sb.auth.getUser();
    const {data,error:saveError}=await sb.from("release_schedule").insert({
      title:release.title.trim(),description:release.description.trim()||null,
      drama_id:release.drama_id,scheduled_for:new Date(release.scheduled_for).toISOString(),
      status:"scheduled",created_by:user?.id
    }).select("id").single();
    setBusy(false);
    if(saveError){setError("Jadwal gagal disimpan: "+saveError.message);return;}
    await logAction("create_release_schedule","release_schedule",{id:data?.id,title:release.title.trim()});
    setNotice("Jadwal rilis berhasil ditambahkan.");setRelease({title:"",description:"",drama_id:"",scheduled_for:""});await load();
  }

  async function updateRelease(item:Release,status:string) {
    const {error:e}=await createClient().from("release_schedule").update({status}).eq("id",item.id);
    if(e){setError(e.message);return;}
    await logAction("update_release_schedule","release_schedule",{id:item.id,status});
    await load();
  }

  if(loading)return <main className="admin-shell"><section className="admin-main"><p>Memeriksa akses Owner...</p></section></main>;
  if(!allowed)return <main className="admin-shell"><section className="admin-main"><p className="notice error">{error}</p><Link href="/admin">Kembali ke dashboard</Link></section></main>;

  return <main className="admin-shell">
    <aside className="admin-sidebar">
      <Link href="/" className="auth-logo">DRA<span>MAX</span></Link><small>OWNER CENTER</small>
      <Link className="admin-side-link" href="/admin"><ArrowLeft size={15}/> Dashboard utama</Link>
      <Link className="admin-side-link" href="/admin/reviews">Moderasi ulasan</Link><Link className="admin-side-link" href="/admin/reports">Laporan konten</Link>
      <Link className="admin-side-link" href="/admin/banners">Banner promosi</Link>
      <Link className="admin-side-link" href="/admin/transactions">Transaksi Premium</Link>
    </aside>
    <section className="admin-main">
      <header><div><span className="eyebrow">OWNER TOOLS</span><h1>Komunikasi & Jadwal</h1><p className="muted">Pengumuman, notifikasi massal, jadwal rilis, dan jejak aktivitas Owner.</p></div><span className="admin-badge">OWNER</span></header>
      {error&&<p className="notice error">{error}</p>}{notice&&<p className="notice success">{notice}</p>}
      <div className="admin-panel">
        <h2><BellRing size={18} className="inline mr-2"/>Notifikasi massal</h2>
        <p className="muted">Kirim informasi ke semua akun DRAMAX melalui pusat notifikasi.</p>
        <form className="admin-form" onSubmit={sendBroadcast}>
          <input required minLength={2} maxLength={120} placeholder="Judul notifikasi" value={broadcast.title} onChange={e=>setBroadcast({...broadcast,title:e.target.value})}/>
          <textarea required minLength={2} maxLength={2000} placeholder="Isi notifikasi untuk semua pengguna" value={broadcast.body} onChange={e=>setBroadcast({...broadcast,body:e.target.value})}/>
          <input type="text" placeholder="Tautan tujuan (opsional), contoh: /premium" value={broadcast.href} onChange={e=>setBroadcast({...broadcast,href:e.target.value})}/>
          <button className="loginbtn" disabled={busy}>{busy?"Memproses...":"Kirim ke semua pengguna"}</button>
        </form>
      </div>
      <div className="admin-panel">
        <h2><Megaphone size={18} className="inline mr-2"/>Pengumuman DRAMAX</h2>
        <form className="admin-form" onSubmit={addAnnouncement}>
          <input required minLength={2} maxLength={120} placeholder="Judul pengumuman" value={announcement.title} onChange={e=>setAnnouncement({...announcement,title:e.target.value})}/>
          <textarea required minLength={2} maxLength={2000} placeholder="Isi pengumuman yang tampil di platform" value={announcement.body} onChange={e=>setAnnouncement({...announcement,body:e.target.value})}/>
          <input placeholder="Tautan tujuan (opsional)" value={announcement.href} onChange={e=>setAnnouncement({...announcement,href:e.target.value})}/>
          <button className="loginbtn" disabled={busy}>Terbitkan pengumuman</button>
        </form>
        <div className="admin-list">
          {announcements.map(item=><article className="admin-row" key={item.id}><div><b>{item.title}</b><small>{item.body}</small><small>{item.is_active?"Aktif":"Nonaktif"} · {new Date(item.created_at).toLocaleString("id-ID")}</small></div><button onClick={()=>toggleAnnouncement(item)}>{item.is_active?"Nonaktifkan":"Aktifkan"}</button><button className="danger-btn" onClick={()=>deleteAnnouncement(item)}><Trash2 size={14}/></button></article>)}
          {!announcements.length&&<p className="muted">Belum ada pengumuman.</p>}
        </div>
      </div>
      <div className="admin-panel">
        <h2><CalendarClock size={18} className="inline mr-2"/>Jadwal rilis drama</h2>
        <form className="admin-form" onSubmit={addRelease}>
          <input required minLength={2} maxLength={160} placeholder="Judul jadwal / episode" value={release.title} onChange={e=>setRelease({...release,title:e.target.value})}/>
          <select required value={release.drama_id} onChange={e=>setRelease({...release,drama_id:e.target.value})}><option value="">Pilih drama</option>{dramas.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select>
          <input required type="datetime-local" value={release.scheduled_for} onChange={e=>setRelease({...release,scheduled_for:e.target.value})}/>
          <textarea placeholder="Catatan jadwal (opsional)" value={release.description} onChange={e=>setRelease({...release,description:e.target.value})}/>
          <button className="loginbtn" disabled={busy||!dramas.length}>Tambah jadwal rilis</button>
        </form>
        <div className="admin-list">
          {releases.map(item=><article className="admin-row" key={item.id}><div><b>{item.title}</b><small>{item.drama?.title||"Drama"} · {new Date(item.scheduled_for).toLocaleString("id-ID")}</small><small>{item.description||"—"}</small></div><select aria-label={"Status jadwal "+item.title} value={item.status} onChange={e=>updateRelease(item,e.target.value)}><option value="scheduled">Terjadwal</option><option value="released">Dirilis</option><option value="cancelled">Dibatalkan</option></select></article>)}
          {!releases.length&&<p className="muted">Belum ada jadwal rilis.</p>}
        </div>
      </div>
      <div className="admin-panel">
        <h2><ShieldCheck size={18} className="inline mr-2"/>Riwayat aktivitas pengelola</h2>
        <p className="muted">Log aktivitas yang dicatat oleh fitur komunikasi dan jadwal.</p>
        <div className="admin-list">{activities.map(item=><article className="admin-row" key={item.id}><div><b>{item.action}</b><small>{item.target_type||"Platform"} · {new Date(item.created_at).toLocaleString("id-ID")}</small></div></article>)}{!activities.length&&<p className="muted">Belum ada aktivitas tercatat.</p>}</div>
      </div>
      <div className="flex justify-end"><button className="outline-btn" onClick={()=>void load()}><RefreshCw size={15}/> Muat ulang data</button></div>
    </section>
  </main>;
}
