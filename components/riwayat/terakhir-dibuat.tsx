"use client";

import Link from "next/link";
import { useRiwayat } from "@/lib/riwayat-client";
import { BarisRiwayat } from "./baris-riwayat";

/** Beranda: tiga soal terakhir. Tidak tampil untuk tamu, saat memuat, gagal, atau kosong. */
export function TerakhirDibuat() {
  const { state } = useRiwayat(3);
  if (state.status !== "ok" || state.items.length === 0) return null;

  return (
    <section aria-labelledby="terakhir-judul" className="border-t-[1.5px] border-ink">
      <div className="flex items-baseline justify-between px-5 pt-4 pb-2 lg:px-10 lg:pt-6">
        <h2
          id="terakhir-judul"
          className="font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase"
        >
          Terakhir dibuat
        </h2>
        <Link href="/riwayat" className="text-sm font-semibold text-pen underline hover:text-pen-dark">
          Lihat semua
        </Link>
      </div>
      <ul className="border-t border-line">
        {state.items.map((item) => (
          <BarisRiwayat key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}
