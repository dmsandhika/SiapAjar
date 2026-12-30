import { notasiKeUnicode } from "@/lib/notasi";
import { CP_MAKS, CP_MIN } from "./fase";
import { periksaMutu } from "./rakit";
import type { RpmDokumen } from "./schemas";

// Edit manual RPM oleh guru. Yang boleh diubah hanya teks dan durasi; struktur dokumen (jumlah pertemuan, langkah,
// tujuan, asesmen, tahap, pengalaman, prinsip, nama dimensi, identitas) tetap seperti saat dibuat. Fungsi ini dipakai
// form edit di browser dan server (PATCH /api/riwayat): server tidak pernah memercayai bentuk dokumen dari browser,
// ia hanya mengambil kolom teks yang diizinkan dari usulan lalu menyalinnya ke dokumen yang tersimpan.
// Tanpa kode server-only.

/** Kolom yang bisa diedit, dalam urutan dan jumlah yang sama dengan dokumen. */
export type UsulanEdit = {
  capaianPembelajaran: string;
  asesmenAwal: { strategi: string; tindakLanjut: string };
  dimensi: { alasan: string }[];
  tujuan: { rumusan: string }[];
  praktik: { model: string; metode: string[]; alasan: string };
  lingkungan: { ruangFisik: string; ruangVirtual: string; budayaBelajar: string };
  kemitraan: string;
  digital: string;
  pertemuan: { langkah: { kegiatanGuru: string; kegiatanMurid: string; durasiMenit: number }[] }[];
  asesmen: {
    teknik: string;
    instrumen: string;
    kriteria: { aspek: string; perluBimbingan: string; cukup: string; baik: string; sangatBaik: string }[];
  }[];
};

/** Batas panjang sama dengan skema keluaran AI (lib/rpm/schemas.ts). */
export const BATAS_EDIT = {
  asesmenAwal: 600,
  alasanDimensi: 400,
  tujuan: 400,
  model: 120,
  metodeItem: 120,
  metodeMaks: 6,
  alasanPraktik: 500,
  lingkungan: 400,
  kemitraan: 400,
  langkah: 1500,
  durasiMaks: 600,
  teknik: 300,
  instrumen: 500,
  aspek: 200,
  tingkat: 300,
} as const;

/** Isi form edit dari dokumen yang ada. */
export function usulanDari(h: RpmDokumen): UsulanEdit {
  return {
    capaianPembelajaran: h.capaianPembelajaran,
    asesmenAwal: { strategi: h.asesmenAwal.strategi, tindakLanjut: h.asesmenAwal.tindakLanjut },
    dimensi: h.dimensi.map((d) => ({ alasan: d.alasan })),
    tujuan: h.tujuan.map((t) => ({ rumusan: t.rumusan })),
    praktik: { model: h.praktik.model, metode: [...h.praktik.metode], alasan: h.praktik.alasan },
    lingkungan: { ruangFisik: h.lingkungan.ruangFisik, ruangVirtual: h.lingkungan.ruangVirtual, budayaBelajar: h.lingkungan.budayaBelajar },
    kemitraan: h.kemitraan,
    digital: h.digital,
    pertemuan: h.pertemuan.map((p) => ({
      langkah: p.langkah.map((l) => ({ kegiatanGuru: l.kegiatanGuru, kegiatanMurid: l.kegiatanMurid, durasiMenit: l.durasiMenit })),
    })),
    asesmen: h.asesmen.map((a) => ({ teknik: a.teknik, instrumen: a.instrumen, kriteria: a.kriteria.map((k) => ({ ...k })) })),
  };
}

class Galat extends Error {}

const objek = (x: unknown, konteks: string): Record<string, unknown> => {
  if (x && typeof x === "object" && !Array.isArray(x)) return x as Record<string, unknown>;
  throw new Galat(`Data ${konteks} tidak valid.`);
};
const daftar = (x: unknown, panjang: number, konteks: string): unknown[] => {
  if (Array.isArray(x) && x.length === panjang) return x;
  throw new Galat(`Jumlah ${konteks} tidak boleh berubah.`);
};

/** Teks rapi: dipangkas, simbol LaTeX diratakan ke Unicode seperti hasil AI. `boleh` = boleh kosong. */
function teks(nilai: unknown, label: string, maks: number, boleh = false): string {
  if (typeof nilai !== "string") throw new Galat(`${label} tidak valid.`);
  const t = notasiKeUnicode(nilai.trim());
  if (!t && !boleh) throw new Galat(`${label} wajib diisi.`);
  if (t.length > maks) throw new Galat(`${label} terlalu panjang (maksimal ${maks} huruf).`);
  return t;
}

/**
 * Terapkan usulan edit ke dokumen. Hasilnya dokumen baru dengan peringatan mutu dihitung ulang, atau pesan galat
 * yang menyebut bagian yang salah. `dimensiDipilih` = pilihan dimensi guru pada form saat RPM dibuat.
 */
export function terapkanEdit(
  lama: RpmDokumen,
  usulan: unknown,
  dimensiDipilih: readonly string[] = [],
): { ok: true; hasil: RpmDokumen } | { ok: false; galat: string } {
  try {
    const u = objek(usulan, "edit");
    const cp = teks(u.capaianPembelajaran, "Capaian Pembelajaran", CP_MAKS);
    if (cp.length < CP_MIN) throw new Galat(`Capaian Pembelajaran minimal ${CP_MIN} huruf.`);

    const awal = objek(u.asesmenAwal, "asesmen awal");
    const praktik = objek(u.praktik, "praktik pedagogis");
    const lingkungan = objek(u.lingkungan, "lingkungan pembelajaran");

    const metodeMentah = praktik.metode;
    if (!Array.isArray(metodeMentah)) throw new Galat("Metode tidak valid.");
    const metode = metodeMentah.map((m) => teks(m, "Metode", BATAS_EDIT.metodeItem, true)).filter(Boolean);
    if (metode.length > BATAS_EDIT.metodeMaks) throw new Galat(`Metode paling banyak ${BATAS_EDIT.metodeMaks}.`);

    const dimensi = daftar(u.dimensi, lama.dimensi.length, "dimensi profil").map((x, i) => ({
      dimensi: lama.dimensi[i].dimensi,
      alasan: teks(objek(x, "dimensi").alasan, `Alasan dimensi ${lama.dimensi[i].dimensi}`, BATAS_EDIT.alasanDimensi),
    }));
    const tujuan = daftar(u.tujuan, lama.tujuan.length, "tujuan pembelajaran").map((x, i) => ({
      id: lama.tujuan[i].id,
      rumusan: teks(objek(x, "tujuan").rumusan, `Tujuan ${lama.tujuan[i].id}`, BATAS_EDIT.tujuan),
    }));

    const pertemuan = daftar(u.pertemuan, lama.pertemuan.length, "pertemuan").map((x, i) => {
      const lp = lama.pertemuan[i];
      const langkah = daftar(objek(x, "pertemuan").langkah, lp.langkah.length, `langkah pada pertemuan ${lp.pertemuan}`).map((y, k) => {
        const o = objek(y, "langkah");
        const di = `Pertemuan ${lp.pertemuan}, langkah ${k + 1}`;
        const durasi = o.durasiMenit;
        if (typeof durasi !== "number" || !Number.isInteger(durasi) || durasi < 1 || durasi > BATAS_EDIT.durasiMaks) {
          throw new Galat(`${di}: waktu harus bilangan bulat 1 sampai ${BATAS_EDIT.durasiMaks} menit.`);
        }
        return {
          ...lp.langkah[k],
          kegiatanGuru: teks(o.kegiatanGuru, `${di}: kegiatan guru`, BATAS_EDIT.langkah),
          kegiatanMurid: teks(o.kegiatanMurid, `${di}: kegiatan murid`, BATAS_EDIT.langkah),
          durasiMenit: durasi,
        };
      });
      return { ...lp, langkah };
    });

    const asesmen = daftar(u.asesmen, lama.asesmen.length, "asesmen").map((x, i) => {
      const la = lama.asesmen[i];
      const o = objek(x, "asesmen");
      const di = `Asesmen ${la.waktu}`;
      const kriteria = daftar(o.kriteria, la.kriteria.length, `kriteria rubrik ${la.waktu}`).map((y, k) => {
        const r = objek(y, "kriteria");
        const dk = `${di}, rubrik baris ${k + 1}`;
        return {
          aspek: teks(r.aspek, `${dk}: aspek`, BATAS_EDIT.aspek),
          perluBimbingan: teks(r.perluBimbingan, `${dk}: perlu bimbingan`, BATAS_EDIT.tingkat),
          cukup: teks(r.cukup, `${dk}: cukup`, BATAS_EDIT.tingkat),
          baik: teks(r.baik, `${dk}: baik`, BATAS_EDIT.tingkat),
          sangatBaik: teks(r.sangatBaik, `${dk}: sangat baik`, BATAS_EDIT.tingkat),
        };
      });
      return { ...la, teknik: teks(o.teknik, `${di}: teknik`, BATAS_EDIT.teknik), instrumen: teks(o.instrumen, `${di}: instrumen`, BATAS_EDIT.instrumen), kriteria };
    });

    const baru: RpmDokumen = {
      ...lama,
      capaianPembelajaran: cp,
      asesmenAwal: {
        strategi: teks(awal.strategi, "Strategi asesmen awal", BATAS_EDIT.asesmenAwal),
        tindakLanjut: teks(awal.tindakLanjut, "Tindak lanjut asesmen awal", BATAS_EDIT.asesmenAwal),
      },
      dimensi,
      tujuan,
      praktik: {
        model: teks(praktik.model, "Model pembelajaran", BATAS_EDIT.model),
        metode,
        alasan: teks(praktik.alasan, "Alasan pemilihan praktik", BATAS_EDIT.alasanPraktik),
      },
      lingkungan: {
        ruangFisik: teks(lingkungan.ruangFisik, "Ruang fisik", BATAS_EDIT.lingkungan),
        ruangVirtual: teks(lingkungan.ruangVirtual, "Ruang virtual", BATAS_EDIT.lingkungan, true),
        budayaBelajar: teks(lingkungan.budayaBelajar, "Budaya belajar", BATAS_EDIT.lingkungan),
      },
      kemitraan: teks(u.kemitraan, "Kemitraan pembelajaran", BATAS_EDIT.kemitraan, true),
      digital: teks(u.digital, "Pemanfaatan digital", BATAS_EDIT.kemitraan, true),
      pertemuan,
      asesmen,
    };
    baru.peringatan = periksaMutu(baru, dimensiDipilih);
    return { ok: true, hasil: baru };
  } catch (e) {
    if (e instanceof Galat) return { ok: false, galat: e.message };
    throw e;
  }
}
