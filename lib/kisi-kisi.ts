import type { Level, SoalItem } from "@/lib/schemas";

export type KisiKisiRow = {
  indikator: string;
  level: Level;
  nomor: number[];
};

/** Kisi-kisi dari indikator, level, dan nomor soal — tanpa panggilan AI kedua. */
export function buildKisiKisi(soal: readonly SoalItem[]): KisiKisiRow[] {
  const rows = new Map<string, KisiKisiRow>();
  for (const s of soal) {
    const key = `${s.indikator.toLowerCase()}|${s.level}`;
    const row = rows.get(key);
    if (row) row.nomor.push(s.nomor);
    else rows.set(key, { indikator: s.indikator, level: s.level, nomor: [s.nomor] });
  }
  return [...rows.values()];
}

export const isHots = (level: Level) => level >= "C4";

export const NAMA_LEVEL: Record<Level, string> = {
  C1: "Mengingat",
  C2: "Memahami",
  C3: "Menerapkan",
  C4: "Menganalisis",
  C5: "Menilai",
  C6: "Mencipta",
};
