import "server-only";
import type { Identitas, Penanda } from "@/lib/admin";
import { HAK_BETA, type HakFitur, type HakKlien, type PeriodeKuota } from "@/lib/hak-schemas";
import { paketUntukUser } from "@/lib/langganan";
import { getPaketLengkap } from "@/lib/paket";
import type { Paket } from "@/lib/paket-schemas";
import { getPengaturan } from "@/lib/settings";

/** Jendela kuota: bergulir sejak pemakaian pertama. Mingguan (beta, tamu) atau 30 hari (paket). */
export const JENDELA_MS: Record<PeriodeKuota, number> = {
  minggu: 7 * 24 * 60 * 60 * 1000,
  bulan: 30 * 24 * 60 * 60 * 1000,
};

export type Hak = HakFitur & {
  penagihanAktif: boolean;
  /** Paket yang berlaku; null selama penagihan mati. */
  paket: Paket | null;
  periode: PeriodeKuota;
  /** Jatah membuat soal per periode, sebelum bonus referral. */
  kuotaDasar: number;
  /** Jatah membuat RPM per periode. Selama beta sama dengan jatah soal; dengan penagihan mengikuti paket. */
  kuotaRpm: number;
};

const fitur = (p: Paket): HakFitur => ({ bolehPdf: p.bolehPdf, bolehPaketAb: p.bolehPaketAb, maksSoal: p.maksSoal, maksKop: p.maksKop, footerMerek: p.footerMerek, bolehReferral: p.bolehReferral });

/**
 * Hak pemakaian seseorang.
 * - Penagihan mati: kuota beta (umum atau khusus dari admin), jendela 7 hari, semua fitur terbuka.
 * - Penagihan nyala: pengguna login mengikuti paketnya (jatah per 30 hari, kuota khusus per akun diabaikan);
 *   tamu memakai kuota tamu dan fitur paket bawaan, jendela 7 hari.
 */
export async function hakUntuk(user: Identitas | null, penanda: Penanda | null): Promise<Hak> {
  const p = await getPengaturan();
  if (!p.penagihanAktif) {
    return {
      ...HAK_BETA,
      penagihanAktif: false,
      paket: null,
      periode: "minggu",
      kuotaDasar: user ? (penanda?.kuotaHarian ?? p.kuotaLogin) : p.kuotaTamu,
      kuotaRpm: user ? (penanda?.kuotaHarian ?? p.kuotaLogin) : p.kuotaTamu,
    };
  }
  if (!user) {
    const { paket } = await getPaketLengkap();
    const bawaan = paket.find((x) => x.bawaan) ?? paket[0];
    return { ...fitur(bawaan), penagihanAktif: true, paket: bawaan, periode: "minggu", kuotaDasar: p.kuotaTamu, kuotaRpm: bawaan.kuotaRpm };
  }
  const paket = await paketUntukUser(user.id);
  return { ...fitur(paket), penagihanAktif: true, paket, periode: "bulan", kuotaDasar: paket.kuotaSoal, kuotaRpm: paket.kuotaRpm };
}

/** Kunci hitungan pemakaian. Jatah bulanan punya kunci sendiri supaya tidak bercampur dengan hitungan mingguan. */
export function kunciPakai(jenis: "soal" | "ganti" | "rpm" | "lkpd", userId: string | null, ip: string, periode: PeriodeKuota): string {
  if (!userId) return `${jenis}:${ip}`;
  return periode === "bulan" ? `${jenis}-b:u:${userId}` : `${jenis}:u:${userId}`;
}

/** Bentuk untuk klien (GET /api/hak). */
export async function hakKlien(user: Identitas | null, penanda: Penanda | null): Promise<HakKlien> {
  const h = await hakUntuk(user, penanda);
  const { paket } = await getPaketLengkap();
  const dijual = paket.filter((p) => p.aktif && !p.bawaan).sort((a, b) => a.urutan - b.urutan);
  return {
    bolehPdf: h.bolehPdf,
    bolehPaketAb: h.bolehPaketAb,
    maksSoal: h.maksSoal,
    maksKop: h.maksKop,
    footerMerek: h.footerMerek,
    bolehReferral: h.bolehReferral,
    penagihanAktif: h.penagihanAktif,
    paketNama: h.paket?.nama ?? null,
    bolehRpm: !h.penagihanAktif || h.kuotaRpm > 0,
    periode: h.periode,
    naikKe: {
      soal: dijual.find((p) => p.maksSoal > h.maksSoal)?.nama ?? null,
      pdf: dijual.find((p) => p.bolehPdf)?.nama ?? null,
      paketAb: dijual.find((p) => p.bolehPaketAb)?.nama ?? null,
      referral: dijual.find((p) => p.bolehReferral)?.nama ?? null,
      rpm: dijual.find((p) => p.kuotaRpm > 0)?.nama ?? null,
    },
  };
}
