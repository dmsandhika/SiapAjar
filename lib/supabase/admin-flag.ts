"use client";

import { useEffect, useState } from "react";
import { getBrowserClient } from "./client";
import { useAuth } from "./auth-store";

/**
 * Apakah akun yang login adalah admin? Hanya untuk menampilkan/menyembunyikan tautan menu;
 * keamanan sebenarnya ada di server (setiap endpoint admin memeriksa ulang).
 */
export type StatusAdmin = "memuat" | "admin" | "bukan";

export function useIsAdmin(): boolean {
  return useAdminStatus() === "admin";
}

/** Sama seperti useIsAdmin, tapi membedakan "belum diketahui" dari "bukan admin". */
export function useAdminStatus(): StatusAdmin {
  const auth = useAuth();
  const userId = auth.status === "in" ? auth.user.id : null;
  const [hasil, setHasil] = useState<{ id: string; admin: boolean } | null>(null);

  useEffect(() => {
    const supabase = getBrowserClient();
    if (!userId || !supabase) return;
    let batal = false;
    void supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!batal) setHasil({ id: userId, admin: (data as { is_admin?: boolean } | null)?.is_admin === true });
      });
    return () => {
      batal = true;
    };
  }, [userId]);

  if (!userId || hasil?.id !== userId) return "memuat";
  return hasil.admin ? "admin" : "bukan";
}
