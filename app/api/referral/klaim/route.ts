import { asalSama, identifikasi } from "@/lib/admin";
import { gagal } from "@/lib/akses-soal";
import { checkRateLimit } from "@/lib/rate-limit";
import { klaimReferral } from "@/lib/referral";
import { getPengaturan } from "@/lib/settings";

const MINGGU_MS = 7 * 24 * 60 * 60 * 1000;

/** Akun baru mencatat kode undangan yang dibawanya. Hasilnya hanya status; bonus baru berlaku setelah soal pertama. */
export async function POST(request: Request) {
  if (!asalSama(request)) return gagal(403, "Permintaan ditolak.");
  const user = await identifikasi();
  if (!user) return gagal(401, "Silakan masuk dulu.");
  // Cegah menebak-nebak kode.
  const batas = await checkRateLimit(`refklaim:u:${user.id}`, 10, MINGGU_MS);
  if (!batas.ok) return gagal(429, "Terlalu banyak percobaan. Coba lagi nanti.");

  let kode = "";
  try {
    const body = (await request.json()) as { kode?: unknown };
    kode = typeof body.kode === "string" ? body.kode.trim().toUpperCase() : "";
  } catch {
    return gagal(400, "Permintaan tidak valid.");
  }
  const status = await klaimReferral(user.id, kode);
  const diskon = status === "ok" ? (await getPengaturan()).diskonDiundang : 0;
  return Response.json({ ok: true, status, diskon });
}
