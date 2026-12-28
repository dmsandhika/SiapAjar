import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import { tandaTangan } from "@/lib/docx/soal-docx";
import { NAMA_TAHAP } from "@/lib/rpm/fase";
import type { RpmDokumen } from "@/lib/rpm/schemas";
import type { Kop } from "@/lib/schemas";
import { romawiKelas, TEKS_MEREK, unduhBlob } from "@/lib/soal-dokumen-umum";
import type { JenisTtd } from "@/lib/tanda-tangan";

// Dokumen RPM (Word): A4, margin 2 cm atas/bawah dan 2,5 cm kiri/kanan, Times New Roman 12 pt, tabel 11 pt.
// Catatan untuk guru dan peringatan sistem hanya tampil di layar, tidak ikut dicetak.

export type RpmDocData = { kop: Kop; hasil: RpmDokumen; merek?: boolean; ttd?: readonly JenisTtd[] };

const FONT = "Times New Roman";
const SIZE = 24;
const SIZE_TABEL = 22;
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1134, bottom: 1134, left: 1417, right: 1417 };
const LEBAR = PAGE.width - MARGIN.left - MARGIN.right; // 9072

const GARIS = { style: BorderStyle.SINGLE, size: 4, color: "000000" } as const;
const TANPA = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } as const;
const BORDER_TANPA = { top: TANPA, bottom: TANPA, left: TANPA, right: TANPA, insideHorizontal: TANPA, insideVertical: TANPA };
const BORDER_GRID = { top: GARIS, bottom: GARIS, left: GARIS, right: GARIS, insideHorizontal: GARIS, insideVertical: GARIS };

type Rata = (typeof AlignmentType)[keyof typeof AlignmentType];

function runs(teks: string, o: { bold?: boolean; italics?: boolean; size?: number } = {}) {
  return teks.split("\n").map(
    (baris, i) => new TextRun({ text: baris, break: i > 0 ? 1 : undefined, bold: o.bold, italics: o.italics, size: o.size ?? SIZE, font: FONT }),
  );
}

function para(teks: string, o: { bold?: boolean; italics?: boolean; size?: number; align?: Rata; before?: number; after?: number; left?: number; hanging?: number; keepNext?: boolean } = {}) {
  return new Paragraph({
    alignment: o.align,
    keepNext: o.keepNext,
    indent: o.left !== undefined ? { left: o.left, hanging: o.hanging } : undefined,
    spacing: { before: o.before ?? 0, after: o.after ?? 0, line: 276 },
    children: runs(teks, { bold: o.bold, italics: o.italics, size: o.size }),
  });
}

/** Judul bagian bertingkat, mis. "A. IDENTIFIKASI". */
const bagian = (teks: string) => para(teks, { bold: true, before: 280, after: 100, keepNext: true });
const subjudul = (teks: string) => para(teks, { bold: true, before: 140, after: 40, keepNext: true });

/** Butir "label: isi" bila isinya ada. */
const butir = (label: string, isi: string) =>
  isi ? [new Paragraph({ spacing: { after: 60, line: 276 }, children: [new TextRun({ text: `${label}: `, bold: true, size: SIZE, font: FONT }), ...runs(isi)] })] : [];

const sel = (isi: Paragraph[], lebar: number, o: { shade?: string } = {}) =>
  new TableCell({
    width: { size: lebar, type: WidthType.DXA },
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: o.shade ? { type: ShadingType.CLEAR, fill: o.shade, color: "auto" } : undefined,
    children: isi,
  });
const t = (teks: string, o: { bold?: boolean; italics?: boolean } = {}) => para(teks, { size: SIZE_TABEL, ...o });
const KEPALA = "E6E8EC";

function tabel(lebar: number[], kepala: string[], baris: Paragraph[][][]) {
  const head = new TableRow({ tableHeader: true, cantSplit: true, children: kepala.map((k, i) => sel([t(k, { bold: true })], lebar[i], { shade: KEPALA })) });
  const rows = baris.map((b) => new TableRow({ cantSplit: true, children: b.map((c, i) => sel(c, lebar[i])) }));
  return new Table({ width: { size: lebar.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: lebar, borders: BORDER_GRID, rows: [head, ...rows] });
}

function identitas(d: RpmDocData) {
  const { identitas: i } = d.hasil;
  const baris: [string, string][] = [
    ["Satuan Pendidikan", d.kop.sekolah],
    ["Nama Guru", d.kop.guru],
    ["Mata Pelajaran", i.mapel],
    ["Fase / Kelas", `${i.fase} / ${romawiKelas(i.kelas)} (${i.jenjang})`],
    ["Semester / Tahun Ajaran", `${i.semester} / ${i.tahunAjaran}`],
    ["Topik", i.topik],
    ["Alokasi Waktu", `${i.jumlahPertemuan} pertemuan × ${i.jpPerPertemuan} JP × ${i.menitPerJp} menit`],
  ];
  const w = [2600, 250, LEBAR - 2850];
  return new Table({
    width: { size: LEBAR, type: WidthType.DXA },
    columnWidths: w,
    borders: BORDER_TANPA,
    rows: baris.map(([l, v]) => new TableRow({ children: [sel([t(l)], w[0]), sel([t(":")], w[1]), sel([t(v)], w[2])] })),
  });
}

function kop(d: RpmDocData) {
  const i = d.hasil.identitas;
  return [
    para(d.kop.sekolah.toUpperCase(), { bold: true, size: 28, align: AlignmentType.CENTER }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 160 },
      border: { bottom: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 18, space: 6, color: "000000" } },
      children: runs(`RENCANA PEMBELAJARAN MENDALAM · ${i.mapel} · KELAS ${romawiKelas(i.kelas)}`.toUpperCase(), { size: SIZE_TABEL }),
    }),
  ];
}

const daftarTujuan = (h: RpmDokumen) =>
  h.tujuan.map((x) => para(`${x.id}. ${x.rumusan}`, { left: 567, hanging: 567, after: 40 }));

function langkahPertemuan(h: RpmDokumen, ke: number) {
  const p = h.pertemuan[ke - 1];
  const total = p.langkah.reduce((a, l) => a + l.durasiMenit, 0);
  const w = [1500, 3100, 3100, LEBAR - 7700];
  const baris = p.langkah.map((l) => {
    const penanda = [l.pengalaman ? `Pengalaman: ${l.pengalaman}` : "", l.prinsip.length ? `Prinsip: ${l.prinsip.join(", ")}` : ""].filter(Boolean);
    return [
      [t(NAMA_TAHAP[l.tahap], { bold: true }), ...penanda.map((x) => para(x, { size: 18, italics: true }))],
      [t(l.kegiatanGuru)],
      [t(l.kegiatanMurid)],
      [t(`${l.durasiMenit} menit`)],
    ];
  });
  return [
    subjudul(`Pertemuan ${p.pertemuan} (${total} menit) · Tujuan: ${p.tujuan.join(", ")}`),
    tabel(w, ["Tahap", "Kegiatan guru", "Kegiatan murid", "Waktu"], baris),
  ];
}

function asesmen(h: RpmDokumen) {
  const w = [1700, 1300, 2800, LEBAR - 5800];
  const ringkas = tabel(
    w,
    ["Waktu · fungsi", "Tujuan", "Teknik", "Instrumen"],
    h.asesmen.map((a) => [[t(`Asesmen ${a.waktu}\n(${a.fungsi} pembelajaran)`)], [t(a.tujuan.join(", ") || "-")], [t(a.teknik)], [t(a.instrumen)]]),
  );
  const rubrik = h.asesmen.filter((a) => a.kriteria.length > 0).flatMap((a) => {
    const wr = [1672, 1850, 1850, 1850, 1850];
    return [
      subjudul(`Rubrik asesmen ${a.waktu}: ${a.instrumen}`),
      tabel(wr, ["Aspek", "Perlu bimbingan", "Cukup", "Baik", "Sangat baik"], a.kriteria.map((k) => [[t(k.aspek)], [t(k.perluBimbingan)], [t(k.cukup)], [t(k.baik)], [t(k.sangatBaik)]])),
    ];
  });
  return [ringkas, ...rubrik];
}

export function buildRpmDocument(d: RpmDocData): Document {
  const h = d.hasil;
  const ruang = (after = 0) => new Paragraph({ spacing: { after }, children: [] });
  return new Document({
    creator: "SiapAjar",
    title: `RPM ${h.identitas.mapel} · ${h.identitas.topik}`,
    description: `Rencana Pembelajaran Mendalam ${h.identitas.mapel}, ${h.identitas.topik}`,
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
          identitas(d),

          bagian("A. IDENTIFIKASI"),
          subjudul("Capaian Pembelajaran"),
          para(h.capaianPembelajaran, { after: 60 }),
          subjudul("Asesmen awal"),
          ...butir("Strategi", h.asesmenAwal.strategi),
          ...butir("Tindak lanjut", h.asesmenAwal.tindakLanjut),
          subjudul("Dimensi profil lulusan"),
          ...h.dimensi.map((x) => new Paragraph({ spacing: { after: 40, line: 276 }, indent: { left: 567, hanging: 283 }, children: [new TextRun({ text: "• ", size: SIZE, font: FONT }), new TextRun({ text: `${x.dimensi}. `, bold: true, size: SIZE, font: FONT }), ...runs(x.alasan)] })),

          bagian("B. DESAIN PEMBELAJARAN"),
          subjudul("Tujuan pembelajaran"),
          ...daftarTujuan(h),
          subjudul("Praktik pedagogis"),
          ...butir("Model", h.praktik.model),
          ...butir("Metode", h.praktik.metode.join(", ")),
          ...butir("Alasan pemilihan", h.praktik.alasan),
          subjudul("Lingkungan pembelajaran"),
          ...butir("Ruang fisik", h.lingkungan.ruangFisik),
          ...butir("Ruang virtual", h.lingkungan.ruangVirtual),
          ...butir("Budaya belajar", h.lingkungan.budayaBelajar),
          ...(h.kemitraan ? [subjudul("Kemitraan pembelajaran"), para(h.kemitraan)] : []),
          ...(h.digital ? [subjudul("Pemanfaatan digital"), para(h.digital)] : []),

          bagian("C. PENGALAMAN BELAJAR"),
          ...h.pertemuan.flatMap((p) => [...langkahPertemuan(h, p.pertemuan), ruang(120)]),

          bagian("D. ASESMEN"),
          ...asesmen(h),

          ruang(240),
          ...tandaTangan({ kop: d.kop, ttd: d.ttd }),
        ],
      },
    ],
  });
}

export function rpmDocxFilename(h: RpmDokumen): string {
  const slug = `${h.identitas.mapel} ${h.identitas.topik}`
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `RPM-${slug || "dokumen"}.docx`;
}

/** Hanya di browser: buat .docx lalu picu unduhan. */
export async function downloadRpmDocx(d: RpmDocData): Promise<void> {
  const blob = await Packer.toBlob(buildRpmDocument(d));
  unduhBlob(blob, rpmDocxFilename(d.hasil));
}
