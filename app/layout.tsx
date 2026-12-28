import type { Metadata } from "next";
import "./globals.css";
import SiteAvailabilityGate from "@/components/site-availability-gate";

const siteUrl = "https://dramax-sjn8.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "DRAMAX — Cerita yang Bikin Ketagihan",
    template: "%s | DRAMAX",
  },
  description: "Temukan dan nikmati drama pendek pilihan dari berbagai negara di DRAMAX.",
  applicationName: "DRAMAX",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "DRAMAX",
    title: "DRAMAX — Cerita yang Bikin Ketagihan",
    description: "Temukan dan nikmati drama pendek pilihan dari berbagai negara.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "DRAMAX — Cerita yang Bikin Ketagihan",
    description: "Temukan dan nikmati drama pendek pilihan dari berbagai negara.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><SiteAvailabilityGate>{children}</SiteAvailabilityGate><div className="dramax-creator-watermark">Website dibuat oleh <strong>ramzz</strong></div></body></html>;
}