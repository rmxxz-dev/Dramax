import type { MetadataRoute } from "next";

const siteUrl = "https://dramax-sjn8.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api/",
          "/login",
          "/profile",
          "/favorites",
          "/history",
          "/notifications",
          "/payment/",
          "/purchases",
          "/watch/",
          "/auth/",
          "/reset-password",
        ],
      },
    ],
    sitemap: siteUrl + "/sitemap.xml",
  };
}
