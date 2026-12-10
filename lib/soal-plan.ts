import type { JenisSoal } from "@/lib/data/mapel";
import type { SoalInput, SoalOutput } from "@/lib/schemas";

/**
 * Satu permintaan soal jadi satu atau beberapa "unit" panggilan AI.
 *
 * - Default (`paralel: false`): SATU unit berisi semua jenis soal. Paling hemat
 *   kuota — penting di tier gratis yang dibatasi per hari.
 * - `paralel: true`: satu unit per jenis soal (dibagi lagi jika > 8 soal),
 *   dipanggil bersamaan. Waktu total ≈ unit terbesar, tapi memakai 2–7 permintaan
 *   per dokumen. Pembagian per jenis agar antar-unit tidak menduplikasi soal.
 */
export type Unit = {
  /** Jumlah soal per jenis yang diminta dari AI di unit ini. */
  rincian: { jenis: JenisSoal; jumlah: number }[];
  /** Total soal di unit ini (jumlah semua rincian). */
  jumlah: number;
  /** Berapa soal di unit ini yang berlevel HOTS (C4–C6). */
  hots: number;
  /** Diisi jika satu jenis soal dibagi ke beberapa panggilan. */
  bagian?: { ke: number; dari: number };
};

const URUTAN: JenisSoal[] = ["pilihan_ganda", "isian", "esai"];
const BOBOT: Record<JenisSoal, number> = { pilihan_ganda: 3, isian: 1, esai: 1 };

/** Soal per panggilan (mode paralel) sebelum dipecah lagi. */
const MAX_PER_PANGGILAN = 8;
/** Batas pecahan per jenis, agar jumlah panggilan paralel tetap wajar. */
const MAX_BAGIAN = 3;

const bagiRata = (total: number, k: number) =>
  Array.from({ length: k }, (_, i) => Math.floor(total / k) + (i < total % k ? 1 : 0));

/** Bagi `total` ke tiap jenis menurut bobot (metode sisa terbesar). */
function bagiJumlah(total: number, jenis: JenisSoal[]): number[] {
  const sum = jenis.reduce((a, j) => a + BOBOT[j], 0);
  const raw = jenis.map((j) => (total * BOBOT[j]) / sum);
  const hasil = raw.map(Math.floor);
  let sisa = total - hasil.reduce((a, b) => a + b, 0);
  const urut = raw
    .map((r, i) => [r - hasil[i], i] as const)
    .sort((a, b) => b[0] - a[0]);
  for (const [, i] of urut) {
    if (sisa <= 0) break;
    hasil[i] += 1;
    sisa -= 1;
  }
  return hasil;
}

export function planUnits(
  input: SoalInput,
  { paralel = false }: { paralel?: boolean } = {},
): Unit[] {
  const jenis = URUTAN.filter((j) => input.jenis.includes(j));
  const perJenis = bagiJumlah(input.jumlah, jenis);
  const hotsDari = (n: number) => Math.round((n * input.hotsPersen) / 100);

  if (!paralel) {
    return [
      {
        rincian: jenis
          .map((j, i) => ({ jenis: j, jumlah: perJenis[i] }))
          .filter((r) => r.jumlah > 0),
        jumlah: input.jumlah,
        hots: hotsDari(input.jumlah),
      },
    ];
  }

  return jenis.flatMap((j, i) => {
    const n = perJenis[i];
    if (n <= 0) return [];
    const hots = hotsDari(n);
    const k = Math.min(MAX_BAGIAN, Math.max(1, Math.ceil(n / MAX_PER_PANGGILAN)));
    if (k === 1) return [{ rincian: [{ jenis: j, jumlah: n }], jumlah: n, hots }];

    const ukuran = bagiRata(n, k);
    const hotsBagian = bagiRata(hots, k);
    return ukuran.map((jumlah, p) => ({
      rincian: [{ jenis: j, jumlah }],
      jumlah,
      hots: Math.min(hotsBagian[p], jumlah),
      bagian: { ke: p + 1, dari: k },
    }));
  });
}

/** Gabungkan hasil unit: urut jenis (PG → isian → esai), lalu level C1 → C6. */
export function mergeResults(results: SoalOutput[]): SoalOutput {
  const soal = results
    .flatMap((r) => r.soal)
    .sort(
      (a, b) =>
        URUTAN.indexOf(a.jenis) - URUTAN.indexOf(b.jenis) ||
        a.level.localeCompare(b.level),
    )
    .map((s, i) => ({ ...s, nomor: i + 1 }));
  return { judul: results[0].judul, soal };
}
