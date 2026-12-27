"use client";
import Link from "next/link";
import {useParams} from "next/navigation";
import {useEffect,useState} from "react";
import {ArrowLeft,Star} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
type Review={id:string;rating:number;review:string;created_at:string;user_id:string;profiles?:{display_name:string|null}|null};
export default function ReviewsPage(){
 const {id}=useParams<{id:string}>();const [items,setItems]=useState<Review[]>([]),[title,setTitle]=useState("Drama"),[rating,setRating]=useState(5),[review,setReview]=useState(""),[error,setError]=useState(""),[notice,setNotice]=useState(""),[userId,setUserId]=useState<string|null>(null);
 async function load(){const sb=createClient();const [{data:d},{data:r},{data:{user}}]=await Promise.all([sb.from("drama").select("title").eq("id",id).maybeSingle(),sb.from("drama_reviews").select("id,rating,review,created_at,user_id,profiles(display_name)").eq("drama_id",id).eq("is_visible",true).order("created_at",{ascending:false}),sb.auth.getUser()]);setTitle(d?.title||"Drama");setItems((r||[]) as unknown as Review[]);setUserId(user?.id||null);}
 useEffect(()=>{void load();},[id]);
 async function submit(e:React.FormEvent){e.preventDefault();const sb=createClient();const {data:{user}}=await sb.auth.getUser();if(!user){location.href="/login";return;}const {error}=await sb.from("drama_reviews").upsert({drama_id:id,user_id:user.id,rating,review:review.trim()},{onConflict:"drama_id,user_id"});if(error){setError(error.message);return;}setError("");setNotice("Ulasan berhasil disimpan.");setReview("");await load();}
 const average=items.length?items.reduce((a,x)=>a+x.rating,0)/items.length:0;
 return <main className="library-page"><Link href={"/drama/"+id}><ArrowLeft size={16}/> Kembali ke drama</Link><span className="eyebrow">KOMUNITAS DRAMAX</span><h1>Ulasan · {title}</h1><div className="admin-panel"><b>{average.toFixed(1)} / 5</b> <Star className="inline" size={16} fill="currentColor"/> <span className="muted">· {items.length} ulasan</span></div>
 <form className="admin-panel admin-form" onSubmit={submit}><h2>Tulis ulasan kamu</h2><label>Rating<select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option value={n} key={n}>{n} bintang</option>)}</select></label><textarea maxLength={1200} value={review} onChange={e=>setReview(e.target.value)} placeholder="Ceritakan pendapat kamu tentang drama ini..." /><small>{review.length}/1200 karakter · Satu ulasan per akun, bisa diperbarui.</small>{error&&<p className="notice error">{error}</p>}{notice&&<p className="notice success">{notice}</p>}<button className="loginbtn">Kirim ulasan</button></form>
 <section className="history-list">{items.map(x=><article className="admin-panel" key={x.id}><div className="flex justify-between gap-3"><b>{x.profiles?.display_name||"Pengguna DRAMAX"}</b><span>{ "★".repeat(x.rating)}{"☆".repeat(5-x.rating)}</span></div><p>{x.review||"Memberi rating tanpa komentar."}</p><small className="muted">{new Date(x.created_at).toLocaleDateString("id-ID")}{x.user_id===userId?" · Ulasan kamu":""}</small></article>)}{!items.length&&<p className="muted">Belum ada ulasan. Jadilah yang pertama.</p>}</section></main>;
}
