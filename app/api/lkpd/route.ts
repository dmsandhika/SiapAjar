import { z } from "zod";
import { AiError } from "@/lib/ai";
import { asalSama } from "@/lib/admin";
import { gagal as fail, gerbangKuota } from "@/lib/akses-soal";
import { simpanLkpd } from "@/lib/lkpd/simpan";
import { susunLkpd } from "@/lib/lkpd/susun";
import { bentukRpmDokumen } from "@/lib/rpm/schemas";

export const maxDuration = 60;

/** RPM 4 pertemuan yang panjang sekalipun jauh di bawah ini; batas mencegah kiriman raksasa dijadikan prompt. */
const BATAS_BYTE = 200_000;

const bodySchema = z.object({
  hasil: z.unknown(),
  pertemuan: z.number().int().min(1).max(20),
  /** Id RPM di Riwayat; bila ada dan milik akun ini, LKPD disimpan bersamanya. */
  rpmId: z.string().uuid().nullish(),
});

/**
 * Membuat LKPD untuk satu pertemuan dari RPM yang dikirim klien. Hanya untuk yang login (RPM sendiri butuh akun).
 * Jatah LKPD kelipatan jatah RPM (lihat PENGALI_LKPD); dikembalikan bila tidak ada hasil untuk guru.
 */
export async function POST(request: Request) {
  const mulai = Date.now();
  // Memotong jatah, jadi hanya dari situs ini sendiri (lapisan tambahan di atas SameSite). Dicek sebelum jatah disentuh.
  if (!asalSama(request)) return fail(403, "Permintaan ditolak.");
  const gerbang = await gerbangKuota(request, "lkpd");
  if ("response" in gerbang) return gerbang.response;
  const { kembalikan, user } = gerbang;
  if (!user) {
    await kembalikan();
    return fail(401, "Masuk dulu untuk membuat LKPD.");
  }

  let mentah: string;
  try {
    mentah = await request.text();
  } catch {
    await kembalikan();
    return fail(400, "Permintaan tidak valid.");
  }
  if (mentah.length > BATAS_BYTE) {
    await kembalikan();
    return fail(413, "Data RPM terlalu besar.");
  }
  let body: unknown;
  try {
    body = JSON.parse(mentah);
  } catch {
    await kembalikan();
    return fail(400, "Permintaan tidak valid.");
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success || !bentukRpmDokumen(parsed.data.hasil)) {
    await kembalikan();
    return fail(400, "Data RPM tidak valid.");
  }
  const rpm = parsed.data.hasil;
  if (!rpm.pertemuan.some((p) => p.pertemuan === parsed.data.pertemuan)) {
    await kembalikan();
    return fail(400, `RPM ini tidak punya pertemuan ${parsed.data.pertemuan}.`);
  }

  try {
    const data = await susunLkpd(rpm, parsed.data.pertemuan, mulai);
    const tersimpan = parsed.data.rpmId ? await simpanLkpd(user.id, parsed.data.rpmId, data) : false;
    return Response.json({ ok: true, data, tersimpan });
  } catch (err) {
    await kembalikan();
    if (err instanceof AiError) {
      const status = err.code === "RATE_LIMITED" ? 429 : err.code === "NO_API_KEY" ? 503 : 502;
      return fail(status, err.code === "NO_API_KEY" ? "Layanan AI belum dikonfigurasi." : err.message);
    }
    // Isi RPM yang rusak (mis. identitas hilang) jatuh ke sini; jangan membocorkan rincian.
    console.error("[api/lkpd] galat tak terduga:", err instanceof Error ? err.message : err);
    return fail(500, "Terjadi kesalahan. Coba lagi.");
  }
}
