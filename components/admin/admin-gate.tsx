"use client";

import Link from "next/link";
import { useAdminStatus } from "@/lib/supabase/admin-flag";
import { useAuth } from "@/lib/supabase/auth-store";

/**
 * Tampilan saja: menyembunyikan panel dari yang bukan admin. Keamanan sebenarnya ada di server,
 * karena setiap endpoint /api/admin/* memeriksa ulang status admin.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const status = useAdminStatus();
  if (auth.status === "loading") return null;
  if (auth.status === "out") {
    return (
      <p>
        Halaman ini khusus admin.{" "}
        <Link href="/masuk?next=%2Fadmin" className="font-semibold underline">
          Masuk dulu
        </Link>
        .
      </p>
    );
  }
  if (status === "memuat") return <p className="text-sm text-muted">Memuat…</p>;
  if (status === "bukan") {
    return (
      <p role="alert" className="border-[1.5px] border-ink bg-pen-tint p-3 text-sm leading-snug">
        Akun ini bukan admin.
      </p>
    );
  }
  return <>{children}</>;
}
