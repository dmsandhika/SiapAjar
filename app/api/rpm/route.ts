import { gagal as fail, gerbangKuota } from "@/lib/akses-soal";
import { AiError } from "@/lib/ai";
import { simpanRiwayatRpm } from "@/lib/riwayat";
import { rpmInputSchema } from "@/lib/rpm/schemas";
import { susunRpm } from "@/lib/rpm/susun";

export const maxDuration = 60;

/** Membuat RPM. Jatah RPM dipotong di gerbang dan dikembalikan bila tidak ada hasil untuk guru. */
export async function POST(request: Request) {
  const mulai = Date.now();
  const gerbang = await gerbangKuota(request, "rpm");
  if ("response" in gerbang) return gerbang.response;
  const { kembalikan, user } = gerbang;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    await kembalikan();
    return fail(400, "Permintaan tidak valid.");
  }
  const parsed = rpmInputSchema.safeParse(body);
  if (!parsed.success) {
    await kembalikan();
    return fail(400, parsed.error.issues[0]?.message ?? "Isian form tidak valid.");
  }

  try {
    const data = await susunRpm(parsed.data, mulai);
    // Guru yang login: simpan otomatis ke riwayat akunnya.
    const id = user ? await simpanRiwayatRpm(user.id, parsed.data, data) : null;
    return Response.json({ ok: true, data, tersimpan: id !== null, id });
  } catch (err) {
    await kembalikan();
    if (err instanceof AiError) {
      const status = err.code === "RATE_LIMITED" ? 429 : err.code === "NO_API_KEY" ? 503 : 502;
      return fail(status, err.code === "NO_API_KEY" ? "Layanan AI belum dikonfigurasi." : err.message);
    }
    console.error("[api/rpm] galat tak terduga:", err instanceof Error ? err.message : err);
    return fail(500, "Terjadi kesalahan. Coba lagi.");
  }
}
