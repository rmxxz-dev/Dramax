"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Account = { id:string; email:string|null; display_name:string|null; role:string; premium_status:string; created_at:string };
type Drama = { id:string; title:string; country:string; status:string };
type Episode = { id:string; drama_id:string; episode_number:number; is_premium:boolean; published_at:string|null };

export default function AdminPage() {
  const [ready,setReady]=useState(false), [isOwner,setIsOwner]=useState(false);
  const [error,setError]=useState(""), [notice,setNotice]=useState("");
  const [tab,setTab]=useState("overview");
  const [dramas,setDramas]=useState<Drama[]>([]), [episodes,setEpisodes]=useState<Episode[]>([]);
  const [accounts,setAccounts]=useState<Account[]>([]);
  const [stats,setStats]=useState({dramas:0,episodes:0,users:0,premium:0});
  const [analytics,setAnalytics]=useState({total_views:0,unique_viewers:0,approved_orders:0,approved_revenue:0,pending_orders:0,registered_users:0,published_dramas:0,published_episodes:0});
  const [form,setForm]=useState({title:"",country:"China",synopsis:"",poster_url:"",genre:"Romantis",is_premium:false});
  const [editingDrama,setEditingDrama]=useState<string|null>(null);
  const [editForm,setEditForm]=useState({title:"",country:"China",synopsis:"",poster_url:"",genre:"",is_premium:false,status:"published"});
  const [editPosterFile,setEditPosterFile]=useState<File|null>(null);
  const [savingDrama,setSavingDrama]=useState(false);
  const [epForm,setEpForm]=useState({drama_id:"",episode_number:"1",duration_seconds:"",is_premium:false,published:false});
  const [videoFile,setVideoFile]=useState<File|null>(null);
  const [posterFile,setPosterFile]=useState<File|null>(null);
  const [uploading,setUploading]=useState(false);
  const [savingUser,setSavingUser]=useState("");
  const sbRef=useRef<ReturnType<typeof createClient>|null>(null);
  function getClient(){ if(!sbRef.current) sbRef.current=createClient(); return sbRef.current; }

  useEffect(()=>{(async()=>{const {data:{user}}=await getClient().auth.getUser();if(!user){location.href="/login";return;}
    const {data:p,error:e}=await getClient().from("profiles").select("role").eq("id",user.id).single();
    if(e||!p||!["owner","developer","admin"].includes(p.role)){setError("Akses ditolak. Halaman ini khusus pengelola DRAMAX.");return;}
    setIsOwner(["owner","developer"].includes(p.role));setReady(true);await load();
  })();},[]);

  async function load(){
    const sb=getClient();
    setError("");
    const [d,e,u,p]=await Promise.all([
      sb.from("drama").select("id,title,country,status").order("created_at",{ascending:false}),
      sb.from("episodes").select("id,drama_id,episode_number,is_premium,published_at").order("episode_number"),
      sb.from("profiles").select("id"),
      sb.from("profiles").select("id").eq("premium_status","active")
    ]);
    if(d.error||e.error||u.error||p.error){setError(d.error?.message||e.error?.message||u.error?.message||p.error?.message||"Gagal memuat data.");}
    setDramas(d.data||[]);setEpisodes(e.data||[]);
    setStats({dramas:d.data?.length||0,episodes:e.data?.length||0,users:u.data?.length||0,premium:p.data?.length||0});
    const {data:{user:currentUser}}=await sb.auth.getUser();
    if(currentUser){
      const {data:roleData}=await sb.from("profiles").select("role").eq("id",currentUser.id).single();
      if(["owner","developer"].includes(roleData?.role||"")){
        const {data:a,error:ae}=await sb.from("profiles").select("id,email,display_name,role,premium_status,created_at").order("created_at",{ascending:false}).limit(250);
        if(ae)setError(ae.message);setAccounts(a||[]);
        const {data:summary,error:summaryError}=await sb.rpc("owner_analytics_summary");
        if(summaryError)setError(summaryError.message);
        else {const value=Array.isArray(summary)?summary[0]:summary;if(value)setAnalytics({total_views:Number(value.total_views||0),unique_viewers:Number(value.unique_viewers||0),approved_orders:Number(value.approved_orders||0),approved_revenue:Number(value.approved_revenue||0),pending_orders:Number(value.pending_orders||0),registered_users:Number(value.registered_users||0),published_dramas:Number(value.published_dramas||0),published_episodes:Number(value.published_episodes||0)});}
      }
    }
  }

  async function addDrama(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const sb=getClient();setError("");let posterUrl=form.poster_url.trim();if(posterFile){if(!["image/jpeg","image/png","image/webp"].includes(posterFile.type)){setError("Poster harus JPG, PNG, atau WEBP.");return;}const ext=posterFile.name.split(".").pop()?.toLowerCase()||"jpg";const path=crypto.randomUUID()+"."+ext;const {error:uploadError}=await sb.storage.from("drama-posters").upload(path,posterFile,{contentType:posterFile.type,upsert:false});if(uploadError){setError("Poster gagal diunggah: "+uploadError.message);return;}posterUrl=sb.storage.from("drama-posters").getPublicUrl(path).data.publicUrl;}const {error}=await sb.from("drama").insert({title:form.title,country:form.country,synopsis:form.synopsis,poster_url:posterUrl,genre:form.genre.split(",").map(x=>x.trim()).filter(Boolean),is_premium:form.is_premium});
    if(error){setError(error.message);return;}setNotice("Drama berhasil disimpan.");setForm({title:"",country:"China",synopsis:"",poster_url:"",genre:"Romantis",is_premium:false});setPosterFile(null);await load();}
  function startEditDrama(d:Drama){
    const sb=getClient();
    setEditingDrama(d.id);setEditPosterFile(null);setError("");setNotice("");
    void (async()=>{
      const {data,error}=await sb.from("drama").select("title,country,synopsis,poster_url,genre,is_premium,status").eq("id",d.id).single();
      if(error){setError("Gagal memuat detail drama: "+error.message);return;}
      setEditForm({title:data.title||"",country:data.country||"China",synopsis:data.synopsis||"",poster_url:data.poster_url||"",genre:Array.isArray(data.genre)?data.genre.join(", "):"",is_premium:!!data.is_premium,status:data.status||"published"});
    })();
  }
  async function saveDramaEdit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!editingDrama)return;
    const sb=getClient();setSavingDrama(true);setError("");setNotice("");
    let posterUrl=editForm.poster_url.trim();
    if(editPosterFile){
      if(!["image/jpeg","image/png","image/webp"].includes(editPosterFile.type)){setSavingDrama(false);setError("Poster harus JPG, PNG, atau WEBP.");return;}
      const ext=editPosterFile.name.split(".").pop()?.toLowerCase()||"jpg";
      const path=crypto.randomUUID()+"."+ext;
      const {error:uploadError}=await sb.storage.from("drama-posters").upload(path,editPosterFile,{contentType:editPosterFile.type,upsert:false});
      if(uploadError){setSavingDrama(false);setError("Poster gagal diunggah: "+uploadError.message);return;}
      posterUrl=sb.storage.from("drama-posters").getPublicUrl(path).data.publicUrl;
    }
    const {error}=await sb.from("drama").update({title:editForm.title.trim(),country:editForm.country,synopsis:editForm.synopsis,poster_url:posterUrl,genre:editForm.genre.split(",").map(x=>x.trim()).filter(Boolean),is_premium:editForm.is_premium,status:editForm.status}).eq("id",editingDrama);
    setSavingDrama(false);
    if(error){setError("Perubahan drama gagal disimpan: "+error.message);return;}
    setNotice("Informasi drama berhasil diperbarui.");setEditingDrama(null);setEditPosterFile(null);await load();
  }
  async function updateDrama(id:string,status:string){const sb=getClient();const {error}=await sb.from("drama").update({status}).eq("id",id);if(error)setError(error.message);else{setNotice("Status drama diperbarui.");await load();}}
  async function deleteDrama(id:string){const sb=getClient();if(!confirm("Hapus drama dan semua episodenya?"))return;setError("");const [{data:eps},{data:d}]=await Promise.all([sb.from("episodes").select("id").eq("drama_id",id),sb.from("drama").select("poster_url").eq("id",id).maybeSingle()]);const episodeIds=(eps||[]).map(x=>x.id);if(episodeIds.length){const {data:streams}=await sb.from("episode_streams").select("video_hls_url").in("episode_id",episodeIds);const paths=(streams||[]).map(x=>x.video_hls_url).filter((x:string)=>x&&!x.startsWith("http://")&&!x.startsWith("https://"));if(paths.length)await sb.storage.from("drama-videos").remove(paths);}const poster=d?.poster_url||"";const marker="/storage/v1/object/public/drama-posters/";if(poster.includes(marker)){const path=decodeURIComponent(poster.split(marker)[1].split("?")[0]);if(path)await sb.storage.from("drama-posters").remove([path]);}const {error}=await sb.from("drama").delete().eq("id",id);if(error)setError(error.message);else{setNotice("Drama dan file terkait berhasil dihapus.");await load();}}
  async function addEpisode(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!videoFile){setError("Pilih file video MP4 terlebih dahulu.");return;}
    if(!videoFile.name.toLowerCase().endsWith(".mp4") || (videoFile.type && videoFile.type!=="video/mp4")){setError("Format video harus MP4.");return;}
    const sb=getClient();setError("");setNotice("");setUploading(true);
    const episodeId=crypto.randomUUID();
    const storagePath=episodeId+".mp4";
    const {error:uploadError}=await sb.storage.from("drama-videos").upload(storagePath,videoFile,{contentType:"video/mp4",cacheControl:"3600",upsert:false});
    if(uploadError){setUploading(false);setError("Video gagal diunggah: "+uploadError.message);return;}
    const {data:created,error}=await sb.from("episodes").insert({id:episodeId,drama_id:epForm.drama_id,episode_number:Number(epForm.episode_number),duration_seconds:epForm.duration_seconds?Number(epForm.duration_seconds):null,is_premium:epForm.is_premium,published_at:epForm.published?new Date().toISOString():null}).select("id").single();
    if(error||!created){await sb.storage.from("drama-videos").remove([storagePath]);setUploading(false);setError(error?.message||"Gagal membuat episode.");return;}
    const {error:streamError}=await sb.from("episode_streams").insert({episode_id:created.id,video_hls_url:storagePath});
    if(streamError){await sb.from("episodes").delete().eq("id",created.id);await sb.storage.from("drama-videos").remove([storagePath]);setUploading(false);setError("Data video gagal disimpan: "+streamError.message);return;}
    setNotice("Episode dan video berhasil diunggah.");
    setEpForm({...epForm,episode_number:String(Number(epForm.episode_number)+1),duration_seconds:""});
    setVideoFile(null);setUploading(false);await load();
  }
  async function publishEpisode(id:string,published:boolean){const sb=getClient();const {error}=await sb.from("episodes").update({published_at:published?new Date().toISOString():null}).eq("id",id);if(error)setError(error.message);else await load();}
  async function deleteEpisode(id:string){const sb=getClient();if(!confirm("Hapus episode ini?"))return;const {data:stream}=await sb.from("episode_streams").select("video_hls_url").eq("episode_id",id).maybeSingle();const path=stream?.video_hls_url;if(path&&!path.startsWith("http://")&&!path.startsWith("https://"))await sb.storage.from("drama-videos").remove([path]);const {error}=await sb.from("episodes").delete().eq("id",id);if(error)setError(error.message);else{setNotice("Episode dan file videonya berhasil dihapus.");await load();}}
  async function saveAccount(a:Account,role:string,premium_status:string){const sb=getClient();setSavingUser(a.id);setError("");const {error}=await sb.rpc("owner_update_account",{target_user_id:a.id,target_role:role,target_premium_status:premium_status});setSavingUser("");if(error){setError(error.message);return;}setNotice("Akses akun berhasil diperbarui.");await load();}
  async function logout(){const sb=getClient();await sb.auth.signOut();location.href="/";}

  if(!ready)return <main className="admin-shell"><div className="admin-main"><h1>DRAMAX Control Center</h1><p>{error||"Memeriksa akses..."}</p><Link href="/">Kembali ke beranda</Link></div></main>;
  const tabs=[["overview","Ringkasan"],["dramas","Drama"],["episodes","Episode"],["users","Pengguna"],["premium","Premium"],["analytics","Analitik"]].filter(([key])=>!["users","analytics"].includes(key)||isOwner);
  return <main className="admin-shell">
    <aside className="admin-sidebar"><Link href="/" className="auth-logo">DRA<span>MAX</span></Link><small>CONTROL CENTER</small>
      {tabs.map(([key,label])=><button key={key} className={tab===key?"selected":""} onClick={()=>{setTab(key);setError("");setNotice("");}}>{label}</button>)}
      <Link className="admin-side-link" href="/admin/communications">Komunikasi & Jadwal</Link><Link className="admin-side-link" href="/admin/reviews">Moderasi Ulasan</Link><Link className="admin-side-link" href="/admin/reports">Laporan Konten</Link><Link className="admin-side-link" href="/admin/banners">Banner Promosi</Link>{isOwner&&<Link className="admin-side-link" href="/admin/transactions">Transaksi Owner</Link>}
      <button onClick={logout}>Keluar</button>
    </aside>
    <section className="admin-main"><header><div><span className="eyebrow">DRAMAX ADMINISTRATION</span><h1>{tabs.find(x=>x[0]===tab)?.[1]}</h1><p className="muted">Panel pengelolaan DRAMAX.</p></div><span className="admin-badge">{isOwner?"OWNER":"ADMIN"}</span></header>
      {error&&<p className="notice error" role="alert">{error}</p>}{notice&&<p className="notice success" role="status">{notice}</p>}
      {tab==="overview"&&<><div className="stats-grid">{[["Drama",stats.dramas],["Episode",stats.episodes],["Pengguna",stats.users],["Premium aktif",stats.premium]].map(x=><article key={x[0]}><small>{x[0]}</small><strong>{x[1]}</strong><span>Data Supabase</span></article>)}</div><div className="admin-panel"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2>Verifikasi transaksi Premium</h2><p className="muted">Ada {analytics.pending_orders} transaksi yang menunggu pemeriksaan.</p></div><Link className="primary" href="/admin/transactions">Periksa transaksi →</Link></div></div><div className="admin-panel"><h2>Ringkasan operasional</h2><p>Kelola katalog, episode, status tayang, dan akses akun dari menu di samping.</p><p className="muted">Pastikan setiap video dan poster yang diunggah memiliki hak distribusi.</p></div></>}
      {tab==="dramas"&&<><div className="admin-panel"><h2>Tambah drama</h2><form className="admin-form" onSubmit={addDrama}><input required placeholder="Judul drama" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/><select value={form.country} onChange={e=>setForm({...form,country:e.target.value})}>{["China","Korea","Thailand","Indonesia","Jepang","Lainnya"].map(x=><option key={x}>{x}</option>)}</select><input placeholder="Genre, pisahkan koma (contoh: Animasi, Action, Petualangan)" value={form.genre} onChange={e=>setForm({...form,genre:e.target.value})}/><label>Unggah poster (JPG/PNG/WEBP)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPosterFile(e.target.files?.[0]||null)}/></label>{posterFile&&<small>Poster dipilih: {posterFile.name}</small>}<input type="url" placeholder="Atau URL poster (opsional)" value={form.poster_url} onChange={e=>setForm({...form,poster_url:e.target.value})}/><textarea placeholder="Sinopsis" value={form.synopsis} onChange={e=>setForm({...form,synopsis:e.target.value})}/><label><input type="checkbox" checked={form.is_premium} onChange={e=>setForm({...form,is_premium:e.target.checked})}/> Drama Premium</label><button className="loginbtn">Simpan drama</button></form></div><div className="admin-panel"><h2>Daftar drama</h2>{dramas.length===0?<p>Belum ada drama.</p>:dramas.map(d=><div className="admin-row" key={d.id}><b>{d.title}</b><select value={d.status} onChange={e=>updateDrama(d.id,e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select><button type="button" onClick={()=>startEditDrama(d)}>Edit</button><button className="danger-btn" onClick={()=>deleteDrama(d.id)}>Hapus</button></div>)}
      {editingDrama&&<div className="admin-panel"><div className="flex flex-wrap items-center justify-between gap-3"><h2>Edit drama</h2><button type="button" onClick={()=>{setEditingDrama(null);setEditPosterFile(null);}}>Tutup</button></div><form className="admin-form" onSubmit={saveDramaEdit}><input required placeholder="Judul drama" value={editForm.title} onChange={e=>setEditForm({...editForm,title:e.target.value})}/><select value={editForm.country} onChange={e=>setEditForm({...editForm,country:e.target.value})}>{["China","Korea","Thailand","Indonesia","Jepang","Lainnya","America"].map(x=><option key={x}>{x}</option>)}</select><input placeholder="Genre, pisahkan koma" value={editForm.genre} onChange={e=>setEditForm({...editForm,genre:e.target.value})}/><label>Ganti poster (JPG/PNG/WEBP)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setEditPosterFile(e.target.files?.[0]||null)}/></label>{editPosterFile&&<small>Poster baru: {editPosterFile.name}</small>}<input type="url" placeholder="URL poster" value={editForm.poster_url} onChange={e=>setEditForm({...editForm,poster_url:e.target.value})}/><textarea placeholder="Sinopsis" value={editForm.synopsis} onChange={e=>setEditForm({...editForm,synopsis:e.target.value})}/><select value={editForm.status} onChange={e=>setEditForm({...editForm,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select><label><input type="checkbox" checked={editForm.is_premium} onChange={e=>setEditForm({...editForm,is_premium:e.target.checked})}/> Drama Premium</label><button className="loginbtn" disabled={savingDrama}>{savingDrama?"Menyimpan...":"Simpan perubahan"}</button></form></div>}</div></>}
      {tab==="episodes"&&<><div className="admin-panel"><h2>Tambah episode</h2><form className="admin-form" onSubmit={addEpisode}><select required value={epForm.drama_id} onChange={e=>setEpForm({...epForm,drama_id:e.target.value})}><option value="">Pilih drama</option>{dramas.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select><input type="number" min="1" required placeholder="Nomor episode" value={epForm.episode_number} onChange={e=>setEpForm({...epForm,episode_number:e.target.value})}/><label>Unggah video episode (MP4)<input key={videoFile?.name||"empty"} required type="file" accept="video/mp4,.mp4" onChange={e=>setVideoFile(e.target.files?.[0]||null)}/></label>{videoFile&&<small>File dipilih: {videoFile.name} · {(videoFile.size/1024/1024).toFixed(1)} MB</small>}<input type="number" min="1" placeholder="Durasi (detik, opsional)" value={epForm.duration_seconds} onChange={e=>setEpForm({...epForm,duration_seconds:e.target.value})}/><label><input type="checkbox" checked={epForm.is_premium} onChange={e=>setEpForm({...epForm,is_premium:e.target.checked})}/> Episode Premium</label><label><input type="checkbox" checked={epForm.published} onChange={e=>setEpForm({...epForm,published:e.target.checked})}/> Langsung publikasikan</label><button className="loginbtn" disabled={uploading}>{uploading?"Mengunggah video...":"Unggah & simpan episode"}</button></form></div><div className="admin-panel"><h2>Daftar episode</h2>{episodes.length===0?<p>Belum ada episode.</p>:episodes.map(ep=><div className="admin-row" key={ep.id}><b>{dramas.find(d=>d.id===ep.drama_id)?.title||"Drama"} · Episode {ep.episode_number}</b><button onClick={()=>publishEpisode(ep.id,!ep.published_at)}>{ep.published_at?"Jadikan draft":"Publikasikan"}</button><button className="danger-btn" onClick={()=>deleteEpisode(ep.id)}>Hapus</button></div>)}</div></>}{tab==="users"&&<div className="admin-panel"><h2>Manajemen akun</h2>{!isOwner?<p>Daftar akun dan pengaturan hak akses hanya tersedia untuk Owner.</p>:accounts.map(a=><div className="admin-row account-row" key={a.id}><div><b>{a.display_name||a.email||"Pengguna"}</b><small>{a.email||a.id}</small></div><select aria-label="Role akun" value={a.role} disabled={a.role==="owner"||savingUser===a.id} onChange={e=>saveAccount(a,e.target.value,a.premium_status)}><option value="member">Member</option><option value="admin">Admin</option><option value="owner">Owner</option><option value="developer">Developer</option></select><select aria-label="Status Premium" value={a.premium_status} disabled={savingUser===a.id} onChange={e=>saveAccount(a,a.role,e.target.value)}><option value="free">Free</option><option value="active">Premium aktif</option><option value="expired">Expired</option></select></div>)}</div>}
      {tab==="premium"&&<div className="admin-panel"><h2>Manajemen Premium</h2><p><b>{stats.premium}</b> akun berstatus Premium aktif.</p><p>Atur QRIS, harga, dan durasi paket. Pemeriksaan transaksi tersedia langsung dari menu Ringkasan.</p><Link className="primary" href="/admin/premium">Buka Pengaturan Premium & Pembayaran →</Link></div>}
      {tab==="analytics"&&<><div className="stats-grid"><article><small>Total pemutaran</small><strong>{analytics.total_views.toLocaleString("id-ID")}</strong><span>Video mulai diputar</span></article><article><small>Penonton</small><strong>{analytics.unique_viewers.toLocaleString("id-ID")}</strong><span>Perkiraan akun / sesi</span></article><article><small>Pendapatan disetujui</small><strong>{new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(analytics.approved_revenue)}</strong><span>{analytics.approved_orders} transaksi lunas</span></article><article><small>Menunggu verifikasi</small><strong>{analytics.pending_orders}</strong><span>Transaksi Premium</span></article></div><div className="admin-panel"><h2>Ringkasan katalog</h2><p>{analytics.published_dramas} drama tayang · {analytics.published_episodes} episode tayang · {analytics.registered_users} akun terdaftar.</p><p className="muted">Tontonan dihitung saat video benar-benar mulai diputar. Pendapatan dihitung dari transaksi yang disetujui Owner, bukan pesanan yang belum lunas.</p></div></>}
    </section>
  </main>;
}
