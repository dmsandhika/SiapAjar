import type { JenisSoal } from "@/lib/data/mapel";
import type { SoalItem, SoalOutput } from "@/lib/schemas";

// Paket soal A/B: Paket B adalah soal yang sama dengan urutan diacak (tanpa panggilan AI).
// Aturan keselamatan: bagian yang bisa merusak makna soal tidak diacak, lalu diberi catatan.

export type ModePaket = "satu" | "ab";
export type PaketDokumen = { label: "A" | "B" | null; hasil: SoalOutput };

const URUTAN: JenisSoal[] = ["pilihan_ganda", "isian", "esai"];
const HURUF = ["A", "B", "C", "D"] as const;

/** Opsi yang urutannya bermakna ("A dan B benar", "semua jawaban benar", dst). */
const OPSI_BERGANTUNG =
  /(semua|seluruh)[^.]*(benar|salah|di atas|jawaban)|tidak ada[^.]*(benar|salah|di atas|jawaban)|\b[a-d]\b\s*(dan|&)\s*\b[a-d]\b|kedua[^.]*(benar|salah)|\bjawaban\s+[a-d]\b/i;

/** Pembahasan yang menyebut huruf opsi ("opsi B", "(C)", "A salah") akan keliru bila opsinya diacak. */
const RUJUK_HURUF = /(^|[\s(])[A-D]([\s.,;):]|$)|\b(opsi|pilihan|jawaban)\s+[a-d]\b/i;

/** Soal yang menunjuk soal lain ("soal nomor 3") rusak bila urutannya diacak. */
const RUJUK_NOMOR = /\b(soal\s+)?nomor\s+\d+|\bsoal\s+(no\.?\s*)?\d+\b/i;

export const bolehAcakOpsi = (s: SoalItem) =>
  s.jenis === "pilihan_ganda" &&
  (s.opsi?.length ?? 0) === 4 &&
  !(s.opsi ?? []).some((o) => OPSI_BERGANTUNG.test(o)) &&
  !RUJUK_HURUF.test(s.pembahasan);

export const adaRujukSilang = (soal: readonly SoalItem[]) =>
  soal.some((s) => RUJUK_NOMOR.test(s.pertanyaan) || (s.opsi ?? []).some((o) => RUJUK_NOMOR.test(o)));

/** Pengacak bersifat deterministik: unduh dua kali dari soal yang sama menghasilkan Paket B yang sama. */
function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function benih(soal: readonly SoalItem[]) {
  let h = 2166136261;
  for (const s of soal) {
    for (const c of s.pertanyaan) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  }
  return h >>> 0;
}

function acak<T>(arr: readonly T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Acak sampai tidak ada soal yang tetap di tempat semula (supaya tetangga tidak melihat soal yang sama di nomor yang sama). */
function acakTanpaTetap<T>(arr: readonly T[], rnd: () => number): T[] {
  if (arr.length < 2) return [...arr];
  let hasil = acak(arr, rnd);
  for (let i = 0; i < 60 && hasil.some((x, k) => x === arr[k]); i++) hasil = acak(arr, rnd);
  return hasil;
}

function acakOpsi(s: SoalItem, rnd: () => number): SoalItem {
  const opsi = s.opsi ?? [];
  const idx = acak([0, 1, 2, 3], rnd);
  const lama = HURUF.indexOf(s.jawaban.toUpperCase() as (typeof HURUF)[number]);
  const baru = idx.indexOf(lama);
  if (lama < 0 || baru < 0) return s; // jawaban tak terbaca: biarkan apa adanya
  return { ...s, opsi: idx.map((i) => opsi[i]), jawaban: HURUF[baru] };
}

export function buatPaketB(soal: readonly SoalItem[]): { soal: SoalItem[]; catatan: string[] } {
  const rnd = mulberry32(benih(soal) ^ 0x9e3779b9);
  const catatan: string[] = [];
  const acakUrutan = !adaRujukSilang(soal);
  if (!acakUrutan) catatan.push("Urutan soal tidak diacak karena ada soal yang menunjuk nomor soal lain.");

  let tidakAcakOpsi = 0;
  const hasil: SoalItem[] = [];
  for (const jenis of URUTAN) {
    const grup = soal.filter((s) => s.jenis === jenis);
    const urut = acakUrutan ? acakTanpaTetap(grup, rnd) : grup;
    for (const s of urut) {
      if (jenis !== "pilihan_ganda") {
        hasil.push(s);
      } else if (bolehAcakOpsi(s)) {
        hasil.push(acakOpsi(s, rnd));
      } else {
        tidakAcakOpsi++;
        hasil.push(s);
      }
    }
  }
  if (tidakAcakOpsi > 0) {
    catatan.push(`Opsi ${tidakAcakOpsi} soal pilihan ganda tidak diacak karena urutannya bermakna atau pembahasannya menyebut huruf opsi.`);
  }
  return { soal: hasil.map((s, i) => ({ ...s, nomor: i + 1 })), catatan };
}

/** Paket yang masuk ke dokumen: satu paket tanpa label, atau Paket A (asli) dan Paket B (diacak). */
export function susunPaket(hasil: SoalOutput, mode: ModePaket): { paket: PaketDokumen[]; catatan: string[] } {
  if (mode === "satu") return { paket: [{ label: null, hasil }], catatan: [] };
  const b = buatPaketB(hasil.soal);
  return {
    paket: [
      { label: "A", hasil },
      { label: "B", hasil: { ...hasil, soal: b.soal } },
    ],
    catatan: b.catatan,
  };
}
