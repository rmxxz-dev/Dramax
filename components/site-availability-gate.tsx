"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type SiteSetting = { is_online: boolean; reason: string };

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

  return <>
    {isDown ? (
      <main className="maintenance-screen">
        <section className="maintenance-card">
          <div className="maintenance-mark">DRA<span>MAX</span></div>
          <div className="maintenance-symbol">⚙</div>
          <span className="eyebrow">PEMBERITAHUAN LAYANAN</span>
          <h1>DRAMAX sedang dalam pemeliharaan.</h1>
          <p>Saat ini layanan DRAMAX belum dapat diakses sementara waktu. Tim kami sedang menangani proses berikut agar website dapat kembali berjalan dengan baik.</p>
          {setting?.reason && <div className="maintenance-reason"><small>STATUS LAYANAN</small><strong>{setting.reason}</strong></div>}
          <p className="maintenance-reassurance">Silakan kunjungi kembali beberapa saat lagi. Terima kasih atas pengertian dan kesabaranmu.</p>
          <button type="button" onClick={() => window.location.reload()}>Coba lagi</button>
          <small className="maintenance-foot">Terima kasih sudah menunggu · DRAMAX</small>
        </section>
      </main>
    ) : children}
    {privileged && <Link className="site-control-float" href="/site-control" aria-label="Kontrol Website">⚙ <span>Kontrol Website</span></Link>}
  </>;
}
