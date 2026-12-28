import type { Content, ContentTable, TDocumentDefinitions } from "pdfmake/interfaces";
import type { SoalDocData } from "@/lib/docx/soal-docx";
import { buildKisiKisi, NAMA_LEVEL } from "@/lib/kisi-kisi";
import { susunPaket, type PaketDokumen } from "@/lib/paket-ab";
import {
  HURUF_OPSI,
  JUDUL_BAGIAN,
  namaBerkas,
  romawiKelas,
  teksKunci,
  unduhBlob,
  URUTAN_JENIS,
  TEKS_MEREK,
} from "@/lib/soal-dokumen-umum";
import { adaRumus, kumpulkanRumus, pecahRumus, ratakanRumus } from "@/lib/rumus";
import { petaSvg, type GambarRumus } from "@/lib/rumus/svg";
import { barisTtd, isiKolomTtd, TTD_BAWAAN, type JenisTtd } from "@/lib/tanda-tangan";
import type { SoalItem } from "@/lib/schemas";

// PDF dibuat di browser dengan pdfmake. Tata letak mengikuti dokumen Word: A4, margin 2 cm atas/bawah
// dan 2,5 cm kiri/kanan, font Tinos (setara Times New Roman) yang memuat simbol matematika dan sains.

const MM = 72 / 25.4;
const PAGE_W = 595.28;
const MARGIN = [2.5 * 10 * MM, 20 * MM, 2.5 * 10 * MM, 20 * MM] as [number, number, number, number];
const LEBAR = PAGE_W - MARGIN[0] - MARGIN[2]; // area isi
const HITAM = "#000000";
const ABU = "#E6E8EC";
const FONT = "Tinos";
const INDENT = 21.25; // 425 twip

const FILE_FONT = {
  normal: "Tinos-Regular.ttf",
  bold: "Tinos-Bold.ttf",
  italics: "Tinos-Italic.ttf",
  bolditalics: "Tinos-Bold.ttf",
} as const;

const FONT_SIMBOL = "NotoSansMath";
const FILE_SIMBOL = "NotoSansMath-Regular.ttf";
// Simbol yang tidak ada di Tinos (himpunan, geometri, panah kimia, dst). Dicetak dengan Noto Sans Math.
const ADA_SIMBOL = /[∛∜∓∗∼∇⊃∀∃⇌⇒⇐⇔⇄∈∉⊂⊆∪∅∴∵∥⊥∠△∝∘✓★]/;
const SEMUA_SIMBOL = /[∛∜∓∗∼∇⊃∀∃⇌⇒⇐⇔⇄∈∉⊂⊆∪∅∴∵∥⊥∠△∝∘✓★]+/g;

/** Teks biasa, atau teks dengan font cadangan hanya untuk simbol yang tidak dimiliki font utama. */
function teks(isi: string, ekstra: object = {}): Content {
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

/** Rumus LaTeX → gambar vektor. Diisi sebelum dokumen dibuat (lihat downloadSoalPdf). */
let GAMBAR_RUMUS = new Map<string, GambarRumus>();

/** Semua rumus di teks ini sudah punya gambar? Kalau tidak, seluruh teks diratakan ke Unicode. */
const rumusSiap = (isi: string) => adaRumus(isi) && pecahRumus(isi).every((b) => b.jenis === "teks" || GAMBAR_RUMUS.has(b.latex));

/**
 * Teks soal yang mungkin memuat blok rumus: teks tetap teks, tiap rumus menjadi gambar vektor di barisnya
 * sendiri. `maks` = lebar terlebar yang tersedia (pt); gambar yang lebih lebar diperkecil.
 */
function isiSoal(isi: string, o: { ukuran?: number; maks: number; rata: "left" | "center" }): Content {
  const ekstra = o.ukuran ? { fontSize: o.ukuran } : {};
  if (!rumusSiap(isi)) return teks(ratakanRumus(isi), ekstra);
  const ukuran = o.ukuran ?? 12;
  return {
    stack: pecahRumus(isi).map((b): Content => {
      if (b.jenis === "teks") return teks(b.isi, ekstra);
      const g = GAMBAR_RUMUS.get(b.latex)!;
      return { svg: g.svg, width: Math.min(g.lebarEm * ukuran, o.maks), alignment: o.rata, margin: [0, 4, 0, 4] };
    }),
  };
}

/** Apakah dokumen ini memakai simbol yang perlu font cadangan? */
export const perluFontSimbol = (d: SoalDocData) => ADA_SIMBOL.test(JSON.stringify(d.hasil.soal));

type DocPaket = Omit<SoalDocData, "paket" | "hasil"> & PaketDokumen;

function kop(d: DocPaket): Content[] {
  const { kop: k, input, hasil } = d;
  return [
    { text: k.sekolah.toUpperCase(), bold: true, fontSize: 14, alignment: "center" },
    {
      text: `${hasil.judul} · ${input.mapel} · Kelas ${romawiKelas(input.kelas)}`.toUpperCase(),
      fontSize: 11,
      alignment: "center",
      margin: [0, 2, 0, 4],
    },
    // Garis kop: tebal di atas, tipis di bawah (gaya surat resmi).
    {
      canvas: [
        { type: "line", x1: 0, y1: 0, x2: LEBAR, y2: 0, lineWidth: 2, lineColor: HITAM },
        { type: "line", x1: 0, y1: 3.2, x2: LEBAR, y2: 3.2, lineWidth: 0.7, lineColor: HITAM },
      ],
      margin: [0, 0, 0, 8],
    },
  ];
}

function identitas(d: DocPaket): Content {
  const { input } = d;
  const TITIK = ".".repeat(28);
  const kiri: [string, string][] = [
    ["Mata Pelajaran", input.mapel],
    ["Materi", input.topik],
    ["Kelas", `${romawiKelas(input.kelas)} (${input.jenjang})`],
    ["Waktu", `${input.waktu} menit`],
  ];
  const kanan: [string, string][] = [
    ["Nama", TITIK],
    ["No. Absen", "........"],
    ["Hari/Tanggal", TITIK],
    d.label ? ["Paket", d.label] : ["", ""],
  ];
  const sel = (isi: string): Content => teks(isi, { fontSize: 11 });
  return {
    layout: "noBorders",
    table: {
      widths: [85, 12, 132, 75, 12, "*"],
      body: kiri.map(([l1, v1], i) => {
        const [l2, v2] = kanan[i];
        return [sel(l1), sel(":"), sel(v1), sel(l2), sel(l2 ? ":" : ""), sel(v2)];
      }),
    },
    margin: [0, 0, 0, 6],
  };
}

function bagianSoal(soal: SoalItem[]): Content[] {
  const out: Content[] = [];
  const ada = URUTAN_JENIS.filter((j) => soal.some((s) => s.jenis === j));
  ada.forEach((jenis, idx) => {
    out.push({
      text: `${String.fromCharCode(65 + idx)}. ${JUDUL_BAGIAN[jenis]}`,
      bold: true,
      margin: [0, 12, 0, 6],
      headlineLevel: 1, // dijaga agar tidak tertinggal sendirian di dasar halaman (lihat pageBreakBefore)
    });
    for (const s of soal.filter((x) => x.jenis === jenis)) {
      const opsi = s.jenis === "pilihan_ganda" ? (s.opsi ?? []) : [];
      const isi: Content[] = [isiSoal(s.pertanyaan, { maks: LEBAR - INDENT, rata: "center" })];
      opsi.forEach((opsiTeks, i) =>
        isi.push({
          columns: [
            { width: INDENT, text: `${HURUF_OPSI[i]}.` },
            { width: "*", stack: [isiSoal(opsiTeks, { maks: LEBAR - 2 * INDENT, rata: "left" })] },
          ],
          margin: [0, i === 0 ? 3 : 1, 0, 0],
        }),
      );
      out.push({
        unbreakable: true,
        margin: [0, 4, 0, s.jenis === "esai" ? 36 : 2],
        columns: [
          { width: INDENT, text: `${s.nomor}.` },
          { width: "*", stack: isi },
        ],
      });
    }
  });
  return out;
}

function tandaTangan(d: DocPaket): Content {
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

function judulHalaman(teks: string, d: DocPaket): Content[] {
  return [
    {
      text: d.label ? `${teks} — PAKET ${d.label}` : teks,
      bold: true,
      fontSize: 14,
      alignment: "center",
      pageBreak: "before",
      margin: [0, 0, 0, 2],
    },
    {
      text: `${d.kop.sekolah} · ${d.input.mapel} · ${d.hasil.judul}`,
      fontSize: 11,
      alignment: "center",
      margin: [0, 0, 0, 10],
    },
  ];
}

const garisTipis = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => HITAM,
  vLineColor: () => HITAM,
  paddingLeft: () => 5,
  paddingRight: () => 5,
  paddingTop: () => 3,
  paddingBottom: () => 3,
};

const kepala = (t: string): Content => ({ text: t, bold: true, fontSize: 11, fillColor: ABU });
const sel = (isi: string): Content => teks(isi, { fontSize: 11 });

function tabelKunci(d: DocPaket): ContentTable {
  return {
    layout: garisTipis,
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: [35, 50, 100, "*"],
      body: [
        ["No", "Level", "Kunci", "Pembahasan"].map(kepala),
        ...d.hasil.soal.map((s) => [sel(String(s.nomor)), sel(s.level), sel(teksKunci(s)), isiSoal(s.pembahasan, { ukuran: 11, maks: 250, rata: "center" })]),
      ],
    },
  };
}

function tabelKisiKisi(d: DocPaket): ContentTable {
  return {
    layout: garisTipis,
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: [30, "*", 105, 90],
      body: [
        ["No", "Indikator soal", "Level kognitif", "Nomor soal"].map(kepala),
        ...buildKisiKisi(d.hasil.soal).map((r, i) => [
          sel(String(i + 1)),
          sel(r.indikator),
          sel(`${r.level} ${NAMA_LEVEL[r.level]}`),
          sel(r.nomor.join(", ")),
        ]),
      ],
    },
  };
}

function isiPaket(d: DocPaket): Content[] {
  return [
    ...kop(d),
    identitas(d),
    ...bagianSoal(d.hasil.soal),
    tandaTangan(d),
    ...judulHalaman("KUNCI JAWABAN DAN PEMBAHASAN", d),
    tabelKunci(d),
    ...judulHalaman("KISI-KISI SOAL", d),
    tabelKisiKisi(d),
  ];
}

const teksFooter = (teks: string, merek = false): Content =>
  merek
    ? {
        stack: [
          { text: teks, alignment: "center", fontSize: 9 },
          { text: TEKS_MEREK, alignment: "center", fontSize: 7, color: "#777777" },
        ],
        margin: [0, 14, 0, 0],
      }
    : { text: teks, alignment: "center", fontSize: 9, margin: [0, 18, 0, 0] };

export function buildSoalPdf(d: SoalDocData): TDocumentDefinitions {
  const { paket } = susunPaket(d.hasil, d.paket ?? "satu");
  const bagian = paket.map((p) => isiPaket({ kop: d.kop, input: d.input, ttd: d.ttd, ...p }));
  const dasar: TDocumentDefinitions = {
    info: { title: d.hasil.judul, author: d.kop.guru, creator: "SiapAjar", subject: `${d.input.mapel} · ${d.input.topik}` },
    pageSize: "A4",
    pageMargins: MARGIN,
    defaultStyle: { font: FONT, fontSize: 12, lineHeight: 1.15 },
    // Judul bagian tidak boleh tertinggal sendirian di dasar halaman.
    pageBreakBefore: (node, tanya) => node.headlineLevel === 1 && tanya.getFollowingNodesOnPage().length === 0,
    content: [],
  };
  if (paket.length === 1) {
    return { ...dasar, content: bagian[0], footer: (halaman) => teksFooter(`Halaman ${halaman}`, d.merek) };
  }
  // Paket A dan B: tiap paket satu bagian dengan penomoran halaman sendiri. Footer dipanggil berurutan
  // dari halaman pertama, jadi footer Paket A mencatat halaman terakhirnya untuk mengurangi nomor Paket B.
  let halamanTerakhirA = 0;
  const footerA = (halaman: number) => {
    halamanTerakhirA = Math.max(halamanTerakhirA, halaman);
    return teksFooter(`Paket A · Halaman ${halaman}`, d.merek);
  };
  const footerB = (halaman: number) => teksFooter(`Paket B · Halaman ${halaman - halamanTerakhirA}`, d.merek);
  return {
    ...dasar,
    content: bagian.map((isi, i) => ({ section: isi, pageMargins: MARGIN, footer: i === 0 ? footerA : footerB })),
  };
}

// --- pemuatan pdfmake dan font (hanya saat guru menekan "Unduh PDF") ---------------------------

function keBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

type PdfMake = {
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

function siapkanPdfmake() {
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
async function siapkanFontSimbol(pdfMake: PdfMake) {
  if (simbolTerpasang) return;
  const [berkas] = await Promise.all([muatFont(FILE_SIMBOL)]);
  pdfMake.addVirtualFileSystem(Object.fromEntries([berkas]));
  pdfMake.addFonts({
    [FONT_SIMBOL]: { normal: FILE_SIMBOL, bold: FILE_SIMBOL, italics: FILE_SIMBOL, bolditalics: FILE_SIMBOL },
  });
  simbolTerpasang = true;
}

export function soalPdfFilename(d: SoalDocData): string {
  return `${namaBerkas(d)}.pdf`;
}

/** Hanya di browser: buat PDF lalu picu unduhan. */
export async function downloadSoalPdf(d: SoalDocData): Promise<void> {
  const pdfMake = await siapkanPdfmake();
  if (perluFontSimbol(d)) await siapkanFontSimbol(pdfMake);
  // Rumus bertingkat digambar dulu (MathJax dimuat hanya bila ada rumus), lalu dokumen disusun.
  const daftar = kumpulkanRumus(d.hasil.soal);
  GAMBAR_RUMUS = daftar.length > 0 ? await petaSvg(daftar) : new Map();
  try {
    const blob = await pdfMake.createPdf(buildSoalPdf(d)).getBlob();
    unduhBlob(blob, soalPdfFilename(d));
  } finally {
    GAMBAR_RUMUS = new Map();
  }
}
