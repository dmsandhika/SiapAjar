import type { Metadata } from "next";
import { Suspense } from "react";
import { RiwayatBuka } from "@/components/riwayat/riwayat-buka";

export const metadata: Metadata = { title: "Soal tersimpan — SiapAjar" };

// Alamat berbentuk /riwayat/buka?id=... (bukan segmen dinamis) supaya halaman tetap
// bisa dirender statis; id dibaca di browser.
export default function RiwayatBukaPage() {
  return (
    <Suspense fallback={<main className="flex flex-1 flex-col" />}>
      <RiwayatBuka />
    </Suspense>
  );
}
