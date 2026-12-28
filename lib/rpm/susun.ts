import { AiError, generateJson, koneksiUtamaCepat } from "@/lib/ai";
import {
  buildAsesmenPrompt,
  buildFondasiPrompt,
  buildPelengkapPrompt,
  buildPertemuanPrompt,
  buildRpmUtuhPrompt,
  AMBANG_RANGKA,
  tujuanUntukPertemuan,
} from "@/lib/prompts/rpm";
import { dimensiResmi, rakitRpm } from "./rakit";
import {
  asesmenBagianSchema,
  asesmenJson,
  fondasiJson,
  fondasiSchema,
  pelengkapJson,
  pelengkapSchema,
  pertemuanJsonSchema,
  pertemuanSchema,
  rpmUtuhJson,
  rpmUtuhSchema,
  type RpmDokumen,
  type RpmInput,
} from "./schemas";

/** Anggaran total sejak route mulai (termasuk gerbang kuota); harus di bawah maxDuration route (60 dtk). */
const TOTAL_MS = 56_000;
const ANGGARAN_FONDASI_MS = 18_000;
/** Ukuran perkiraan tiap panggilan paralel; menentukan batas waktu per koneksi (tetap dibatasi sisa anggaran). */
const SIZE_BAGIAN = 20;

/**
 * Menyusun RPM.
 * - Model cepat (Gemini) dan ≤2 pertemuan: satu panggilan.
 * - Selain itu: fondasi kecil dulu (tujuan, dimensi, praktik), lalu SEMUA bagian lain serentak
 *   (pelengkap, asesmen, tiap pertemuan). Waktu total ≈ bagian terlama, bukan jumlah semuanya,
 *   sehingga model yang lambat pun muat dalam batas waktu.
 */
export async function susunRpm(input: RpmInput, mulaiRoute: number = Date.now()): Promise<RpmDokumen> {
  const sisaTotal = () => Math.max(5_000, TOTAL_MS - (Date.now() - mulaiRoute));
  if (input.jumlahPertemuan <= AMBANG_RANGKA && (await koneksiUtamaCepat())) {
    return generateJson({
      prompt: buildRpmUtuhPrompt(input),
      responseSchema: rpmUtuhJson,
      size: 10 + input.jumlahPertemuan * 9,
      budgetMs: sisaTotal(),
      validate: (raw) => rakitRpm(input, rpmUtuhSchema.parse(raw)),
    });
  }

  const fondasi = await generateJson({
    prompt: buildFondasiPrompt(input),
    responseSchema: fondasiJson,
    size: 10,
    budgetMs: Math.min(ANGGARAN_FONDASI_MS, sisaTotal()),
    validate: (raw) => {
      const f = fondasiSchema.parse(raw);
      if (!f.dimensi.some((d) => dimensiResmi(d.dimensi))) throw new Error("Dimensi profil tidak dikenal");
      const id = f.tujuan.map((t) => t.id);
      if (new Set(id).size !== id.length) throw new Error("ID tujuan ganda");
      return f;
    },
  });

  const ids = fondasi.tujuan.map((t) => t.id);
  const sisa = sisaTotal();
  const [pelengkap, asesmen, pertemuan] = await Promise.all([
    generateJson({
      prompt: buildPelengkapPrompt(input, fondasi),
      responseSchema: pelengkapJson,
      size: SIZE_BAGIAN,
      budgetMs: sisa,
      validate: (raw) => pelengkapSchema.parse(raw),
    }),
    generateJson({
      prompt: buildAsesmenPrompt(input, fondasi),
      responseSchema: asesmenJson,
      size: SIZE_BAGIAN,
      budgetMs: sisa,
      validate: (raw) => asesmenBagianSchema.parse(raw),
    }),
    Promise.all(
      Array.from({ length: input.jumlahPertemuan }, (_, i) => {
        const ke = i + 1;
        const tujuan = tujuanUntukPertemuan(ids, ke, input.jumlahPertemuan);
        return generateJson({
          prompt: buildPertemuanPrompt(input, fondasi, ke, tujuan),
          responseSchema: pertemuanJsonSchema,
          size: SIZE_BAGIAN,
          budgetMs: sisa,
          validate: (raw) => ({ ...pertemuanSchema.parse(raw), pertemuan: ke, tujuan }),
        });
      }),
    ),
  ]);

  try {
    return rakitRpm(input, { ...fondasi, ...pelengkap, ...asesmen, pertemuan });
  } catch {
    throw new AiError("INVALID_OUTPUT", "Hasil AI tidak sesuai format. Coba buat ulang.");
  }
}
