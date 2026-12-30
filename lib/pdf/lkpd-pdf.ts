import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import type { LkpdDocData } from "@/lib/docx/lkpd-docx";
import { lkpdNamaBerkas, type LkpdDokumen } from "@/lib/lkpd/schemas";
import { ADA_SIMBOL, FONT, HITAM, LEBAR, MARGIN, siapkanFontSimbol, siapkanPdfmake, teks, teksFooter } from "@/lib/pdf/dasar";
import { romawiKelas, unduhBlob } from "@/lib/soal-dokumen-umum";

// PDF LKPD, dibuat di browser dengan pdfmake. Isi dan urutan sama dengan Word (lib/docx/lkpd-docx.ts).

const tebal = (isi: string, margin: [number, number, number, number]): Content => teks(isi, { bold: true, margin });
const bagian = (isi: string): Content => tebal(isi, [0, 12, 0, 4]);

/** Judul dan butir pertamanya satu blok tak terpecah; sisanya mengalir biasa. */
const unit = (judul: Content, isi: Content[]): Content[] =>
  isi.length === 0 ? [judul] : [{ unbreakable: true, stack: [judul, isi[0]] } as Content, ...isi.slice(1)];

const butir = (no: string, isi: string, ekstra: { noTebal?: boolean; lebar?: number; margin?: [number, number, number, number] } = {}): Content => ({
  columns: [
    { width: ekstra.lebar ?? 22, ...(teks(no, { bold: ekstra.noTebal }) as object) } as unknown as Content,
    { width: "*", ...(teks(isi) as object) } as unknown as Content,
  ],
  margin: ekstra.margin ?? [0, 0, 0, 3],
});

/** Satu baris tulis: garis titik-titik selebar area tulis. */
const garisJawab = (kiri = 28): Content => ({
  canvas: [{ type: "line", x1: kiri, y1: 0, x2: LEBAR, y2: 0, lineWidth: 0.6, lineColor: HITAM, dash: { length: 1.5, space: 2.5 } }],
  margin: [0, 15, 0, 0],
});

/** Tugas dan baris jawab pertamanya tidak dipisah halaman; baris sisanya mengalir. */
const blokTugas = (no: string, isi: string, baris: number, lebarNo: number): Content[] => [
  { unbreakable: true, stack: [butir(no, isi, { noTebal: false, lebar: lebarNo, margin: [0, 10, 0, 0] }), garisJawab()] } as Content,
  ...Array.from({ length: Math.max(0, baris - 1) }, () => garisJawab()),
];

function kop(d: LkpdDocData): Content[] {
  const i = d.hasil.identitas;
  return [
    { text: d.kop.sekolah.toUpperCase(), bold: true, fontSize: 14, alignment: "center" },
    { text: `LEMBAR KERJA PESERTA DIDIK (LKPD) · ${i.mapel} · KELAS ${romawiKelas(i.kelas)}`.toUpperCase(), fontSize: 11, alignment: "center", margin: [0, 2, 0, 4] },
    {
      canvas: [
        { type: "line", x1: 0, y1: 0, x2: LEBAR, y2: 0, lineWidth: 2, lineColor: HITAM },
        { type: "line", x1: 0, y1: 3.2, x2: LEBAR, y2: 3.2, lineWidth: 0.7, lineColor: HITAM },
      ],
      margin: [0, 0, 0, 8],
    },
  ];
}

function infoTabel(rows: [string, string][]): Content {
  const sel = (isi: string): Content => teks(isi, { fontSize: 11 });
  return { layout: "noBorders", table: { widths: [100, 10, "*"], body: rows.map(([l, v]) => [sel(l), sel(":"), sel(v)]) }, margin: [0, 0, 0, 2] };
}

/** Isian nama murid dikosongkan untuk ditulis tangan. */
const identitasMurid = (): Content =>
  infoTabel([
    ["Nama", "_".repeat(40)],
    ["Kelas / No. absen", `${"_".repeat(12)} / ${"_".repeat(8)}`],
    ["Tanggal", "_".repeat(20)],
  ]);

function kunciJawaban(h: LkpdDokumen): Content[] {
  return [
    { text: "KUNCI JAWABAN", bold: true, alignment: "center", pageBreak: "before", margin: [0, 0, 0, 2] },
    { text: "Halaman ini untuk guru. Lepaskan sebelum LKPD dibagikan kepada murid.", italics: true, fontSize: 10, alignment: "center", margin: [0, 0, 0, 8] },
    ...h.kegiatan.flatMap((k, ki): Content[] =>
      unit(tebal(`Kegiatan ${ki + 1}: ${k.judul}`, [0, 8, 0, 2]), k.tugas.map((t, ti) => butir(`${ki + 1}.${ti + 1}`, t.kunci, { lebar: 30 }))),
    ),
  ];
}

export function buildLkpdPdf(d: LkpdDocData): TDocumentDefinitions {
  const h = d.hasil;
  const i = h.identitas;
  return {
    info: {
      title: `LKPD ${i.mapel} · ${h.judul}`,
      author: d.kop.guru,
      creator: "SiapAjar",
      subject: `Lembar Kerja Peserta Didik ${i.mapel}, ${i.topik}, pertemuan ${i.pertemuan}`,
    },
    pageSize: "A4",
    pageMargins: MARGIN,
    defaultStyle: { font: FONT, fontSize: 12, lineHeight: 1.15 },
    footer: (halaman) => teksFooter(`Halaman ${halaman}`, d.merek),
    content: [
      ...kop(d),
      identitasMurid(),
      { ...(teks(h.judul, { bold: true, fontSize: 14, alignment: "center", margin: [0, 10, 0, 6] }) as object) } as Content,
      infoTabel([
        ["Topik", i.topik],
        ["Pertemuan", `ke-${i.pertemuan} · ${i.menit} menit`],
        ["Guru", d.kop.guru],
      ]),

      ...(h.tujuan.length > 0 ? unit(bagian("Tujuan pembelajaran"), h.tujuan.map((t) => butir(`${t.id}.`, t.rumusan, { lebar: 30 }))) : []),
      ...unit(bagian("Petunjuk pengerjaan"), h.petunjuk.map((p, n) => butir(`${n + 1}.`, p))),
      ...(h.alatBahan.length > 0 ? unit(bagian("Alat dan bahan"), h.alatBahan.map((a) => butir("•", a))) : []),

      ...h.kegiatan.flatMap((k, ki): Content[] =>
        unit(bagian(`Kegiatan ${ki + 1}: ${k.judul}`), [
          ...(k.pengantar ? [teks(k.pengantar, { margin: [0, 0, 0, 4] })] : []),
          ...k.tugas.flatMap((t, ti) => blokTugas(`${ki + 1}.${ti + 1}`, t.teks, t.baris, 28)),
        ]),
      ),

      ...unit(bagian("Refleksi"), h.refleksi.flatMap((r, n) => blokTugas(`${n + 1}.`, r, 2, 28))),

      ...(d.kunci ? kunciJawaban(h) : []),
    ],
  };
}

const perluFontSimbol = (h: LkpdDokumen) => ADA_SIMBOL.test(JSON.stringify(h));

/** Hanya di browser: buat PDF lalu picu unduhan. */
export async function downloadLkpdPdf(d: LkpdDocData): Promise<void> {
  const pdfMake = await siapkanPdfmake();
  if (perluFontSimbol(d.hasil)) await siapkanFontSimbol(pdfMake);
  const blob = await pdfMake.createPdf(buildLkpdPdf(d)).getBlob();
  unduhBlob(blob, lkpdNamaBerkas(d.hasil, "pdf"));
}
