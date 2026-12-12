import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Tab,
  Table,
  TableCell,
  TableRow,
  TabStopType,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import { buildKisiKisi, NAMA_LEVEL } from "@/lib/kisi-kisi";
import type { JenisSoal } from "@/lib/data/mapel";
import { susunPaket, type ModePaket } from "@/lib/paket-ab";
import type { Kop, SoalInput, SoalItem, SoalOutput } from "@/lib/schemas";

export type SoalDocData = {
  kop: Kop;
  input: Pick<SoalInput, "jenjang" | "kelas" | "mapel" | "topik" | "waktu">;
  hasil: SoalOutput;
  /** "ab": dokumen berisi Paket A (asli) dan Paket B (soal diacak). Bawaan: satu paket. */
  paket?: ModePaket;
};

/** Satu paket di dalam dokumen; `label` null bila hanya ada satu paket. */
type DocPaket = Omit<SoalDocData, "paket"> & { label: "A" | "B" | null };

const FONT = "Times New Roman";
const SIZE = 24; // 12 pt (satuan setengah poin)
const SIZE_SMALL = 22;
// A4, margin 2 cm atas/bawah dan 2,5 cm kiri/kanan (1 cm = 567 twip).
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1134, bottom: 1134, left: 1417, right: 1417 };
const CONTENT_WIDTH = PAGE.width - MARGIN.left - MARGIN.right; // 9072

const ROMAWI = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const HURUF_OPSI = ["a", "b", "c", "d"];

const JUDUL_BAGIAN: Record<JenisSoal, string> = {
  pilihan_ganda: "Pilihlah jawaban yang paling tepat!",
  isian: "Isilah titik-titik berikut dengan jawaban yang benar!",
  esai: "Jawablah pertanyaan berikut dengan jelas dan lengkap!",
};
const URUTAN_JENIS: JenisSoal[] = ["pilihan_ganda", "isian", "esai"];

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } as const;
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
};
const LINE = { style: BorderStyle.SINGLE, size: 4, color: "000000" } as const;
const GRID_BORDERS = {
  top: LINE,
  bottom: LINE,
  left: LINE,
  right: LINE,
  insideHorizontal: LINE,
  insideVertical: LINE,
};

/** Teks dengan baris baru ("\n") jadi baris baru di Word. */
function runs(text: string, o: { bold?: boolean; size?: number; italics?: boolean } = {}) {
  return text.split("\n").map(
    (line, i) =>
      new TextRun({
        text: line,
        break: i > 0 ? 1 : undefined,
        bold: o.bold,
        italics: o.italics,
        size: o.size ?? SIZE,
        font: FONT,
      }),
  );
}

function para(
  text: string,
  o: {
    bold?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    before?: number;
    after?: number;
    keepNext?: boolean;
  } = {},
) {
  return new Paragraph({
    alignment: o.align,
    keepNext: o.keepNext,
    spacing: { before: o.before ?? 0, after: o.after ?? 0, line: 276 },
    children: runs(text, { bold: o.bold, size: o.size }),
  });
}

const cell = (
  children: Paragraph[],
  width: number,
  o: { shade?: string } = {},
) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: o.shade ? { type: ShadingType.CLEAR, fill: o.shade, color: "auto" } : undefined,
    children,
  });

function kopSekolah(d: DocPaket) {
  const { kop, input, hasil } = d;
  return [
    para(kop.sekolah.toUpperCase(), { bold: true, size: 28, align: AlignmentType.CENTER }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 120 },
      // Garis kop: tebal di atas, tipis di bawah (gaya surat resmi).
      border: { bottom: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 18, space: 6, color: "000000" } },
      children: runs(
        `${hasil.judul} · ${input.mapel} · Kelas ${ROMAWI[Number(input.kelas)] ?? input.kelas}`.toUpperCase(),
        { size: SIZE_SMALL },
      ),
    }),
  ];
}

function identitas(d: DocPaket) {
  const { input } = d;
  const kelas = `${ROMAWI[Number(input.kelas)] ?? input.kelas} (${input.jenjang})`;
  const TITIK = ".".repeat(28);
  const kiri: [string, string][] = [
    ["Mata Pelajaran", input.mapel],
    ["Materi", input.topik],
    ["Kelas", kelas],
    ["Waktu", `${input.waktu} menit`],
  ];
  const kanan: [string, string][] = [
    ["Nama", TITIK],
    ["No. Absen", "........"],
    ["Hari/Tanggal", TITIK],
    d.label ? ["Paket", d.label] : ["", ""],
  ];
  // Tiga kolom per sisi (label, titik dua, isi) agar sejajar di semua aplikasi.
  const w = [1700, 250, 2650, 1500, 250, CONTENT_WIDTH - 1700 - 250 - 2650 - 1500 - 250];
  const t = (text: string) => [para(text, { size: SIZE_SMALL })];
  const rows = kiri.map(([l1, v1], i) => {
    const [l2, v2] = kanan[i];
    return new TableRow({
      children: [
        cell(t(l1), w[0]),
        cell(t(":"), w[1]),
        cell(t(v1), w[2]),
        cell(t(l2), w[3]),
        cell(t(l2 ? ":" : ""), w[4]),
        cell(t(v2), w[5]),
      ],
    });
  });
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: w,
    borders: NO_BORDERS,
    rows,
  });
}

function bagianSoal(soal: SoalItem[]) {
  const out: (Paragraph | Table)[] = [];
  const ada = URUTAN_JENIS.filter((j) => soal.some((s) => s.jenis === j));

  ada.forEach((jenis, idx) => {
    out.push(
      para(`${String.fromCharCode(65 + idx)}. ${JUDUL_BAGIAN[jenis]}`, {
        bold: true,
        before: 240,
        after: 120,
        keepNext: true,
      }),
    );
    for (const s of soal.filter((x) => x.jenis === jenis)) {
      const opsi = s.jenis === "pilihan_ganda" ? (s.opsi ?? []) : [];
      out.push(
        new Paragraph({
          keepNext: opsi.length > 0,
          keepLines: true,
          spacing: { before: 80, after: 40, line: 276 },
          indent: { left: 425, hanging: 425 },
          tabStops: [{ type: TabStopType.LEFT, position: 425 }],
          children: [new TextRun({ children: [`${s.nomor}.`, new Tab()], size: SIZE, font: FONT }), ...runs(s.pertanyaan)],
        }),
      );
      opsi.forEach((teks, i) =>
        out.push(
          new Paragraph({
            keepNext: i < opsi.length - 1,
            keepLines: true,
            spacing: { after: 20, line: 276 },
            indent: { left: 850, hanging: 425 },
            tabStops: [{ type: TabStopType.LEFT, position: 850 }],
            children: [new TextRun({ children: [`${HURUF_OPSI[i]}.`, new Tab()], size: SIZE, font: FONT }), ...runs(teks)],
          }),
        ),
      );
      if (s.jenis === "esai") out.push(para("", { after: 360 })); // ruang menjawab
    }
  });
  return out;
}

function tandaTangan(d: DocPaket) {
  const { kop } = d;
  const nama = (n: string, fallback: string) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 900 },
      children: [new TextRun({ text: n || fallback, bold: !!n, underline: n ? {} : undefined, size: SIZE, font: FONT })],
    });
  const w = CONTENT_WIDTH / 2;
  const kiri = [
    para("Mengetahui,", { align: AlignmentType.CENTER }),
    para("Kepala Sekolah", { align: AlignmentType.CENTER }),
    nama(kop.kepsek, "(............................................)"),
  ];
  const kanan = [
    para(" ", { align: AlignmentType.CENTER }),
    para("Guru Mata Pelajaran", { align: AlignmentType.CENTER }),
    nama(kop.guru, ""),
    ...(kop.nip ? [para(`NIP. ${kop.nip}`, { align: AlignmentType.CENTER })] : []),
  ];
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: [w, w],
    borders: NO_BORDERS,
    rows: [new TableRow({ cantSplit: true, children: [cell(kiri, w), cell(kanan, w)] })],
  });
}

function judulHalaman(teks: string, d: DocPaket) {
  return [
    para(d.label ? `${teks} — PAKET ${d.label}` : teks, { bold: true, size: 28, align: AlignmentType.CENTER, after: 40 }),
    para(`${d.kop.sekolah} · ${d.input.mapel} · ${d.hasil.judul}`, {
      size: SIZE_SMALL,
      align: AlignmentType.CENTER,
      after: 200,
    }),
  ];
}

function tabelKunci(d: DocPaket) {
  const lebar = [700, 1000, 2000, CONTENT_WIDTH - 3700];
  const head = new TableRow({
    tableHeader: true,
    children: ["No", "Level", "Kunci", "Pembahasan"].map((t, i) =>
      cell([para(t, { bold: true, size: SIZE_SMALL })], lebar[i], { shade: "E6E8EC" }),
    ),
  });
  const rows = d.hasil.soal.map((s) => {
    const idx = HURUF_OPSI.indexOf(s.jawaban.toLowerCase());
    const kunci =
      s.jenis === "pilihan_ganda" && s.opsi?.[idx] ? `${s.jawaban}. ${s.opsi[idx]}` : s.jawaban;
    return new TableRow({
      cantSplit: true,
      children: [
        cell([para(String(s.nomor), { size: SIZE_SMALL })], lebar[0]),
        cell([para(s.level, { size: SIZE_SMALL })], lebar[1]),
        cell([para(kunci, { size: SIZE_SMALL })], lebar[2]),
        cell([para(s.pembahasan, { size: SIZE_SMALL })], lebar[3]),
      ],
    });
  });
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: lebar,
    borders: GRID_BORDERS,
    rows: [head, ...rows],
  });
}

function tabelKisiKisi(d: DocPaket) {
  const lebar = [600, CONTENT_WIDTH - 600 - 2100 - 1800, 2100, 1800];
  const head = new TableRow({
    tableHeader: true,
    children: ["No", "Indikator soal", "Level kognitif", "Nomor soal"].map((t, i) =>
      cell([para(t, { bold: true, size: SIZE_SMALL })], lebar[i], { shade: "E6E8EC" }),
    ),
  });
  const rows = buildKisiKisi(d.hasil.soal).map(
    (r, i) =>
      new TableRow({
        cantSplit: true,
        children: [
          cell([para(String(i + 1), { size: SIZE_SMALL })], lebar[0]),
          cell([para(r.indikator, { size: SIZE_SMALL })], lebar[1]),
          cell([para(`${r.level} ${NAMA_LEVEL[r.level]}`, { size: SIZE_SMALL })], lebar[2]),
          cell([para(r.nomor.join(", "), { size: SIZE_SMALL })], lebar[3]),
        ],
      }),
  );
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: lebar,
    borders: GRID_BORDERS,
    rows: [head, ...rows],
  });
}

function bagianPaket(d: DocPaket) {
  const ruang = (after = 0) => new Paragraph({ spacing: { after }, children: [] });
  return {
    properties: {
      page: { size: { width: PAGE.width, height: PAGE.height }, margin: MARGIN, pageNumbers: { start: 1 } },
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                children: [d.label ? `Paket ${d.label} · Halaman ` : "Halaman ", PageNumber.CURRENT],
                size: 18,
                font: FONT,
              }),
            ],
          }),
        ],
      }),
    },
    children: [
      ...kopSekolah(d),
      identitas(d),
      ruang(120),
      ...bagianSoal(d.hasil.soal),
      ruang(240),
      tandaTangan(d),
      new Paragraph({ children: [new PageBreak()] }),
      ...judulHalaman("KUNCI JAWABAN DAN PEMBAHASAN", d),
      tabelKunci(d),
      new Paragraph({ children: [new PageBreak()] }),
      ...judulHalaman("KISI-KISI SOAL", d),
      tabelKisiKisi(d),
    ],
  };
}

export function buildSoalDocument(d: SoalDocData): Document {
  const { paket } = susunPaket(d.hasil, d.paket ?? "satu");
  return new Document({
    creator: "SiapAjar",
    title: d.hasil.judul,
    description: `${d.input.mapel} · ${d.input.topik}`,
    styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
    sections: paket.map((p) => bagianPaket({ kop: d.kop, input: d.input, hasil: p.hasil, label: p.label })),
  });
}

export function soalDocxFilename(d: SoalDocData): string {
  const slug = d.hasil.judul
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `${slug || "soal"}${d.paket === "ab" ? "-paket-AB" : ""}.docx`;
}

/** Hanya di browser: buat .docx lalu picu unduhan. */
export async function downloadSoalDocx(d: SoalDocData): Promise<void> {
  const blob = await Packer.toBlob(buildSoalDocument(d));
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = soalDocxFilename(d);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
