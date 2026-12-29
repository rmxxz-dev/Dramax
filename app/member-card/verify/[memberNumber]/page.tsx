"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, BadgeCheck, ShieldCheck, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type VerifiedCard = {
  display_name: string | null;
  member_number: string;
  role: string;
  premium_status: string;
  premium_expires_at: string | null;
  member_since: string | null;
  avatar_url: string | null;
  card_status: "active" | "inactive";
};

const dateLabel = (value: string | null) => value
  ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
  : "—";

export default function VerifyMemberCardPage() {
  const params = useParams<{ memberNumber: string }>();
  const [card, setCard] = useState<VerifiedCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const number = decodeURIComponent(params.memberNumber || "").trim().toUpperCase();
      if (!number || number.length > 32) {
        if (active) { setError("Nomor member tidak valid."); setLoading(false); }
        return;
      }
      const { data, error: queryError } = await createClient()
        .rpc("verify_dramax_member_card", { target_member_number: number });
      if (!active) return;
      if (queryError) setError("Verifikasi belum tersedia. Silakan coba lagi nanti.");
      else if (!Array.isArray(data) || !data[0]) setError("Kartu member tidak ditemukan.");
      else setCard(data[0] as VerifiedCard);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [params.memberNumber]);

  const isActive = card?.card_status === "active";
  return (
    <main className="member-card-page">
      <header className="member-card-topbar">
        <Link href="/"><ArrowLeft size={17}/> DRAMAX</Link>
        <span>DRA<strong>MAX</strong> VERIFY</span>
      </header>
      <section className="member-card-intro">
        <span className="eyebrow">MEMBERSHIP AUTHENTICATION</span>
        <h1>Verifikasi Kartu Member</h1>
        <p>Periksa keaslian nomor kartu dan status keanggotaan DRAMAX.</p>
      </section>
      <section className="drx-verify-panel">
        {loading ? <p>Memeriksa data kartu...</p> : error ? (
          <div className="drx-verify-status invalid"><XCircle size={32}/><h2>Tidak dapat diverifikasi</h2><p>{error}</p></div>
        ) : card ? (
          <>
            <div className={"drx-verify-status " + (isActive ? "valid" : "invalid")}>
              {isActive ? <BadgeCheck size={34}/> : <XCircle size={34}/>}
              <h2>{isActive ? "Kartu Terverifikasi" : "Keanggotaan Tidak Aktif"}</h2>
              <p>{isActive ? "Nomor kartu terdaftar di sistem DRAMAX." : "Nomor kartu terdaftar, tetapi status Premium sudah tidak aktif."}</p>
            </div>
            <div className="drx-verify-person">
              {card.avatar_url ? <img src={card.avatar_url} alt="Foto profil member"/> : <span>{(card.display_name || "D").slice(0,1).toUpperCase()}</span>}
              <div><b>{card.display_name || "Member DRAMAX"}</b><small>{card.role} · {card.member_number}</small></div>
            </div>
            <dl className="drx-verify-details">
              <div><dt>Nomor member</dt><dd>{card.member_number}</dd></div>
              <div><dt>Bergabung sejak</dt><dd>{dateLabel(card.member_since)}</dd></div>
              <div><dt>Masa Premium</dt><dd>{card.role === "Owner" ? "Lifetime" : card.premium_expires_at ? dateLabel(card.premium_expires_at) : card.premium_status === "active" ? "Aktif" : "Tidak aktif"}</dd></div>
            </dl>
            <p className="drx-verify-note"><ShieldCheck size={14}/> Data ditampilkan secara terbatas untuk verifikasi kartu.</p>
          </>
        ) : null}
      </section>
    </main>
  );
}
