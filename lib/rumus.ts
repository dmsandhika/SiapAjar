/**
 * Blok rumus di teks soal. Rumus sederhana tetap berupa teks Unicode biasa (lihat lib/notasi.ts).
 * Rumus yang tidak terbaca bila ditulis datar (pecahan bertingkat, integral, limit, sigma, matriks,
 * fungsi bersyarat) ditulis AI sebagai LaTeX di antara $$ ... $$, dan baru diubah menjadi rumus
 * sungguhan saat ditampilkan: KaTeX di layar, persamaan asli di Word, gambar vektor di PDF.
 */
import { notasiKeUnicode } from "@/lib/notasi";

export type Bagian = { jenis: "teks"; isi: string } | { jenis: "rumus"; latex: string };

const POLA_BLOK = /\$\$([\s\S]+?)\$\$/g;

export const adaRumus = (teks: string) => /\$\$[\s\S]+?\$\$/.test(teks);

/**
 * JSON memperlakukan \f \t \b \r sebagai karakter kontrol, jadi \frac, \times, \beta, \right yang
 * kurang di-escape model bisa tiba sebagai karakter aneh. Di dalam rumus tidak ada karakter kontrol
 * yang sah, jadi di sini dikembalikan menjadi garis miring + hurufnya.
 */
function pulihkanGarisMiring(latex: string): string {
  return latex
    .replace(/\f/g, "\\f")
    .replace(/\t/g, "\\t")
    .replace(/\x08/g, "\\b")
    .replace(/\r/g, "\\r")
    .replace(/\n(?=(?:eq|abla|otin|u)\b|eq\b)/g, "\\n");
}

/** Pecah teks menjadi bagian teks dan blok rumus. Spasi/baris kosong di tepi blok dibuang. */
export function pecahRumus(teks: string): Bagian[] {
  const hasil: Bagian[] = [];
  let akhir = 0;
  const tambahTeks = (isi: string, sesudahBlok: boolean, sebelumBlok: boolean) => {
    // Hanya tepi yang bersebelahan dengan blok rumus yang dirapikan.
    let t = isi;
    if (sesudahBlok) t = t.replace(/^\s+/, "");
    if (sebelumBlok) t = t.replace(/\s+$/, "");
    if (t.trim() !== "") hasil.push({ jenis: "teks", isi: t });
  };
  for (const m of teks.matchAll(POLA_BLOK)) {
    const index = m.index ?? 0;
    if (index > akhir) tambahTeks(teks.slice(akhir, index), akhir > 0, true);
    hasil.push({ jenis: "rumus", latex: pulihkanGarisMiring(m[1]).trim() });
    akhir = index + m[0].length;
  }
  if (akhir < teks.length) tambahTeks(teks.slice(akhir), akhir > 0, false);
  return hasil;
}

/** Seluruh teks ini hanyalah satu blok rumus (mis. opsi pilihan ganda berupa pecahan)? Mengembalikan LaTeX-nya. */
export function hanyaRumus(teks: string): string | null {
  const b = pecahRumus(teks);
  return b.length === 1 && b[0].jenis === "rumus" ? b[0].latex : null;
}

/** Teks tanpa blok rumus: tiap blok diubah menjadi Unicode datar. Dipakai bila rumus sungguhan gagal dibuat. */
export const ratakanRumus = (teks: string) => (adaRumus(teks) ? notasiKeUnicode(teks) : teks);

/**
 * Teks dari AI yang boleh memuat blok rumus: blok $$…$$ dipertahankan, sisanya (termasuk $…$ dan
 * LaTeX di luar blok) diratakan ke Unicode.
 */
export function bersihkanTeksAi(teks: string): string {
  if (!teks.includes("$$")) return notasiKeUnicode(teks);
  return pecahRumus(teks)
    .map((b) => (b.jenis === "rumus" ? `\n$$${b.latex}$$\n` : notasiKeUnicode(b.isi).replace(/\$\$/g, "")))
    .join("")
    .replace(/^\n+|\n+$/g, "")
    .replace(/\n{3,}/g, "\n\n");
}

/** Semua rumus LaTeX unik di pertanyaan, opsi, dan pembahasan (disiapkan sekali sebelum dokumen dibuat). */
export function kumpulkanRumus(soal: { pertanyaan: string; opsi?: string[]; pembahasan: string }[]): string[] {
  const set = new Set<string>();
  const ambil = (t: string) => {
    for (const b of pecahRumus(t)) if (b.jenis === "rumus") set.add(b.latex);
  };
  for (const s of soal) {
    ambil(s.pertanyaan);
    s.opsi?.forEach(ambil);
    ambil(s.pembahasan);
  }
  return [...set];
}
