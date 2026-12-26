"use client";

import Link from "next/link";
import { signInWithGoogle } from "@/lib/supabase/auth-store";
import { emailAuthEnabled, supabaseConfig } from "@/lib/supabase/config";

const CLS =
  "tekan inline-flex h-11 cursor-pointer items-center border-[1.5px] border-ink bg-pen px-5 text-[15px] font-bold text-white hover:bg-pen-dark hover:text-white";

/** Tombol ajakan masuk. `next` = halaman tujuan setelah login. Tersembunyi jika Supabase belum dikonfigurasi. */
export function TombolMasuk({ next }: { next: string }) {
  if (!supabaseConfig()) return null;
  return emailAuthEnabled() ? (
    <Link href={`/masuk?next=${encodeURIComponent(next)}`} className={CLS}>
      Masuk atau daftar
    </Link>
  ) : (
    <button type="button" onClick={() => void signInWithGoogle(next)} className={CLS}>
      Masuk dengan Google
    </button>
  );
}
