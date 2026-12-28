"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useKuota } from "@/lib/kuota-client";
import { useAuth } from "@/lib/supabase/auth-store";


/**
 * Halaman buat soal. Bila jatah tamu ditutup oleh admin (kuota tamu 0), pengunjung yang belum
 * masuk diarahkan ke halaman masuk. Server tetap menolak permintaan dari tamu; ini hanya sisi tampilan.
 */
export function GerbangMasuk({ children, kembaliKe = "/soal", apa = "soal" }: { children: React.ReactNode; kembaliKe?: string; apa?: string }) {
  const TUJUAN = `/masuk?next=${kembaliKe}`;
  const auth = useAuth();
  const kuota = useKuota();
  const router = useRouter();
  const tutup = auth.status === "out" && kuota !== null && kuota.batas === 0;

  useEffect(() => {
    if (tutup) router.replace(`/masuk?next=${kembaliKe}`);
  }, [tutup, router, kembaliKe]);

  if (auth.status === "in") return <>{children}</>;
  if (auth.status === "out" && kuota !== null && kuota.batas > 0) return <>{children}</>;
  return (
    <main className="flex flex-1 flex-col items-start gap-3 px-5 py-8 lg:px-10">
      {tutup ? (
        <>
          <p className="text-[15px] text-ink-soft">Membuat {apa} khusus untuk akun. Mengarahkan ke halaman masuk…</p>
          <Link href={TUJUAN} className="font-semibold underline">
            Masuk atau daftar
          </Link>
        </>
      ) : (
        <p role="status" className="text-sm text-muted">Memuat…</p>
      )}
    </main>
  );
}
