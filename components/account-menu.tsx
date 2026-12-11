"use client";

import { supabaseConfig } from "@/lib/supabase/config";
import { signInWithGoogle, signOut, useAuth } from "@/lib/supabase/auth-store";

/**
 * Tombol masuk / menu akun. Tidak tampil jika Supabase belum dikonfigurasi,
 * dan login selalu opsional: tamu tetap bisa membuat soal.
 */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const auth = useAuth();
  if (!supabaseConfig() || auth.status === "loading") return null;

  if (auth.status === "out") {
    return (
      <div className={compact ? "ml-auto" : "flex flex-col gap-2"}>
        <button
          type="button"
          onClick={() => void signInWithGoogle(window.location.pathname)}
          className="h-10 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint"
        >
          Masuk dengan Google
        </button>
        {!compact && (
          <p className="text-[12.5px] leading-snug text-muted">
            Opsional. Simpan kop sekolah di akun Anda.
          </p>
        )}
      </div>
    );
  }

  const { nama, email } = auth.user;
  return (
    <div className={compact ? "ml-auto flex items-center gap-3" : "flex flex-col gap-1.5"}>
      <div className="min-w-0 text-sm leading-tight">
        <div className="truncate font-bold text-ink">{nama}</div>
        {!compact && <div className="truncate text-[12.5px] text-muted">{email}</div>}
      </div>
      <button
        type="button"
        onClick={() => void signOut()}
        className="h-10 shrink-0 cursor-pointer self-start px-0 text-sm font-semibold text-pen underline hover:text-pen-dark"
      >
        Keluar
      </button>
    </div>
  );
}
