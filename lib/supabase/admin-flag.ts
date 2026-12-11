"use client";

import { useEffect, useState } from "react";
import { getBrowserClient } from "./client";
import { useAuth } from "./auth-store";

/**
 * Apakah akun yang login adalah admin? Hanya untuk menampilkan/menyembunyikan tautan menu;
 * keamanan sebenarnya ada di server (setiap endpoint admin memeriksa ulang).
 */
export function useIsAdmin(): boolean {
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

  return !!userId && hasil?.id === userId && hasil.admin;
}
