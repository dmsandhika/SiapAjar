"use client";

import Link from "next/link";
import { supabaseConfig } from "@/lib/supabase/config";
import { useAuth } from "@/lib/supabase/auth-store";

/** Tombol di kanan atas landing: "Masuk" untuk tamu, "Buka aplikasi" bila sudah masuk. */
export function NavAksi() {
  const auth = useAuth();
  const masukAktif = supabaseConfig() !== null;
  const sudahMasuk = masukAktif && auth.status === "in";

  return (
    <div className="flex items-center gap-1.5">
      {masukAktif && !sudahMasuk && (
        <Link
          href="/masuk?next=/beranda"
          className="px-3 py-2.5 text-sm font-semibold text-ink hover:text-pen md:px-3.5 md:py-3 md:text-[15px]"
        >
          Masuk
        </Link>
      )}
      <Link
        href={sudahMasuk ? "/beranda" : "/soal"}
        className="rounded-full bg-pen px-4 py-2.5 text-sm font-bold text-white hover:bg-pen-dark hover:text-white md:px-5 md:py-3 md:text-[15px]"
      >
        {sudahMasuk ? "Buka aplikasi" : "Coba gratis"}
      </Link>
    </div>
  );
}
