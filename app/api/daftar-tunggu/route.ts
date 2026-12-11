import { asalSama } from "@/lib/admin";
import { gagal } from "@/lib/akses-soal";
import { EMAIL_RE, KUNCI_MINAT } from "@/lib/daftar-tunggu";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAdminClient } from "@/lib/supabase/admin";

const JAM_MS = 60 * 60 * 1000;

/** Pengunjung mendaftar untuk dikabari saat fitur baru siap. Tanpa login; dibatasi per IP. */
export async function POST(request: Request) {
  if (!asalSama(request)) return gagal(403, "Permintaan ditolak.");
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const batas = await checkRateLimit(`tunggu:${ip}`, 8, JAM_MS);
  if (!batas.ok) {
    return gagal(429, "Terlalu banyak percobaan. Coba lagi nanti.", { "Retry-After": String(batas.retryAfterSec) });
  }

  let email = "";
  let minat: string[] = [];
  try {
    const body = (await request.json()) as { email?: unknown; minat?: unknown };
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (Array.isArray(body.minat)) {
      minat = [...new Set(body.minat.filter((k): k is string => typeof k === "string" && KUNCI_MINAT.has(k)))];
    }
  } catch {
    return gagal(400, "Permintaan tidak valid.");
  }
  if (!EMAIL_RE.test(email) || email.length > 254) return gagal(400, "Alamat email belum benar.");

  const db = getAdminClient();
  if (!db) return gagal(503, "Layanan ini belum aktif.");
  // Mendaftar ulang dengan email yang sama hanya memperbarui pilihan (tidak membocorkan apakah email sudah ada).
  const { error } = await db
    .from("daftar_tunggu")
    .upsert({ email, minat, diperbarui: new Date().toISOString() }, { onConflict: "email" });
  if (error) return gagal(500, "Belum bisa menyimpan. Coba lagi sebentar lagi.");
  return Response.json({ ok: true });
}
