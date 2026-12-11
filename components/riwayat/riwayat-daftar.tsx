"use client";

import Link from "next/link";
import { useRiwayat } from "@/lib/riwayat-client";
import { emailAuthEnabled } from "@/lib/supabase/config";
import { signInWithGoogle } from "@/lib/supabase/auth-store";
import { BarisRiwayat } from "./baris-riwayat";

const pesanCls = "px-5 py-8 text-[15px] leading-relaxed text-ink-soft lg:px-10";

/** Halaman Riwayat: semua soal yang pernah dibuat di akun ini. */
export function RiwayatDaftar() {
  const { state, hapus } = useRiwayat();

  if (state.status === "loading") {
    return (
      <p role="status" className={pesanCls}>
        Memuat riwayat…
      </p>
    );
  }

  if (state.status === "tamu") {
    return (
      <div className={pesanCls}>
        <p className="max-w-[520px]">
          Soal yang Anda buat tersimpan otomatis di sini jika Anda masuk dengan akun. Tanpa akun, soal
          tetap bisa dibuat dan diunduh, tetapi tidak disimpan.
        </p>
        {emailAuthEnabled() ? (
          <Link
            href="/masuk?next=/riwayat"
            className="mt-5 inline-flex h-11 items-center border-[1.5px] border-ink bg-pen px-5 text-[15px] font-bold text-white hover:bg-pen-dark hover:text-white"
          >
            Masuk atau daftar
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => void signInWithGoogle("/riwayat")}
            className="mt-5 inline-flex h-11 cursor-pointer items-center border-[1.5px] border-ink bg-pen px-5 text-[15px] font-bold text-white hover:bg-pen-dark"
          >
            Masuk dengan Google
          </button>
        )}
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
        <p>Belum ada soal tersimpan. Soal yang Anda buat akan muncul di sini.</p>
        <Link
          href="/soal"
          className="mt-5 inline-flex h-11 items-center border-[1.5px] border-ink bg-pen px-5 text-[15px] font-bold text-white hover:bg-pen-dark hover:text-white"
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
        Menyimpan 30 soal terakhir; yang lebih lama dihapus otomatis.
      </p>
    </>
  );
}
