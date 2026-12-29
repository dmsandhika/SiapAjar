import type { MetadataRoute } from "next";
import { SITUS_URL } from "@/lib/situs";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITUS_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITUS_URL}/privasi`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
