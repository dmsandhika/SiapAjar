import type { MetadataRoute } from "next";
import { SITUS_URL } from "@/lib/situs";

// Mesin pencari hanya perlu halaman depan dan kebijakan privasi. Area aplikasi, API, dan admin tidak untuk diindeks.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/auth/", "/beranda", "/riwayat", "/paket", "/soal", "/rpm", "/masuk", "/atur-password"],
    },
    sitemap: `${SITUS_URL}/sitemap.xml`,
    host: SITUS_URL,
  };
}
