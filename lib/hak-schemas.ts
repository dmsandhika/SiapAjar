// Hak pemakaian (kuota dan fitur) yang dipakai klien dan server. Tanpa kode server-only.

export type HakFitur = {
  bolehPdf: boolean;
  bolehPaketAb: boolean;
  /** Soal paling banyak dalam satu dokumen. */
  maksSoal: number;
  /** Jumlah profil kop yang boleh disimpan. */
  maksKop: number;
  /** Tulisan kecil "Dibuat dengan SiapAjar" di footer dokumen Word. */
  footerMerek: boolean;
  /** Boleh membagikan tautan undangan dan mendapat tambahan jatah dari teman aktif. */
  bolehReferral: boolean;
};

/** Selama penagihan mati (beta): semua fitur terbuka, dokumen bersih. */
export const HAK_BETA: HakFitur = { bolehPdf: true, bolehPaketAb: true, maksSoal: 50, maksKop: 10, footerMerek: false, bolehReferral: true };

export type PeriodeKuota = "minggu" | "bulan";

/** Respons GET /api/hak. */
export type HakKlien = HakFitur & {
  penagihanAktif: boolean;
  /** Nama paket yang dipegang; null selama penagihan mati. */
  paketNama: string | null;
  /** Paket yang dipegang menyertakan pembuatan RPM (selalu true selama penagihan mati). */
  bolehRpm: boolean;
  periode: PeriodeKuota;
  /** Paket termurah yang membuka fitur terkunci, untuk teks ajakan naik paket. */
  naikKe: { soal: string | null; pdf: string | null; paketAb: string | null; referral: string | null; rpm: string | null };
};
