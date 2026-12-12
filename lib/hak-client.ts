"use client";

import { useEffect, useState } from "react";
import type { HakKlien } from "@/lib/hak-schemas";
import { useAuth } from "@/lib/supabase/auth-store";

/**
 * Fitur dan jatah yang berlaku untuk pengguna ini (paket, atau semua terbuka selama penagihan mati).
 * `null` selama memuat atau bila gagal. Penguncian di tampilan hanyalah kemudahan: jatah soal
 * ditegakkan server di /api/soal.
 */
export function useHak(): HakKlien | null {
  const status = useAuth().status;
  const [hak, setHak] = useState<HakKlien | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    let batal = false;
    fetch("/api/hak", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { ok?: boolean; data?: HakKlien } | null) => {
        if (!batal && j?.ok && j.data) setHak(j.data);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [status]);

  return hak;
}
