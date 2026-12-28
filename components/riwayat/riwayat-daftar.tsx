"use client";

import Link from "next/link";
import { useRiwayat } from "@/lib/riwayat-client";
import { TombolMasuk } from "@/components/auth/tombol-masuk";
import { Kerangka } from "@/components/kerangka";
import { BarisRiwayat } from "./baris-riwayat";

const pesanCls = "px-5 py-8 text-[15px] leading-relaxed text-ink-soft lg:px-10";

/** Halaman Riwayat: soal dan RPM yang pernah dibuat di akun ini. */
export function RiwayatDaftar() {
  const { state, hapus } = useRiwayat();

  if (state.status === "loading") {
    return (
      <div role="status">
        <span className="sr-only">Memuat riwayat…</span>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} aria-hidden="true" className="flex flex-col gap-2 border-b border-line px-5 py-4 lg:px-10">
            <Kerangka className="h-5 w-2/3 max-w-[420px]" />
            <Kerangka className="h-3.5 w-1/2 max-w-[280px]" />
          </div>
        ))}
      </div>
    );
  }

  if (state.status === "tamu") {
    return (
      <div className={pesanCls}>
        <p className="max-w-[520px]">
          Soal dan RPM yang Anda buat tersimpan otomatis di sini jika Anda masuk dengan akun. Tanpa akun,
          dokumen tetap bisa dibuat dan diunduh, tetapi tidak disimpan.
        </p>
        <div className="mt-5">
          <TombolMasuk next="/riwayat" />
        </div>
      </div>
    );
  }

  if (state.status === "galat") {
    return (
      <p role="alert" className={pesanCls}>
        Riwayat belum bisa dimuat. Muat ulang halaman, atau coba lagi sebentar lagi.
      </p>
    );
  }

  if (state.items.length === 0) {
    return (
      <div className={pesanCls}>
        <p>Belum ada dokumen tersimpan. Soal dan RPM yang Anda buat akan muncul di sini.</p>
        <Link
          href="/soal"
          className="tekan mt-5 inline-flex h-11 items-center border-[1.5px] border-ink bg-pen px-5 text-[15px] font-bold text-white hover:bg-pen-dark hover:text-white"
        >
          Buat soal ujian
        </Link>
      </div>
    );
  }

  return (
    <>
      <ul>
        {state.items.map((item) => (
          <BarisRiwayat key={item.id} item={item} onHapus={hapus} />
        ))}
      </ul>
      <p className="px-5 py-4 text-[13px] text-muted lg:px-10">
        Menyimpan 30 soal dan 30 RPM terakhir; yang lebih lama dihapus otomatis.
      </p>
    </>
  );
}
