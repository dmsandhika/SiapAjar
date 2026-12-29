import { gagal as fail, gerbangKuota } from "@/lib/akses-soal";
import { AiError, anggaranDari, generateJson } from "@/lib/ai";
import { buildUnitPrompt } from "@/lib/prompts/soal";
import { aktifkanReferralBila } from "@/lib/referral";
import { simpanRiwayat } from "@/lib/riwayat";
import { AMBANG_PARALEL, komposisiUnit, mergeResults, planUnits } from "@/lib/soal-plan";
import { jalankanDenganUlang } from "@/lib/ulang-bagian";
import {
  makeSoalOutputSchema,
  soalInputSchema,
  soalResponseSchema,
} from "@/lib/schemas";

export const maxDuration = 60;

/** Ulangi bagian yang gagal hanya bila sisa waktu masih sekitar segini (satu bagian dokumen besar butuh ±15-28 dtk). */
const SISA_ULANG_MS = 12_000;

export async function POST(request: Request) {
  const mulai = Date.now();
  const gerbang = await gerbangKuota(request, "soal");
  if ("response" in gerbang) return gerbang.response;
  const { user, kembalikan, maksSoal, paketNama } = gerbang;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    await kembalikan();
    return fail(400, "Permintaan tidak valid.");
  }

  const parsed = soalInputSchema.safeParse(body);
  if (!parsed.success) {
    await kembalikan();
    return fail(400, parsed.error.issues[0]?.message ?? "Isian form tidak valid.");
  }
  const input = parsed.data;
  // Batas soal per dokumen mengikuti paket. Ditegakkan di sini, bukan hanya di form.
  if (input.jumlah > maksSoal) {
    await kembalikan();
    return fail(
      403,
      `${paketNama ? `Paket ${paketNama}` : "Akun Anda"} maksimal ${maksSoal} soal per dokumen. Kurangi jumlah soal${paketNama ? " atau naik paket" : ""}.`,
    );
  }

  try {
    // Dokumen kecil: satu panggilan (hemat permintaan ke AI). Dokumen besar (lihat AMBANG_PARALEL),
    // atau SOAL_PARALEL=1: dipecah jadi beberapa panggilan paralel agar selesai dalam batas waktu.
    const paralel = process.env.SOAL_PARALEL === "1" || input.jumlah > AMBANG_PARALEL;
    const hasil = await jalankanDenganUlang(
      planUnits(input, { paralel }),
      (unit) => {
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
          // Waktu dihitung sejak permintaan masuk (gerbang kuota ikut memakan waktu), bukan sejak panggilan AI.
          budgetMs: anggaranDari(mulai),
        });
      },
      {
        // Satu bagian gagal tidak membuang bagian lain yang sudah jadi: hanya bagian itu diulang bila waktu cukup.
        bisaUlang: (e) => e instanceof AiError && (e.code === "INVALID_OUTPUT" || e.code === "UPSTREAM"),
        sisaMs: () => anggaranDari(mulai),
        minSisaMs: SISA_ULANG_MS,
      },
    );
    const data = mergeResults(hasil);
    // Guru yang login: simpan otomatis ke riwayat akunnya.
    const idRiwayat = user ? await simpanRiwayat(user.id, input, data) : null;
    // Soal pertama akun yang diundang membuka bonus referral untuk dia dan pengundangnya.
    if (user) await aktifkanReferralBila(user.id);
    return Response.json({ ok: true, data, tersimpan: idRiwayat !== null, id: idRiwayat });
  } catch (err) {
    // Tidak ada hasil untuk guru: jatahnya dikembalikan.
    await kembalikan();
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
