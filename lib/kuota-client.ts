"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/supabase/auth-store";

export type Kuota = { terpakai: number; batas: number; bonus: number; periode: "minggu" | "bulan"; paketNama: string | null; paketBawaan: boolean; paketBerakhir: string | null };

/** Sisa kuota pembuatan soal. `null` selama memuat atau bila gagal diambil. */
export function useKuota(): Kuota | null {
  const status = useAuth().status;
  const [kuota, setKuota] = useState<Kuota | null>(null);

  useEffect(() => {
    // Tunggu status login pasti: kuota tamu dan kuota akun dihitung terpisah.
    if (status === "loading") return;
    let batal = false;
    fetch("/api/kuota", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { terpakai?: unknown; batas?: unknown; bonus?: unknown; periode?: unknown; paketNama?: unknown; paketBawaan?: unknown; paketBerakhir?: unknown } | null) => {
        if (batal || !d) return;
        if (typeof d.terpakai === "number" && typeof d.batas === "number") {
          setKuota({
            terpakai: d.terpakai,
            batas: d.batas,
            bonus: typeof d.bonus === "number" ? d.bonus : 0,
            periode: d.periode === "bulan" ? "bulan" : "minggu",
            paketNama: typeof d.paketNama === "string" ? d.paketNama : null,
            paketBawaan: d.paketBawaan === true,
            paketBerakhir: typeof d.paketBerakhir === "string" ? d.paketBerakhir : null,
          });
        }
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [status]);

  return kuota;
}
