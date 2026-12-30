import { generateJson, anggaranDari } from "@/lib/ai";
import { buildLkpdPrompt } from "@/lib/prompts/lkpd";
import type { RpmDokumen } from "@/lib/rpm/schemas";
import { lkpdAiSchema, lkpdJson, rakitLkpd, type LkpdDokumen } from "./schemas";

/** Satu LKPD = satu panggilan AI, jauh lebih ringan daripada RPM. `mulai`: awal permintaan, untuk menghitung sisa waktu. */
export async function susunLkpd(rpm: RpmDokumen, ke: number, mulai: number = Date.now()): Promise<LkpdDokumen> {
  return generateJson({
    prompt: buildLkpdPrompt(rpm, ke),
    responseSchema: lkpdJson,
    size: 12,
    budgetMs: anggaranDari(mulai),
    validate: (raw) => rakitLkpd(rpm, ke, lkpdAiSchema.parse(raw)),
  });
}
