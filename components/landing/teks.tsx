"use client";

import type { ReactNode } from "react";
import { usePengaturanPublik } from "@/lib/pengaturan-client";

/**
 * Teks landing yang mengikuti keadaan layanan (landing dibuat statis, keadaannya diambil di browser):
 * - beta: penagihan mati, semua gratis;
 * - tamu: penagihan nyala, tamu tanpa akun masih boleh mencoba;
 * - akun: penagihan nyala, tamu ditutup (perlu akun).
 * Sebelum keadaannya diketahui teks disembunyikan (tempatnya tetap), supaya tidak berkedip dari satu kalimat ke kalimat lain.
 */
export function Teks({ beta, tamu, akun }: { beta: ReactNode; tamu: ReactNode; akun: ReactNode }) {
  const p = usePengaturanPublik();
  const isi = !p.penagihanAktif ? beta : p.tamuBoleh ? tamu : akun;
  return <span className={p.siap ? undefined : "invisible"}>{isi}</span>;
}
