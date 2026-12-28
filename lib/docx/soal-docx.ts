import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeightRule,
  ImportedXmlComponent,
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
import { susunPaket, type ModePaket } from "@/lib/paket-ab";
import {
  JUDUL_BAGIAN,
  HURUF_OPSI,
  TEKS_MEREK,
  namaBerkas,
  romawiKelas,
  teksKunci,
  unduhBlob,
  URUTAN_JENIS,
} from "@/lib/soal-dokumen-umum";
import { petaOmml } from "@/lib/rumus/omml";
import { barisTtd, isiKolomTtd, TTD_BAWAAN, type JenisTtd } from "@/lib/tanda-tangan";
import { adaRumus, kumpulkanRumus, pecahRumus, ratakanRumus } from "@/lib/rumus";
import type { Kop, SoalInput, SoalItem, SoalOutput } from "@/lib/schemas";

export type SoalDocData = {
  kop: Kop;
  input: Pick<SoalInput, "jenjang" | "kelas" | "mapel" | "topik" | "waktu">;
  hasil: SoalOutput;
  /** "ab": dokumen berisi Paket A (asli) dan Paket B (soal diacak). Bawaan: satu paket. */
  paket?: ModePaket;
  /** Tulisan kecil "Dibuat dengan SiapAjar" di footer (paket gratis). */
  merek?: boolean;
  /** Kolom tanda tangan dan nilai di bawah soal. Bawaan: kepala sekolah dan guru. */
  ttd?: readonly JenisTtd[];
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

/** Rumus LaTeX → persamaan Word (OMML). Diisi sebelum dokumen dibuat (lihat downloadSoalDocx). */
let OMML = new Map<string, string>();

const NS_M = "http://schemas.openxmlformats.org/officeDocument/2006/math";
/** Persamaan sebaris (di samping nomor/huruf opsi). */
const persamaanSebaris = (latex: string) => ImportedXmlComponent.fromXmlString(OMML.get(latex) ?? "");
/** Persamaan satu baris sendiri, di tengah. */
const persamaanBlok = (latex: string) =>
  ImportedXmlComponent.fromXmlString(
    `<m:oMathPara xmlns:m="${NS_M}">${(OMML.get(latex) ?? "").replace(/ xmlns:\w+="[^"]*"/g, "")}</m:oMathPara>`,
  );

/** Teks soal yang mungkin memuat blok rumus: semua rumusnya harus sudah punya OMML, kalau tidak seluruh teks diratakan. */
const rumusSiap = (teks: string) => adaRumus(teks) && pecahRumus(teks).every((b) => b.jenis === "teks" || OMML.has(b.latex));

/**
 * Teks soal menjadi satu atau lebih paragraf. Teks tanpa rumus: satu paragraf seperti biasa. Dengan rumus:
 * teks dan rumus bergantian, rumus di tengah barisnya sendiri (atau sebaris bila langsung setelah nomor/huruf).
 */
function paragrafSoal(
  teks: string,
  o: {
    label?: string;
    left: number;
    hanging?: number;
    keepNext?: boolean;
    spacing: { before?: number; after?: number; line: number };
    size?: number;
  },
): Paragraph[] {
  const labelRun = o.label ? [new TextRun({ children: [o.label, new Tab()], size: SIZE, font: FONT })] : [];
  const tabStops = o.label && o.hanging ? [{ type: TabStopType.LEFT, position: o.left }] : undefined;
  const bagian = rumusSiap(teks) ? pecahRumus(teks) : [{ jenis: "teks" as const, isi: ratakanRumus(teks) }];
  return bagian.map((b, i) => {
    const awal = i === 0;
    const terakhir = i === bagian.length - 1;
    const keepNext = o.keepNext || !terakhir;
    if (b.jenis === "teks") {
      return new Paragraph({
        keepNext,
        keepLines: true,
        spacing: o.spacing,
        indent: awal && o.hanging ? { left: o.left, hanging: o.hanging } : { left: o.left },
        tabStops: awal ? tabStops : undefined,
        children: [...(awal ? labelRun : []), ...runs(b.isi, { size: o.size })],
      });
    }
    if (awal && o.label) {
      // Rumus langsung setelah nomor/huruf: sebaris.
      return new Paragraph({
        keepNext,
        keepLines: true,
        spacing: o.spacing,
        indent: o.hanging ? { left: o.left, hanging: o.hanging } : { left: o.left },
        tabStops,
        children: [...labelRun, persamaanSebaris(b.latex) as unknown as TextRun],
      });
    }
    return new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext,
      keepLines: true,
      spacing: { before: 60, after: 60, line: o.spacing.line },
      indent: { left: o.left },
      children: [persamaanBlok(b.latex) as unknown as TextRun],
    });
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
        `${hasil.judul} · ${input.mapel} · Kelas ${romawiKelas(input.kelas)}`.toUpperCase(),
        { size: SIZE_SMALL },
      ),
    }),
  ];
}

function identitas(d: DocPaket) {
  const { input } = d;
  const kelas = `${romawiKelas(input.kelas)} (${input.jenjang})`;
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
        ...paragrafSoal(s.pertanyaan, {
          label: `${s.nomor}.`,
          left: 425,
          hanging: 425,
          keepNext: opsi.length > 0,
          spacing: { before: 80, after: 40, line: 276 },
        }),
      );
      opsi.forEach((teks, i) =>
        out.push(
          ...paragrafSoal(teks, {
            label: `${HURUF_OPSI[i]}.`,
            left: 850,
            hanging: 425,
            keepNext: i < opsi.length - 1,
            spacing: { after: 20, line: 276 },
          }),
        ),
      );
      if (s.jenis === "esai") out.push(para("", { after: 360 })); // ruang menjawab
    }
  });
  return out;
}

/** Kotak kosong untuk nilai, di tengah kolomnya. */
function kotakNilai() {
  const kotak = { style: BorderStyle.SINGLE, size: 8, color: "000000" } as const;
  const w = 1900; // sekitar 3,3 cm
  return new Table({
    alignment: AlignmentType.CENTER,
    width: { size: w, type: WidthType.DXA },
    columnWidths: [w],
    rows: [
      new TableRow({
        cantSplit: true,
        height: { value: 1100, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: w, type: WidthType.DXA },
            borders: { top: kotak, bottom: kotak, left: kotak, right: kotak },
            children: [para(" ")],
          }),
        ],
      }),
    ],
  });
}

/** Blok kolom tanda tangan/nilai; dipakai juga oleh dokumen RPM. */
export function tandaTangan(d: Pick<SoalDocData, "kop" | "ttd">): (Table | Paragraph)[] {
  const nama = (n: string, cadangan: string) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 900 },
      children: [new TextRun({ text: n || cadangan, bold: !!n, underline: n ? {} : undefined, size: SIZE, font: FONT })],
    });
  const tengah = { align: AlignmentType.CENTER } as const;
  const kolom = (j: JenisTtd, w: number, sempit: boolean) => {
    const k = isiKolomTtd(j, d.kop, sempit);
    if (k.jenis === "nilai") {
      return new TableCell({
        width: { size: w, type: WidthType.DXA },
        verticalAlign: VerticalAlign.TOP,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [para(k.atas, tengah), para(k.peran, tengah), kotakNilai(), para(" ")],
      });
    }
    return cell(
      [
        para(k.atas, tengah),
        para(k.peran, tengah),
        nama(k.nama, k.kosong),
        ...(k.nip ? [para(`NIP. ${k.nip}`, tengah)] : []),
      ],
      w,
    );
  };
  const baris = barisTtd(d.ttd ?? TTD_BAWAAN);
  return baris.flatMap((b, i) => {
    const w = Math.floor(CONTENT_WIDTH / b.length);
    return [
      ...(i > 0 ? [para(" ")] : []),
      new Table({
        width: { size: w * b.length, type: WidthType.DXA },
        columnWidths: b.map(() => w),
        borders: NO_BORDERS,
        rows: [new TableRow({ cantSplit: true, children: b.map((j) => kolom(j, w, b.length >= 3)) })],
      }),
    ];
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
    const kunci = teksKunci(s);
    return new TableRow({
      cantSplit: true,
      children: [
        cell([para(String(s.nomor), { size: SIZE_SMALL })], lebar[0]),
        cell([para(s.level, { size: SIZE_SMALL })], lebar[1]),
        cell([para(kunci, { size: SIZE_SMALL })], lebar[2]),
        cell(paragrafSoal(s.pembahasan, { left: 0, spacing: { before: 0, after: 0, line: 276 }, size: SIZE_SMALL }), lebar[3]),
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
          ...(d.merek
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [new TextRun({ text: TEKS_MEREK, size: 14, font: FONT, color: "777777" })],
                }),
              ]
            : []),
        ],
      }),
    },
    children: [
      ...kopSekolah(d),
      identitas(d),
      ruang(120),
      ...bagianSoal(d.hasil.soal),
      ruang(240),
      ...tandaTangan(d),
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
    sections: paket.map((p) => bagianPaket({ kop: d.kop, input: d.input, hasil: p.hasil, label: p.label, merek: d.merek, ttd: d.ttd })),
  });
}

export function soalDocxFilename(d: SoalDocData): string {
  return `${namaBerkas(d)}.docx`;
}

/** Hanya di browser: buat .docx lalu picu unduhan. */
export async function downloadSoalDocx(d: SoalDocData): Promise<void> {
  // Rumus bertingkat disiapkan dulu (KaTeX dimuat hanya bila ada rumus), lalu dokumen dibuat serempak.
  const daftar = kumpulkanRumus(d.hasil.soal);
  OMML = daftar.length > 0 ? await petaOmml(daftar) : new Map();
  try {
    const blob = await Packer.toBlob(buildSoalDocument(d));
    unduhBlob(blob, soalDocxFilename(d));
  } finally {
    OMML = new Map();
  }
}
