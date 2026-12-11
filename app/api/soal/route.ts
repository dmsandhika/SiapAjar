import { gagal as fail, gerbangKuota } from "@/lib/akses-soal";
import { AiError, generateJson } from "@/lib/ai";
import { buildUnitPrompt } from "@/lib/prompts/soal";
import { aktifkanReferralBila } from "@/lib/referral";
import { simpanRiwayat } from "@/lib/riwayat";
import { komposisiUnit, mergeResults, planUnits } from "@/lib/soal-plan";
import {
  makeSoalOutputSchema,
  soalInputSchema,
  soalResponseSchema,
} from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  const gerbang = await gerbangKuota(request, "soal");
  if ("response" in gerbang) return gerbang.response;
  const { user } = gerbang;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Permintaan tidak valid.");
  }

  const parsed = soalInputSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, parsed.error.issues[0]?.message ?? "Isian form tidak valid.");
  }
  const input = parsed.data;

  try {
    // Default: satu panggilan. SOAL_PARALEL=1 memecah jadi beberapa panggilan
    // paralel (lebih cepat, tapi memakai lebih banyak permintaan/kuota).
    const paralel = process.env.SOAL_PARALEL === "1";
    const hasil = await Promise.all(
      planUnits(input, { paralel }).map((unit) => {
        const schema = makeSoalOutputSchema({
          ...input,
          jumlah: unit.jumlah,
          jenis: unit.rincian.map((r) => r.jenis),
          komposisi: komposisiUnit(unit),
        });
        return generateJson({
          prompt: buildUnitPrompt(input, unit),
          responseSchema: soalResponseSchema,
          validate: (raw) => schema.parse(raw),
          size: unit.jumlah,
        });
      }),
    );
    const data = mergeResults(hasil);
    // Guru yang login: simpan otomatis ke riwayat akunnya.
    const idRiwayat = user ? await simpanRiwayat(user.id, input, data) : null;
    // Soal pertama akun yang diundang membuka bonus referral untuk dia dan pengundangnya.
    if (user) await aktifkanReferralBila(user.id);
    return Response.json({ ok: true, data, tersimpan: idRiwayat !== null, id: idRiwayat });
  } catch (err) {
    if (err instanceof AiError) {
      const status =
        err.code === "NO_API_KEY" ? 503 : err.code === "RATE_LIMITED" ? 429 : 502;
      // Pesan AiError sengaja ditulis aman untuk ditampilkan ke guru.
      return fail(
        status,
        err.code === "NO_API_KEY"
          ? "Layanan AI belum dikonfigurasi."
          : err.message,
      );
    }
    return fail(500, "Terjadi kesalahan di server.");
  }
}
