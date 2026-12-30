import type { Content } from "pdfmake/interfaces";
import { TEKS_MEREK } from "@/lib/soal-dokumen-umum";
import { barisTtd, isiKolomTtd, TTD_BAWAAN, type JenisTtd } from "@/lib/tanda-tangan";
import type { Kop } from "@/lib/schemas";

// Bagian PDF yang dipakai bersama oleh PDF soal dan PDF RPM: ukuran halaman, font, teks dengan simbol,
// kolom tanda tangan, footer, dan pemuatan pdfmake. Hanya dijalankan di browser.

// Tata letak mengikuti dokumen Word: A4, margin 2 cm atas/bawah dan 2,5 cm kiri/kanan, font Tinos
// (setara Times New Roman) yang memuat simbol matematika dan sains.

export const MM = 72 / 25.4;
export const PAGE_W = 595.28;
export const MARGIN = [2.5 * 10 * MM, 20 * MM, 2.5 * 10 * MM, 20 * MM] as [number, number, number, number];
export const LEBAR = PAGE_W - MARGIN[0] - MARGIN[2]; // area isi
export const HITAM = "#000000";
export const ABU = "#E6E8EC";
export const FONT = "Tinos";
export const INDENT = 21.25; // 425 twip

export const FILE_FONT = {
  normal: "Tinos-Regular.ttf",
  bold: "Tinos-Bold.ttf",
  italics: "Tinos-Italic.ttf",
  bolditalics: "Tinos-Bold.ttf",
} as const;

export const FONT_SIMBOL = "NotoSansMath";
export const FILE_SIMBOL = "NotoSansMath-Regular.ttf";
// Simbol yang tidak ada di Tinos (himpunan, geometri, panah kimia, dst). Dicetak dengan Noto Sans Math.
export const ADA_SIMBOL = /[∛∜∓∗∼∇⊃∀∃⇌⇒⇐⇔⇄∈∉⊂⊆∪∅∴∵∥⊥∠△∝∘✓★]/;
export const SEMUA_SIMBOL = /[∛∜∓∗∼∇⊃∀∃⇌⇒⇐⇔⇄∈∉⊂⊆∪∅∴∵∥⊥∠△∝∘✓★]+/g;

/** Teks biasa, atau teks dengan font cadangan hanya untuk simbol yang tidak dimiliki font utama. */
export function teks(isi: string, ekstra: object = {}): Content {
  if (!ADA_SIMBOL.test(isi)) return { text: isi, ...ekstra } as Content;
  const bagian: { text: string; font?: string }[] = [];
  let akhir = 0;
  for (const m of isi.matchAll(SEMUA_SIMBOL)) {
    if (m.index > akhir) bagian.push({ text: isi.slice(akhir, m.index) });
    bagian.push({ text: m[0], font: FONT_SIMBOL });
    akhir = m.index + m[0].length;
  }
  if (akhir < isi.length) bagian.push({ text: isi.slice(akhir) });
  return { text: bagian, ...ekstra } as Content;
}

export function tandaTangan(d: { kop: Kop; ttd?: readonly JenisTtd[] }): Content {
  const nama = (n: string, cadangan: string): Content => ({
    text: n || cadangan,
    bold: !!n,
    decoration: n ? "underline" : undefined,
    alignment: "center",
    margin: [0, 45, 0, 0],
  });
  const kolom = (j: JenisTtd, sempit: boolean): Content => {
    const k = isiKolomTtd(j, d.kop, sempit);
    const kepala: Content[] = [
      { text: k.atas, alignment: "center" },
      { text: k.peran, alignment: "center" },
    ];
    if (k.jenis === "nilai") {
      // Kotak kosong di tengah kolom.
      return {
        stack: [
          ...kepala,
          {
            margin: [0, 6, 0, 0],
            columns: [
              { width: "*", text: "" },
              { width: 94, table: { widths: [94], heights: [56], body: [[{ text: " " }]] } },
              { width: "*", text: "" },
            ],
          },
        ],
      };
    }
    return {
      stack: [
        ...kepala,
        nama(k.nama, k.kosong),
        ...(k.nip ? [{ text: `NIP. ${k.nip}`, alignment: "center" } as Content] : []),
      ],
    };
  };
  const baris = barisTtd(d.ttd ?? TTD_BAWAAN).map(
    (b, i): Content => ({
      layout: "noBorders",
      margin: [0, i === 0 ? 0 : 14, 0, 0],
      table: { widths: b.map(() => "*"), body: [b.map((j) => kolom(j, b.length >= 3))] },
    }),
  );
  return { unbreakable: true, margin: [0, 18, 0, 0], stack: baris };
}

export const teksFooter = (teks: string, merek = false): Content =>
  merek
    ? {
        stack: [
          { text: teks, alignment: "center", fontSize: 9 },
          { text: TEKS_MEREK, alignment: "center", fontSize: 7, color: "#777777" },
        ],
        margin: [0, 14, 0, 0],
      }
    : { text: teks, alignment: "center", fontSize: 9, margin: [0, 18, 0, 0] };

// --- pemuatan pdfmake dan font (hanya saat guru menekan "Unduh PDF") ---------------------------

function keBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export type PdfMake = {
  addVirtualFileSystem: typeof import("pdfmake/build/pdfmake").addVirtualFileSystem;
  addFonts: typeof import("pdfmake/build/pdfmake").addFonts;
  createPdf: typeof import("pdfmake/build/pdfmake").createPdf;
};
let siapPromise: Promise<PdfMake> | null = null;
let simbolTerpasang = false;

async function muatFont(file: string) {
  const res = await fetch(`/fonts/${file}`);
  if (!res.ok) throw new Error(`font ${file} gagal dimuat`);
  return [file, keBase64(await res.arrayBuffer())] as const;
}

export function siapkanPdfmake() {
  siapPromise ??= (async () => {
    const [modul, ...berkas] = await Promise.all([
      import("pdfmake/build/pdfmake"),
      ...[...new Set(Object.values(FILE_FONT))].map(muatFont),
    ]);
    // Pustaka ini UMD: instansnya ada di `default` (atau di modul itu sendiri, tergantung bundler).
    const pdfMake = ((modul as unknown as { default?: PdfMake }).default ?? modul) as PdfMake;
    pdfMake.addVirtualFileSystem(Object.fromEntries(berkas));
    pdfMake.addFonts({ [FONT]: FILE_FONT });
    return pdfMake;
  })().catch((e) => {
    siapPromise = null; // coba lagi pada unduhan berikutnya
    throw e;
  });
  return siapPromise;
}

/** Font cadangan untuk simbol (±1 MB) hanya diunduh bila dokumen benar-benar memakainya. */
export async function siapkanFontSimbol(pdfMake: PdfMake) {
  if (simbolTerpasang) return;
  const [berkas] = await Promise.all([muatFont(FILE_SIMBOL)]);
  pdfMake.addVirtualFileSystem(Object.fromEntries([berkas]));
  pdfMake.addFonts({
    [FONT_SIMBOL]: { normal: FILE_SIMBOL, bold: FILE_SIMBOL, italics: FILE_SIMBOL, bolditalics: FILE_SIMBOL },
  });
  simbolTerpasang = true;
}
