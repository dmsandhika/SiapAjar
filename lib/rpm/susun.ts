import { AiError, generateJson } from "@/lib/ai";
import { buildPertemuanPrompt, buildRangkaPrompt, buildRpmUtuhPrompt, AMBANG_RANGKA, tujuanUntukPertemuan } from "@/lib/prompts/rpm";
import { dimensiResmi, rakitRpm } from "./rakit";
import {
  pertemuanJsonSchema,
  pertemuanSchema,
  rangkaJson,
  rangkaSchema,
  rpmUtuhJson,
  rpmUtuhSchema,
  type RpmDokumen,
  type RpmInput,
} from "./schemas";

/** Anggaran total harus di bawah maxDuration route (60 dtk). */
const TOTAL_MS = 56_000;
const ANGGARAN_RANGKA_MS = 24_000;

/**
 * Menyusun RPM. Dokumen kecil dibuat dalam satu panggilan; dokumen besar disusun rangkanya dulu,
 * lalu tiap pertemuan dibuat paralel (satu panggilan berisi semuanya terlalu lama).
 */
export async function susunRpm(input: RpmInput): Promise<RpmDokumen> {
  if (input.jumlahPertemuan <= AMBANG_RANGKA) {
    return generateJson({
      prompt: buildRpmUtuhPrompt(input),
      responseSchema: rpmUtuhJson,
      size: 10 + input.jumlahPertemuan * 9,
      validate: (raw) => rakitRpm(input, rpmUtuhSchema.parse(raw)),
    });
  }

  const mulai = Date.now();
  const rangka = await generateJson({
    prompt: buildRangkaPrompt(input),
    responseSchema: rangkaJson,
    size: 14,
    budgetMs: ANGGARAN_RANGKA_MS,
    validate: (raw) => {
      const r = rangkaSchema.parse(raw);
      if (!r.dimensi.some((d) => dimensiResmi(d.dimensi))) throw new Error("Dimensi profil tidak dikenal");
      return r;
    },
  });
  const ids = rangka.tujuan.map((t) => t.id);
  const sisa = Math.max(12_000, TOTAL_MS - (Date.now() - mulai));
  const pertemuan = await Promise.all(
    Array.from({ length: input.jumlahPertemuan }, (_, i) => {
      const ke = i + 1;
      const tujuan = tujuanUntukPertemuan(ids, ke, input.jumlahPertemuan);
      return generateJson({
        prompt: buildPertemuanPrompt(input, rangka, ke, tujuan),
        responseSchema: pertemuanJsonSchema,
        size: 14,
        budgetMs: sisa,
        validate: (raw) => ({ ...pertemuanSchema.parse(raw), pertemuan: ke, tujuan }),
      });
    }),
  );
  try {
    return rakitRpm(input, { ...rangka, pertemuan });
  } catch {
    throw new AiError("INVALID_OUTPUT", "Hasil AI tidak sesuai format. Coba buat ulang.");
  }
}
