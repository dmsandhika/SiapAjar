"use client";

import { useSyncExternalStore } from "react";
import { supabaseConfig } from "@/lib/supabase/config";

export type PengaturanPublik = { banner: string | null; pendaftaranDibuka: boolean; referralAktif: boolean };

const AWAL: PengaturanPublik = { banner: null, pendaftaranDibuka: true, referralAktif: false };
let state = AWAL;
let started = false;
const listeners = new Set<() => void>();

function start() {
  if (started) return;
  started = true;
  // Pengaturan disimpan di Supabase: tanpa Supabase tidak ada yang perlu diambil.
  if (!supabaseConfig()) return;
  fetch("/api/pengaturan")
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { banner?: unknown; pendaftaranDibuka?: unknown; referralAktif?: unknown } | null) => {
      if (!d) return;
      state = {
        banner: typeof d.banner === "string" && d.banner ? d.banner : null,
        pendaftaranDibuka: d.pendaftaranDibuka !== false,
        referralAktif: d.referralAktif === true,
      };
      listeners.forEach((cb) => cb());
    })
    .catch(() => {});
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  start();
  return () => {
    listeners.delete(cb);
  };
}

/** Banner dan status pendaftaran dari admin. Sebelum terambil: tanpa banner, pendaftaran terbuka. */
export function usePengaturanPublik(): PengaturanPublik {
  return useSyncExternalStore(subscribe, () => state, () => AWAL);
}
