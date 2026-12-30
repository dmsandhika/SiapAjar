import { z } from "zod";
import { JUMLAH_MAX } from "@/lib/data/mapel";

// Dipakai klien (validasi form) dan server (validasi permintaan). Tanpa kode server-only.

export const HARGA_MAKS = 10_000_000;
export const KEUNGGULAN_MAKS = 8;
/** Batas paling kecil yang boleh dipasang admin untuk soal per dokumen (paket yang hanya boleh 1–4 soal tidak masuk akal). */
export const MAKS_SOAL_MIN = 5;

const bulat = (min: number, max: number, label: string) =>
  z.number({ error: `${label} harus berupa angka.` }).int(`${label} harus bilangan bulat.`).min(min, `${label} minimal ${min}.`).max(max, `${label} maksimal ${max}.`);

/** Isian satu paket dari panel admin. */
export const paketInputSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9][a-z0-9-]{1,29}$/, "ID paket 2–30 karakter: huruf kecil, angka, atau tanda -."),
  nama: z.string().trim().min(1, "Nama paket wajib diisi.").max(40, "Nama paket maksimal 40 karakter."),
  deskripsi: z.string().trim().max(200, "Deskripsi maksimal 200 karakter."),
  urutan: bulat(0, 1000, "Urutan"),
  aktif: z.boolean(),
  hargaBulan: bulat(0, HARGA_MAKS, "Harga per bulan"),
  hargaSemester: bulat(0, HARGA_MAKS, "Harga per semester"),
  kuotaSoal: bulat(0, 1000, "Jatah soal"),
  kuotaRpm: bulat(0, 1000, "Jatah RPM"),
  /** Soal paling banyak dalam satu dokumen; tidak boleh melewati batas teknis sistem. */
  maksSoal: bulat(MAKS_SOAL_MIN, JUMLAH_MAX, "Batas soal per dokumen"),
  bolehPdf: z.boolean(),
  bolehPaketAb: z.boolean(),
  maksKop: bulat(1, 20, "Jumlah profil kop"),
  footerMerek: z.boolean(),
  /** Pemegang paket ini boleh membagikan tautan undangan dan mendapat tambahan jatah dari teman yang aktif. */
  bolehReferral: z.boolean(),
  keunggulan: z
    .array(z.string().trim().min(1).max(100, "Tiap keunggulan maksimal 100 karakter."))
    .max(KEUNGGULAN_MAKS, `Keunggulan maksimal ${KEUNGGULAN_MAKS} butir.`),
});
export type PaketInput = z.infer<typeof paketInputSchema>;

/** Paket yang tersimpan; `bawaan` ditentukan server (paket untuk akun tanpa langganan). */
export type Paket = PaketInput & { bawaan: boolean };

export const rupiah = (n: number) => (n === 0 ? "Gratis" : "Rp" + n.toLocaleString("id-ID"));

/** Isian awal bila tabel paket belum ada di database (sama dengan isian migrasi). */
export const PAKET_AWAL: Paket[] = [
  { id: "gratis", nama: "Gratis", deskripsi: "Untuk mencoba SiapAjar.", urutan: 1, aktif: true, bawaan: true, hargaBulan: 0, hargaSemester: 0, kuotaSoal: 3, kuotaRpm: 0, maksSoal: 20, bolehPdf: false, bolehPaketAb: false, maksKop: 1, footerMerek: true, bolehReferral: false, keunggulan: ["3 pembuatan soal per bulan", "Unduh Word", "1 profil kop sekolah"] },
  { id: "basic", nama: "Basic", deskripsi: "Untuk guru yang rutin membuat soal.", urutan: 2, aktif: true, bawaan: false, hargaBulan: 19000, hargaSemester: 99000, kuotaSoal: 15, kuotaRpm: 0, maksSoal: 40, bolehPdf: true, bolehPaketAb: true, maksKop: 3, footerMerek: false, bolehReferral: true, keunggulan: ["15 pembuatan soal per bulan", "Unduh Word dan PDF", "Paket soal A dan B", "3 profil kop sekolah", "Dokumen tanpa tulisan SiapAjar"] },
  { id: "pro", nama: "Pro", deskripsi: "Soal dan RPM lengkap untuk satu tahun ajaran.", urutan: 3, aktif: true, bawaan: false, hargaBulan: 49000, hargaSemester: 249000, kuotaSoal: 40, kuotaRpm: 8, maksSoal: 50, bolehPdf: true, bolehPaketAb: true, maksKop: 10, footerMerek: false, bolehReferral: true, keunggulan: ["40 pembuatan soal per bulan", "8 RPM per bulan", "LKPD dari RPM, tiap pertemuan", "Semua fitur Basic", "10 profil kop sekolah"] },
];

/** Respons GET /api/admin/paket. */
export type DaftarPaketAdmin = { paket: Paket[]; tabelSiap: boolean };
