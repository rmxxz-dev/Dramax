import type { MetadataRoute } from "next";

const siteUrl = "https://dramax-sjn8.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: siteUrl, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: siteUrl + "/premium", lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: siteUrl + "/privacy", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: siteUrl + "/terms", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
