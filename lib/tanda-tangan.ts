import type { Kop } from "@/lib/schemas";

// Kolom di bagian bawah halaman soal (tanda tangan dan nilai). Dipakai form unduh serta dokumen Word dan PDF.
// Tanpa kode server-only: dibaca di browser.

/** Urutan di sini = urutan tampil di dokumen, kiri ke kanan (kepala sekolah di kiri, guru di kanan seperti biasanya). */
export const JENIS_TTD = ["nilai", "siswa", "ortu", "kepsek", "guru"] as const;
export type JenisTtd = (typeof JENIS_TTD)[number];

export const NAMA_TTD: Record<JenisTtd, string> = {
  nilai: "Kolom nilai",
  siswa: "Siswa",
  ortu: "Orang tua/wali",
  kepsek: "Kepala sekolah",
  guru: "Guru",
};

/** Sama dengan dokumen sebelum kolom ini bisa dipilih. */
export const TTD_BAWAAN: readonly JenisTtd[] = ["kepsek", "guru"];

/**
 * Bersihkan pilihan dari sumber apa pun (localStorage, permintaan): hanya jenis yang dikenal,
 * tanpa duplikat, dalam urutan tampil. Bukan daftar = bawaan; daftar kosong sah (tanpa kolom sama sekali).
 */
export function rapikanTtd(x: unknown): JenisTtd[] {
  if (!Array.isArray(x)) return [...TTD_BAWAAN];
  return JENIS_TTD.filter((j) => x.includes(j));
}

/** Bagi kolom ke baris dokumen: sampai 3 sebaris, lebih dari itu dibagi dua baris yang seimbang. */
export function barisTtd<T>(item: readonly T[]): T[][] {
  const n = item.length;
  if (n === 0) return [];
  if (n <= 3) return [[...item]];
  const atas = Math.ceil(n / 2);
  return [item.slice(0, atas), item.slice(atas)];
}

export type IsiKolomTtd =
  | { jenis: "nilai"; atas: string; peran: string }
  | { jenis: Exclude<JenisTtd, "nilai">; atas: string; peran: string; nama: string; kosong: string; nip: string };

const TITIK = "(............................................)";
const TITIK_SEMPIT = "(..........................)"; // kolom sempit (tiga sebaris)

/** Teks tiap kolom; sama untuk Word dan PDF. `atas` selalu ada (kadang spasi) agar baris peran sejajar antar kolom. */
export function isiKolomTtd(j: JenisTtd, kop: Kop, sempit = false): IsiKolomTtd {
  const titik = sempit ? TITIK_SEMPIT : TITIK;
  switch (j) {
    case "nilai":
      return { jenis: j, atas: " ", peran: "Nilai" };
    case "siswa":
      return { jenis: j, atas: " ", peran: "Siswa", nama: "", kosong: titik, nip: "" };
    case "ortu":
      return { jenis: j, atas: "Mengetahui,", peran: "Orang Tua/Wali", nama: "", kosong: titik, nip: "" };
    case "kepsek":
      return { jenis: j, atas: "Mengetahui,", peran: "Kepala Sekolah", nama: kop.kepsek, kosong: titik, nip: "" };
    case "guru":
      return { jenis: j, atas: " ", peran: "Guru Mata Pelajaran", nama: kop.guru, kosong: "", nip: kop.nip };
  }
}

// Pilihan terakhir diingat di browser ini saja (tidak perlu menyentuh database).
const KUNCI = "siapajar:ttd:v1";

export function muatTtd(): JenisTtd[] {
  try {
    const mentah = localStorage.getItem(KUNCI);
    return rapikanTtd(mentah === null ? null : JSON.parse(mentah));
  } catch {
    return [...TTD_BAWAAN];
  }
}

export function simpanTtd(pilihan: readonly JenisTtd[]) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(rapikanTtd(pilihan)));
  } catch {
    // Penyimpanan diblokir: pilihan hanya berlaku untuk dokumen ini.
  }
}
