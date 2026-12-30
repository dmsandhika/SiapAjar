import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import { lkpdNamaBerkas, type LkpdDokumen } from "@/lib/lkpd/schemas";
import type { Kop } from "@/lib/schemas";
import { romawiKelas, TEKS_MEREK, unduhBlob } from "@/lib/soal-dokumen-umum";

// LKPD (Word): A4, margin 2 cm atas/bawah dan 2,5 cm kiri/kanan, Times New Roman 12 pt.
// Murid menulis jawaban di baris titik-titik. Kunci jawaban (opsional) ada di halaman terakhir, terpisah untuk guru.

export type LkpdDocData = { kop: Kop; hasil: LkpdDokumen; kunci: boolean; merek?: boolean };

const FONT = "Times New Roman";
const SIZE = 24;
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1134, bottom: 1134, left: 1417, right: 1417 };
const LEBAR = PAGE.width - MARGIN.left - MARGIN.right;

const TANPA = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } as const;
const BORDER_TANPA = { top: TANPA, bottom: TANPA, left: TANPA, right: TANPA, insideHorizontal: TANPA, insideVertical: TANPA };

type Rata = (typeof AlignmentType)[keyof typeof AlignmentType];

function runs(teks: string, o: { bold?: boolean; italics?: boolean; size?: number } = {}) {
  return teks.split("\n").map(
    (baris, i) => new TextRun({ text: baris, break: i > 0 ? 1 : undefined, bold: o.bold, italics: o.italics, size: o.size ?? SIZE, font: FONT }),
  );
}

function para(
  teks: string,
  o: { bold?: boolean; italics?: boolean; size?: number; align?: Rata; before?: number; after?: number; left?: number; hanging?: number; keepNext?: boolean } = {},
) {
  return new Paragraph({
    alignment: o.align,
    keepNext: o.keepNext,
    indent: o.left !== undefined ? { left: o.left, hanging: o.hanging } : undefined,
    spacing: { before: o.before ?? 0, after: o.after ?? 0, line: 276 },
    children: runs(teks, { bold: o.bold, italics: o.italics, size: o.size }),
  });
}

const bagian = (teks: string) => para(teks, { bold: true, before: 260, after: 100, keepNext: true });
const bernomor = (no: string, teks: string, o: { after?: number; keepNext?: boolean } = {}) =>
  new Paragraph({
    keepNext: o.keepNext,
    indent: { left: 454, hanging: 454 },
    spacing: { after: o.after ?? 60, line: 276 },
    children: [new TextRun({ text: `${no}\t`, font: FONT, size: SIZE }), ...runs(teks)],
    tabStops: [{ type: "left", position: 454 }],
  });
const bernomorTugas = (no: string, teks: string, o: { after?: number; keepNext?: boolean } = {}) =>
  new Paragraph({
    keepNext: o.keepNext,
    indent: { left: 567, hanging: 567 },
    spacing: { before: 100, after: o.after ?? 40, line: 276 },
    children: [new TextRun({ text: `${no}\t`, font: FONT, size: SIZE, bold: true }), ...runs(teks)],
    tabStops: [{ type: "left", position: 567 }],
  });

/** Satu baris tulis untuk murid: garis titik-titik di bawah paragraf kosong. */
const barisJawab = (kiri = 567) =>
  new Paragraph({
    indent: { left: kiri },
    spacing: { before: 280, after: 0 },
    border: { bottom: { style: BorderStyle.DOTTED, size: 6, space: 1, color: "000000" } },
    children: [],
  });

function sel(isi: Paragraph[], lebar: number) {
  return new TableCell({ width: { size: lebar, type: WidthType.DXA }, verticalAlign: VerticalAlign.TOP, margins: { top: 40, bottom: 40, left: 60, right: 60 }, children: isi });
}

function infoTabel(rows: [string, string][]) {
  const w = [2300, 250, LEBAR - 2550];
  return new Table({
    width: { size: LEBAR, type: WidthType.DXA },
    columnWidths: w,
    borders: BORDER_TANPA,
    rows: rows.map(([l, v]) => new TableRow({ children: [sel([para(l, { size: 22 })], w[0]), sel([para(":", { size: 22 })], w[1]), sel([para(v, { size: 22 })], w[2])] })),
  });
}

function kop(d: LkpdDocData) {
  const i = d.hasil.identitas;
  return [
    para(d.kop.sekolah.toUpperCase(), { bold: true, size: 28, align: AlignmentType.CENTER }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 160 },
      border: { bottom: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 18, space: 6, color: "000000" } },
      children: runs(`LEMBAR KERJA PESERTA DIDIK (LKPD) · ${i.mapel} · KELAS ${romawiKelas(i.kelas)}`.toUpperCase(), { size: 22 }),
    }),
  ];
}

/** Isian nama murid: dikosongkan untuk ditulis tangan. */
const identitasMurid = () =>
  infoTabel([
    ["Nama", "_".repeat(40)],
    ["Kelas / No. absen", `${"_".repeat(12)} / ${"_".repeat(8)}`],
    ["Tanggal", "_".repeat(20)],
  ]);

function kunciJawaban(h: LkpdDokumen) {
  const isi = h.kegiatan.flatMap((k, ki) => [
    para(`Kegiatan ${ki + 1}: ${k.judul}`, { bold: true, before: 160, after: 40, keepNext: true }),
    ...k.tugas.map((t, ti) => bernomor(`${ki + 1}.${ti + 1}`, t.kunci)),
  ]);
  return [
    new Paragraph({ children: [new PageBreak()] }),
    para("KUNCI JAWABAN", { bold: true, align: AlignmentType.CENTER, after: 40 }),
    para("Halaman ini untuk guru. Lepaskan sebelum LKPD dibagikan kepada murid.", { italics: true, size: 20, align: AlignmentType.CENTER, after: 120 }),
    ...isi,
  ];
}

export function buildLkpdDocument(d: LkpdDocData): Document {
  const h = d.hasil;
  const i = h.identitas;
  return new Document({
    creator: "SiapAjar",
    title: `LKPD ${i.mapel} · ${h.judul}`,
    description: `Lembar Kerja Peserta Didik ${i.mapel}, ${i.topik}, pertemuan ${i.pertemuan}`,
    styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
    sections: [
      {
        properties: { page: { size: { width: PAGE.width, height: PAGE.height }, margin: MARGIN, pageNumbers: { start: 1 } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: ["Halaman ", PageNumber.CURRENT], size: 18, font: FONT })] }),
              ...(d.merek ? [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: TEKS_MEREK, size: 14, font: FONT, color: "777777" })] })] : []),
            ],
          }),
        },
        children: [
          ...kop(d),
          identitasMurid(),
          para(h.judul, { bold: true, size: 28, align: AlignmentType.CENTER, before: 200, after: 120 }),
          infoTabel([
            ["Topik", i.topik],
            ["Pertemuan", `ke-${i.pertemuan} · ${i.menit} menit`],
            ["Guru", d.kop.guru],
          ]),

          ...(h.tujuan.length > 0 ? [bagian("Tujuan pembelajaran"), ...h.tujuan.map((t) => bernomor(`${t.id}.`, t.rumusan))] : []),
          bagian("Petunjuk pengerjaan"),
          ...h.petunjuk.map((p, n) => bernomor(`${n + 1}.`, p)),
          ...(h.alatBahan.length > 0 ? [bagian("Alat dan bahan"), ...h.alatBahan.map((a) => bernomor("•", a))] : []),

          ...h.kegiatan.flatMap((k, ki) => [
            bagian(`Kegiatan ${ki + 1}: ${k.judul}`),
            ...(k.pengantar ? [para(k.pengantar, { after: 80 })] : []),
            ...k.tugas.flatMap((t, ti) => [
              bernomorTugas(`${ki + 1}.${ti + 1}`, t.teks, { keepNext: true }),
              ...Array.from({ length: t.baris }, () => barisJawab()),
            ]),
          ]),

          bagian("Refleksi"),
          ...h.refleksi.flatMap((r, n) => [bernomorTugas(`${n + 1}.`, r, { keepNext: true }), barisJawab(), barisJawab()]),

          ...(d.kunci ? kunciJawaban(h) : []),
        ],
      },
    ],
  });
}

/** Hanya di browser: buat .docx lalu picu unduhan. */
export async function downloadLkpdDocx(d: LkpdDocData): Promise<void> {
  const blob = await Packer.toBlob(buildLkpdDocument(d));
  unduhBlob(blob, lkpdNamaBerkas(d.hasil, "docx"));
}
