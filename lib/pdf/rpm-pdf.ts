import type { Content, ContentTable, TDocumentDefinitions } from "pdfmake/interfaces";
import type { RpmDocData } from "@/lib/docx/rpm-docx";
import { ABU, ADA_SIMBOL, FONT, HITAM, LEBAR, MARGIN, siapkanFontSimbol, siapkanPdfmake, tandaTangan, teks, teksFooter } from "@/lib/pdf/dasar";
import { NAMA_TAHAP } from "@/lib/rpm/fase";
import type { RpmDokumen } from "@/lib/rpm/schemas";
import { romawiKelas, unduhBlob } from "@/lib/soal-dokumen-umum";

// PDF RPM, dibuat di browser dengan pdfmake. Isi dan urutannya sama dengan dokumen Word (lib/docx/rpm-docx.ts):
// kop, identitas, A. Identifikasi, B. Desain pembelajaran, C. Pengalaman belajar, D. Asesmen, tanda tangan.
// Catatan untuk guru dan peringatan sistem hanya tampil di layar, tidak ikut dicetak.

const UKURAN_TABEL = 11;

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

/**
 * Judul bagian ("A. IDENTIFIKASI") dan subjudul. Judul tidak boleh tertinggal sendirian di dasar halaman:
 * - judul yang diikuti teks dibungkus bersama teks pertamanya dalam satu blok tak terpecah (`unit`);
 * - judul tabel dimasukkan ke dalam tabel itu sebagai baris kepala (lihat `tabel`), karena pdfmake tidak
 *   menjaga judul di luar tabel tetap menempel pada tabelnya.
 */
const tebal = (isi: string, margin: [number, number, number, number]): Content => teks(isi, { bold: true, margin });
const bagian = (isi: string): Content => tebal(isi, [0, 14, 0, 5]);
const subjudul = (isi: string): Content => tebal(isi, [0, 7, 0, 2]);
/** Judul-judul dan butir pertamanya satu blok; sisanya mengalir biasa. Kosong bila tidak ada isi. */
const unit = (judul: Content[], isi: Content[]): Content[] =>
  isi.length === 0 ? [] : [{ unbreakable: true, stack: [...judul, isi[0]] } as Content, ...isi.slice(1)];
const paragraf = (isi: string, ekstra: object = {}): Content => teks(isi, { margin: [0, 0, 0, 3], ...ekstra });

/** Potongan teks (dengan font cadangan untuk simbol) yang bisa digabung dengan potongan lain dalam satu baris. */
function potongan(isi: string): object[] {
  const { text } = teks(isi) as { text: string | object[] };
  return Array.isArray(text) ? text : [{ text }];
}

/** Butir "label: isi" bila isinya ada. */
function butir(label: string, isi: string): Content[] {
  if (!isi) return [];
  return [{ text: [{ text: `${label}: `, bold: true }, ...potongan(isi)], margin: [0, 0, 0, 3] } as Content];
}

function kop(d: RpmDocData): Content[] {
  const i = d.hasil.identitas;
  return [
    { text: d.kop.sekolah.toUpperCase(), bold: true, fontSize: 14, alignment: "center" },
    {
      text: `RENCANA PEMBELAJARAN MENDALAM · ${i.mapel} · KELAS ${romawiKelas(i.kelas)}`.toUpperCase(),
      fontSize: 11,
      alignment: "center",
      margin: [0, 2, 0, 4],
    },
    {
      canvas: [
        { type: "line", x1: 0, y1: 0, x2: LEBAR, y2: 0, lineWidth: 2, lineColor: HITAM },
        { type: "line", x1: 0, y1: 3.2, x2: LEBAR, y2: 3.2, lineWidth: 0.7, lineColor: HITAM },
      ],
      margin: [0, 0, 0, 8],
    },
  ];
}

function identitas(d: RpmDocData): Content {
  const i = d.hasil.identitas;
  const baris: [string, string][] = [
    ["Satuan Pendidikan", d.kop.sekolah],
    ["Nama Guru", d.kop.guru],
    ["Mata Pelajaran", i.mapel],
    ["Fase / Kelas", `${i.fase} / ${romawiKelas(i.kelas)} (${i.jenjang})`],
    ["Semester / Tahun Ajaran", `${i.semester} / ${i.tahunAjaran}`],
    ["Topik", i.topik],
    ["Alokasi Waktu", `${i.jumlahPertemuan} pertemuan × ${i.jpPerPertemuan} JP × ${i.menitPerJp} menit`],
  ];
  const sel = (isi: string): Content => teks(isi, { fontSize: UKURAN_TABEL });
  return {
    layout: "noBorders",
    table: { widths: [135, 10, "*"], body: baris.map(([l, v]) => [sel(l), sel(":"), sel(v)]) },
    margin: [0, 0, 0, 4],
  };
}

const kepalaSel = (isi: string): Content => teks(isi, { bold: true, fontSize: UKURAN_TABEL, fillColor: ABU });
const isiSel = (isi: string, ekstra: object = {}): Content => teks(isi, { fontSize: UKURAN_TABEL, ...ekstra });

type Lebar = (number | "*")[];

/** `judul`: teks tebal di atas tabel, ikut menjadi baris kepala sehingga selalu sehalaman dengan baris pertama. */
function tabel(lebar: Lebar, kepala: string[], baris: Content[][], judul: string[] = []): ContentTable {
  const n = lebar.length;
  const tanpaGaris: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  const barisJudul = judul.map((j, i): Content[] => [
    { ...(teks(j, { bold: true, margin: [0, i === 0 ? 8 : 4, 0, 3] }) as object), colSpan: n, border: tanpaGaris } as unknown as Content,
    ...Array.from({ length: n - 1 }, () => ({}) as Content),
  ]);
  return {
    // Garis horizontal baru digambar di bawah baris judul (di atas baris kepala kolom).
    layout: {
      ...garisTipis,
      hLineWidth: (i: number) => (i < judul.length ? 0 : 0.5),
      paddingTop: (i: number) => (i < judul.length ? 0 : 3),
      paddingBottom: (i: number) => (i < judul.length ? 0 : 3),
    },
    table: {
      headerRows: judul.length + 1,
      keepWithHeaderRows: 1,
      dontBreakRows: true,
      widths: lebar,
      body: [...barisJudul, kepala.map(kepalaSel), ...baris],
    },
    margin: [0, 0, 0, 4],
  };
}

/** `bagianAwal`: judul bagian yang ditaruh di atas tabel pertemuan pertama (lihat `tabel`). */
function langkahPertemuan(h: RpmDokumen, ke: number, bagianAwal?: string): Content[] {
  const p = h.pertemuan[ke - 1];
  const total = p.langkah.reduce((a, l) => a + l.durasiMenit, 0);
  const baris = p.langkah.map((l): Content[] => {
    const penanda = [l.pengalaman ? `Pengalaman: ${l.pengalaman}` : "", l.prinsip.length ? `Prinsip: ${l.prinsip.join(", ")}` : ""].filter(Boolean);
    return [
      { stack: [isiSel(NAMA_TAHAP[l.tahap], { bold: true }), ...penanda.map((x) => isiSel(x, { fontSize: 9, italics: true }))] },
      isiSel(l.kegiatanGuru),
      isiSel(l.kegiatanMurid),
      isiSel(`${l.durasiMenit} menit`),
    ];
  });
  const judul = [...(bagianAwal ? [bagianAwal] : []), `Pertemuan ${p.pertemuan} (${total} menit) · Tujuan: ${p.tujuan.join(", ")}`];
  return [tabel([70, 150, 150, "*"], ["Tahap", "Kegiatan guru", "Kegiatan murid", "Waktu"], baris, judul)];
}

function asesmen(h: RpmDokumen): Content[] {
  const ringkas = tabel(
    [85, 65, 140, "*"],
    ["Waktu · fungsi", "Tujuan", "Teknik", "Instrumen"],
    h.asesmen.map((a) => [
      isiSel(`Asesmen ${a.waktu}\n(${a.fungsi} pembelajaran)`),
      isiSel(a.tujuan.join(", ") || "-"),
      isiSel(a.teknik),
      isiSel(a.instrumen),
    ]),
    ["D. ASESMEN"],
  );
  const rubrik = h.asesmen
    .filter((a) => a.kriteria.length > 0)
    .map((a) =>
      tabel(
        [84, "*", "*", "*", "*"],
        ["Aspek", "Perlu bimbingan", "Cukup", "Baik", "Sangat baik"],
        a.kriteria.map((k) => [isiSel(k.aspek), isiSel(k.perluBimbingan), isiSel(k.cukup), isiSel(k.baik), isiSel(k.sangatBaik)]),
        [`Rubrik asesmen ${a.waktu}: ${a.instrumen}`],
      ),
    );
  return [ringkas, ...rubrik];
}

export function buildRpmPdf(d: RpmDocData): TDocumentDefinitions {
  const h = d.hasil;
  const daftar = (kolom: number, butirTeks: { kiri: string; tebal?: string; isi: string }[]): Content[] =>
    butirTeks.map(
      (x): Content =>
        ({ columns: [{ width: kolom, text: x.kiri }, { width: "*", text: [...(x.tebal ? [{ text: `${x.tebal} `, bold: true }] : []), ...potongan(x.isi)] }], margin: [0, 0, 0, 2] }) as Content,
    );
  return {
    info: {
      title: `RPM ${h.identitas.mapel} · ${h.identitas.topik}`,
      author: d.kop.guru,
      creator: "SiapAjar",
      subject: `Rencana Pembelajaran Mendalam ${h.identitas.mapel}, ${h.identitas.topik}`,
    },
    pageSize: "A4",
    pageMargins: MARGIN,
    defaultStyle: { font: FONT, fontSize: 12, lineHeight: 1.15 },
    footer: (halaman) => teksFooter(`Halaman ${halaman}`, d.merek),
    content: [
      ...kop(d),
      identitas(d),

      ...unit([bagian("A. IDENTIFIKASI"), subjudul("Capaian Pembelajaran")], [paragraf(h.capaianPembelajaran)]),
      ...unit([subjudul("Asesmen awal")], [...butir("Strategi", h.asesmenAwal.strategi), ...butir("Tindak lanjut", h.asesmenAwal.tindakLanjut)]),
      ...unit([subjudul("Dimensi profil lulusan")], daftar(14, h.dimensi.map((x) => ({ kiri: "•", tebal: `${x.dimensi}.`, isi: x.alasan })))),

      ...unit([bagian("B. DESAIN PEMBELAJARAN"), subjudul("Tujuan pembelajaran")], daftar(28, h.tujuan.map((x) => ({ kiri: `${x.id}.`, isi: x.rumusan })))),
      ...unit(
        [subjudul("Praktik pedagogis")],
        [...butir("Model", h.praktik.model), ...butir("Metode", h.praktik.metode.join(", ")), ...butir("Alasan pemilihan", h.praktik.alasan)],
      ),
      ...unit(
        [subjudul("Lingkungan pembelajaran")],
        [...butir("Ruang fisik", h.lingkungan.ruangFisik), ...butir("Ruang virtual", h.lingkungan.ruangVirtual), ...butir("Budaya belajar", h.lingkungan.budayaBelajar)],
      ),
      ...(h.kemitraan ? unit([subjudul("Kemitraan pembelajaran")], [paragraf(h.kemitraan)]) : []),
      ...(h.digital ? unit([subjudul("Pemanfaatan digital")], [paragraf(h.digital)]) : []),

      ...h.pertemuan.flatMap((p) => langkahPertemuan(h, p.pertemuan, p.pertemuan === 1 ? "C. PENGALAMAN BELAJAR" : undefined)),

      ...asesmen(h),

      tandaTangan({ kop: d.kop, ttd: d.ttd }),
    ],
  };
}

export function rpmPdfFilename(h: RpmDokumen): string {
  const slug = `${h.identitas.mapel} ${h.identitas.topik}`
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return `RPM-${slug || "dokumen"}.pdf`;
}

/** Apakah dokumen ini memakai simbol yang perlu font cadangan? */
const perluFontSimbol = (h: RpmDokumen) => ADA_SIMBOL.test(JSON.stringify(h));

/** Hanya di browser: buat PDF lalu picu unduhan. */
export async function downloadRpmPdf(d: RpmDocData): Promise<void> {
  const pdfMake = await siapkanPdfmake();
  if (perluFontSimbol(d.hasil)) await siapkanFontSimbol(pdfMake);
  const blob = await pdfMake.createPdf(buildRpmPdf(d)).getBlob();
  unduhBlob(blob, rpmPdfFilename(d.hasil));
}
