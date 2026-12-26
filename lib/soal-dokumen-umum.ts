import type { JenisSoal } from "@/lib/data/mapel";
import type { SoalDocData } from "@/lib/docx/soal-docx";
import { ratakanRumus } from "@/lib/rumus";
import type { SoalItem } from "@/lib/schemas";

// Bagian yang sama untuk dokumen Word dan PDF (judul bagian, penulisan kelas, kunci, nama berkas).

export const ROMAWI = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const HURUF_OPSI = ["a", "b", "c", "d"];

export const JUDUL_BAGIAN: Record<JenisSoal, string> = {
  pilihan_ganda: "Pilihlah jawaban yang paling tepat!",
  isian: "Isilah titik-titik berikut dengan jawaban yang benar!",
  esai: "Jawablah pertanyaan berikut dengan jelas dan lengkap!",
};
export const URUTAN_JENIS: JenisSoal[] = ["pilihan_ganda", "isian", "esai"];

export const romawiKelas = (kelas: string) => ROMAWI[Number(kelas)] ?? kelas;

/** Teks kolom "Kunci": untuk pilihan ganda huruf beserta isi opsinya. */
export function teksKunci(s: SoalItem): string {
  const idx = HURUF_OPSI.indexOf(s.jawaban.toLowerCase());
  return s.jenis === "pilihan_ganda" && s.opsi?.[idx] ? `${s.jawaban}. ${ratakanRumus(s.opsi[idx])}` : s.jawaban;
}

/** Nama berkas tanpa ekstensi, mis. "Ulangan-Harian-Fotosintesis-paket-AB". */
export function namaBerkas(d: Pick<SoalDocData, "hasil" | "paket">): string {
  const slug = d.hasil.judul
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${slug || "soal"}${d.paket === "ab" ? "-paket-AB" : ""}`;
}

/** Hanya di browser: picu unduhan dari Blob. */
export function unduhBlob(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Tulisan kecil di footer dokumen paket gratis. */
export const TEKS_MEREK = "Dibuat dengan SiapAjar";
