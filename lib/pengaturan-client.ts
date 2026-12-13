"use client";

import { useSyncExternalStore } from "react";
import { supabaseConfig } from "@/lib/supabase/config";

export type PengaturanPublik = {
  banner: string | null;
  pendaftaranDibuka: boolean;
  referralAktif: boolean;
  diskonDiundang: number;
  penagihanAktif: boolean;
  /** Tamu tanpa akun masih boleh membuat soal (kuota tamu lebih dari 0). */
  tamuBoleh: boolean;
  /** Sudah diambil dari server (atau pasti tidak akan diambil). Sebelum itu semua nilai hanya bawaan. */
  siap: boolean;
};

const AWAL: PengaturanPublik = { banner: null, pendaftaranDibuka: true, referralAktif: false, diskonDiundang: 0, penagihanAktif: false, tamuBoleh: true, siap: false };
let state = AWAL;
let started = false;
const listeners = new Set<() => void>();

function start() {
  if (started) return;
  started = true;
  // Pengaturan disimpan di Supabase: tanpa Supabase tidak ada yang perlu diambil.
  if (!supabaseConfig()) {
    state = { ...AWAL, siap: true };
    queueMicrotask(() => listeners.forEach((cb) => cb()));
    return;
  }
  fetch("/api/pengaturan")
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { banner?: unknown; pendaftaranDibuka?: unknown; referralAktif?: unknown; diskonDiundang?: unknown; penagihanAktif?: unknown; tamuBoleh?: unknown } | null) => {
      if (!d) {
        state = { ...AWAL, siap: true };
        listeners.forEach((cb) => cb());
        return;
      }
      state = {
        banner: typeof d.banner === "string" && d.banner ? d.banner : null,
        pendaftaranDibuka: d.pendaftaranDibuka !== false,
        referralAktif: d.referralAktif === true,
        diskonDiundang: typeof d.diskonDiundang === "number" ? d.diskonDiundang : 0,
        penagihanAktif: d.penagihanAktif === true,
        tamuBoleh: d.tamuBoleh !== false,
        siap: true,
      };
      listeners.forEach((cb) => cb());
    })
    .catch(() => {
      state = { ...AWAL, siap: true };
      listeners.forEach((cb) => cb());
    });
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
