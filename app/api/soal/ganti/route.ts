import { gagal, gerbangKuota } from "@/lib/akses-soal";
import { AiError, anggaranDari, generateJson } from "@/lib/ai";
import { isHots } from "@/lib/kisi-kisi";
import { buildGantiPrompt } from "@/lib/prompts/soal";
import { gantiInputSchema, makeSoalOutputSchema, soalResponseSchema } from "@/lib/schemas";

export const maxDuration = 60;

/** Buat ulang SATU soal (jenis dan kelompok levelnya tetap). Memakai kuota "ganti", bukan kuota dokumen. */
export async function POST(request: Request) {
  const mulai = Date.now();
  const gerbang = await gerbangKuota(request, "ganti");
  if ("response" in gerbang) return gerbang.response;
  const { kembalikan } = gerbang;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    await kembalikan();
    return gagal(400, "Permintaan tidak valid.");
  }
  const parsed = gantiInputSchema.safeParse(body);
  if (!parsed.success) {
    await kembalikan();
    return gagal(400, parsed.error.issues[0]?.message ?? "Permintaan tidak valid.");
  }
  const { input, jenis, level, hindari, arahan } = parsed.data;

  try {
    const schema = makeSoalOutputSchema({
      ...input,
      jumlah: 1,
      jenis: [jenis],
      komposisi: {
        pilihan_ganda: jenis === "pilihan_ganda" ? 1 : 0,
        isian: jenis === "isian" ? 1 : 0,
        esai: jenis === "esai" ? 1 : 0,
      },
    });
    const hasil = await generateJson({
      prompt: buildGantiPrompt(input, { jenis, level, hindari, arahan }),
      responseSchema: soalResponseSchema,
      validate: (raw) => {
        const out = schema.parse(raw);
        // Kelompok level harus sama (HOTS tetap HOTS) agar komposisi dokumen tidak bergeser.
        if (isHots(out.soal[0].level) !== isHots(level)) throw new Error("level tidak sesuai");
        return out;
      },
      size: 1,
      budgetMs: anggaranDari(mulai),
    });
    return Response.json({ ok: true, soal: hasil.soal[0] });
  } catch (err) {
    await kembalikan();
    if (err instanceof AiError) {
      const status = err.code === "NO_API_KEY" ? 503 : err.code === "RATE_LIMITED" ? 429 : 502;
      return gagal(status, err.code === "NO_API_KEY" ? "Layanan AI belum dikonfigurasi." : err.message);
    }
    return gagal(500, "Terjadi kesalahan di server.");
  }
}
