"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type SiteSetting = { is_online: boolean; reason: string };

const SERVICE_MESSAGES: Record<string, { title: string; caption: string; reassurance: string; symbol: string }> = {
  Update: {
    title: "DRAMAX sedang diperbarui.",
    caption: "Kami sedang menambahkan fitur baru dan meningkatkan pengalaman DRAMAX agar kamu bisa menikmati layanan yang lebih baik.",
    reassurance: "Pembaruan sedang kami siapkan. Silakan kembali beberapa saat lagi.",
    symbol: "↻",
  },
  Maintenance: {
    title: "DRAMAX sedang dalam pemeliharaan.",
    caption: "Tim kami sedang melakukan pemeliharaan sistem untuk menjaga keamanan, kestabilan, dan kualitas layanan DRAMAX.",
    reassurance: "Kami akan kembali setelah proses pemeliharaan selesai. Terima kasih atas kesabaranmu.",
    symbol: "⚙",
  },
  Perbaikan: {
    title: "DRAMAX sedang dalam perbaikan.",
    caption: "Kami sedang memperbaiki dan memeriksa beberapa bagian sistem agar DRAMAX dapat kembali berjalan dengan baik.",
    reassurance: "Tim kami sedang mengupayakan perbaikan secepat mungkin. Terima kasih sudah menunggu.",
    symbol: "🛠",
  },
  "Sedang Ada Gangguan": {
    title: "DRAMAX sedang mengalami gangguan.",
    caption: "Sebagian layanan DRAMAX mungkin belum dapat diakses. Tim kami sedang memeriksa penyebab gangguan dan menangani masalahnya.",
    reassurance: "Mohon maaf atas ketidaknyamanannya. Silakan coba kembali beberapa saat lagi.",
    symbol: "!",
  },
  Lainnya: {
    title: "DRAMAX tidak tersedia sementara.",
    caption: "Untuk sementara, layanan DRAMAX belum dapat diakses karena ada penyesuaian layanan yang sedang kami tangani.",
    reassurance: "Terima kasih atas pengertian dan kesabaranmu.",
    symbol: "i",
  },
};

function getReasonType(reason: string) {
  const known = Object.keys(SERVICE_MESSAGES);
  return known.find((item) => reason === item || reason.startsWith(item + " — ")) || "Lainnya";
}

export default function SiteAvailabilityGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [setting, setSetting] = useState<SiteSetting | null>(null);
  const [privileged, setPrivileged] = useState(false);

  useEffect(() => {
    const sb = createClient();
    let active = true;

    async function refresh() {
      const { data: row } = await sb.from("site_control").select("is_online,reason").eq("id", 1).maybeSingle();
      const { data: { user } } = await sb.auth.getUser();
      let canManage = false;
      if (user) {
        const { data: profile } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
        canManage = ["admin", "owner"].includes(profile?.role || "");
      }
      if (!active) return;
      setSetting(row ? { is_online: Boolean(row.is_online), reason: row.reason || "" } : null);
      setPrivileged(canManage);
    }

    void refresh();
    const { data: auth } = sb.auth.onAuthStateChange(() => { window.setTimeout(() => { void refresh(); }, 0); });
    const refreshTimer = window.setInterval(() => { void refresh(); }, 30000);
    return () => {
      active = false;
      auth.subscription.unsubscribe();
      window.clearInterval(refreshTimer);
    };
  }, [pathname]);

  const isAuthRoute = pathname === "/login" || pathname.startsWith("/auth");
  const isControlRoute = pathname === "/site-control";
  const isDown = setting !== null && !setting.is_online && !privileged && !isAuthRoute && !isControlRoute;
  const reasonType = useMemo(() => getReasonType(setting?.reason || ""), [setting?.reason]);
  const message = SERVICE_MESSAGES[reasonType];
  const reasonDetail = setting?.reason?.startsWith(reasonType + " — ")
    ? setting.reason.slice(reasonType.length + 3)
    : "";

  return <>
    {isDown ? (
      <main className="maintenance-screen">
        <section className="maintenance-card">
          <div className="maintenance-mark">DRA<span>MAX</span></div>
          <div className="maintenance-symbol">{message.symbol}</div>
          <span className="eyebrow">PEMBERITAHUAN LAYANAN</span>
          <h1>{message.title}</h1>
          <p>{message.caption}</p>
          {setting?.reason && <div className="maintenance-reason"><small>STATUS LAYANAN</small><strong>{reasonDetail || (reasonType === "Lainnya" ? setting.reason : reasonType)}</strong></div>}
          <p className="maintenance-reassurance">{message.reassurance}</p>
          <button type="button" onClick={() => window.location.reload()}>Coba lagi</button>
          <small className="maintenance-foot">Terima kasih sudah menunggu · DRAMAX</small>
        </section>
      </main>
    ) : children}
    {privileged && <Link className="site-control-float" href="/site-control" aria-label="Kontrol Website">⚙ <span>Kontrol Website</span></Link>}
  </>;
}
