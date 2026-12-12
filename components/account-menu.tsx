"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { emailAuthEnabled, supabaseConfig } from "@/lib/supabase/config";
import { konfirmasi, notif } from "@/lib/notif";
import { useIsAdmin } from "@/lib/supabase/admin-flag";
import { signInWithGoogle, signOut, useAuth } from "@/lib/supabase/auth-store";
import { GoogleLogo } from "./auth/google-logo";

/**
 * Tombol masuk / menu akun. Tidak tampil jika Supabase belum dikonfigurasi,
 * dan login selalu opsional: tamu tetap bisa membuat soal.
 */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const auth = useAuth();
  const isAdmin = useIsAdmin();
  const router = useRouter();
  if (!supabaseConfig() || auth.status === "loading") return null;

  async function keluar() {
    const ya = await konfirmasi({
      judul: "Keluar dari akun?",
      isi: "Kop yang tersimpan di akun tetap aman dan terisi lagi saat Anda masuk.",
      ya: "Ya, keluar",
    });
    if (!ya) return;
    await signOut();
    // Kembali ke landing page; halaman yang tadi dibuka (dashboard, riwayat, admin) memuat data akun.
    router.replace("/");
    router.refresh();
    notif.sukses("Anda sudah keluar.");
  }

  if (auth.status === "out") {
    return (
      <div className={compact ? "ml-auto" : "flex flex-col gap-2"}>
        {emailAuthEnabled() ? (
          <Link
            href="/masuk?next=/beranda"
            className="flex h-10 items-center border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint hover:text-ink"
          >
            Masuk atau daftar
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => void signInWithGoogle("/beranda")}
            className="flex h-10 cursor-pointer items-center gap-2 border-[1.5px] border-ink bg-white px-3 text-sm font-bold text-ink hover:bg-pen-tint"
          >
            <GoogleLogo size={16} />
            Masuk dengan Google
          </button>
        )}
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
      <div className="flex items-center gap-4">
        {isAdmin && (
          <Link href="/admin" className="text-sm font-semibold text-pen underline hover:text-pen-dark">
            Panel admin
          </Link>
        )}
        <button
          type="button"
          onClick={() => void keluar()}
          className="h-10 shrink-0 cursor-pointer self-start px-0 text-sm font-semibold text-pen underline hover:text-pen-dark"
        >
          Keluar
        </button>
      </div>
    </div>
  );
}
