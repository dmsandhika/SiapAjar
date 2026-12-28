"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/supabase/auth-store";

export type KuotaRpm = { terpakai: number; batas: number; /** Paket ini menyertakan RPM. */ termasuk: boolean };
export type Kuota = {
  terpakai: number;
  batas: number;
  bonus: number;
  periode: "minggu" | "bulan";
  paketNama: string | null;
  paketBawaan: boolean;
  paketBerakhir: string | null;
  rpm: KuotaRpm;
};

const PERISTIWA = "siapajar:kuota-berubah";

/** Minta semua tampilan kuota mengambil angka terbaru (mis. sesudah membuat RPM). */
export function segarkanKuota(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PERISTIWA));
}

type Mentah = { terpakai?: unknown; batas?: unknown; bonus?: unknown; periode?: unknown; paketNama?: unknown; paketBawaan?: unknown; paketBerakhir?: unknown; rpm?: { terpakai?: unknown; batas?: unknown; termasuk?: unknown } };

/** Sisa kuota pembuatan soal dan RPM. `null` selama memuat atau bila gagal diambil. */
export function useKuota(): Kuota | null {
  const status = useAuth().status;
  const [kuota, setKuota] = useState<Kuota | null>(null);

  useEffect(() => {
    // Tunggu status login pasti: kuota tamu dan kuota akun dihitung terpisah.
    if (status === "loading") return;
    let batal = false;
    const muat = () => {
      fetch("/api/kuota", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: Mentah | null) => {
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
              rpm: {
                terpakai: typeof d.rpm?.terpakai === "number" ? d.rpm.terpakai : 0,
                batas: typeof d.rpm?.batas === "number" ? d.rpm.batas : 0,
                termasuk: d.rpm?.termasuk !== false,
              },
            });
          }
        })
        .catch(() => {});
    };
    muat();
    window.addEventListener(PERISTIWA, muat);
    return () => {
      batal = true;
      window.removeEventListener(PERISTIWA, muat);
    };
  }, [status]);

  return kuota;
}
