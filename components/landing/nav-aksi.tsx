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
          href="/masuk?next=/soal"
          className="px-3.5 py-3 text-[15px] font-semibold text-ink hover:text-pen"
        >
          Masuk
        </Link>
      )}
      <Link
        href={sudahMasuk ? "/beranda" : "/soal"}
        className="rounded-full bg-pen px-5 py-3 text-[15px] font-bold text-white hover:bg-pen-dark hover:text-white"
      >
        {sudahMasuk ? "Buka aplikasi" : "Coba gratis"}
      </Link>
    </div>
  );
}
