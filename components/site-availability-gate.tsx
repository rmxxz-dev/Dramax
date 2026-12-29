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
  "Peningkatan Sistem": {
    title: "DRAMAX sedang ditingkatkan.",
    caption: "Kami sedang meningkatkan komponen sistem dan menyiapkan pembaruan agar layanan DRAMAX semakin stabil dan nyaman digunakan.",
    reassurance: "Peningkatan sedang berlangsung. Kami akan segera membuka kembali DRAMAX setelah semuanya siap.",
    symbol: "↗",
  },
  "Pemeliharaan Server": {
    title: "Server DRAMAX sedang dipelihara.",
    caption: "Kami sedang melakukan pemeriksaan dan pemeliharaan server untuk menjaga kestabilan akses serta performa layanan.",
    reassurance: "Mohon tunggu hingga pemeliharaan server selesai. Terima kasih atas pengertiannya.",
    symbol: "▣",
  },
  "Pemeliharaan Database": {
    title: "Database DRAMAX sedang dipelihara.",
    caption: "Kami sedang merawat dan memeriksa database agar data akun, katalog, dan aktivitas menonton tetap berjalan dengan baik.",
    reassurance: "Layanan akan tersedia kembali setelah proses database selesai dengan aman.",
    symbol: "▤",
  },
  "Peningkatan Keamanan": {
    title: "Keamanan DRAMAX sedang ditingkatkan.",
    caption: "Kami sedang menerapkan pemeriksaan dan peningkatan keamanan untuk membantu melindungi akun serta menjaga layanan DRAMAX.",
    reassurance: "Kami mengutamakan keamanan. Silakan kembali setelah proses ini selesai.",
    symbol: "◇",
  },
  "Optimasi Performa": {
    title: "DRAMAX sedang dioptimalkan.",
    caption: "Kami sedang mengoptimalkan kecepatan dan penggunaan sumber daya agar halaman serta pemutaran drama dapat berjalan lebih lancar.",
    reassurance: "Terima kasih sudah menunggu. DRAMAX akan kembali setelah optimasi selesai.",
    symbol: "⚡",
  },
  "Persiapan Fitur Baru": {
    title: "DRAMAX sedang menyiapkan fitur baru.",
    caption: "Kami sedang menyiapkan dan menguji fitur baru sebelum dirilis agar pengalaman pengguna tetap nyaman dan konsisten.",
    reassurance: "Fitur baru sedang dipersiapkan. Sampai jumpa kembali di DRAMAX.",
    symbol: "✦",
  },
  "Kendala Jaringan": {
    title: "DRAMAX sedang menangani kendala jaringan.",
    caption: "Kami sedang memeriksa koneksi dan jalur jaringan yang memengaruhi akses ke layanan DRAMAX.",
    reassurance: "Mohon coba kembali beberapa saat lagi setelah koneksi layanan pulih.",
    symbol: "⌁",
  },
  "Pemulihan Layanan": {
    title: "DRAMAX sedang memulihkan layanan.",
    caption: "Kami sedang memulihkan komponen layanan yang terdampak agar website dapat digunakan kembali secara normal.",
    reassurance: "Proses pemulihan sedang berjalan. Terima kasih atas kesabaranmu.",
    symbol: "↻",
  },
  "Penyesuaian Layanan": {
    title: "DRAMAX sedang melakukan penyesuaian layanan.",
    caption: "Kami sedang menyesuaikan beberapa bagian layanan dan konfigurasi website untuk memastikan semuanya berjalan sesuai rencana.",
    reassurance: "Silakan kembali beberapa saat lagi. Kami menghargai pengertianmu.",
    symbol: "⚙",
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
