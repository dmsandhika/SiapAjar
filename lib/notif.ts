"use client";

import { useSyncExternalStore } from "react";

// Notifikasi global: toast (pesan singkat) dan dialog konfirmasi.
// Berupa store sederhana supaya bisa dipanggil dari komponen maupun kode biasa
// (mis. `notif.sukses("...")`, `await konfirmasi({...})`); tampilannya ada di <NotifHost />.

export type JenisToast = "sukses" | "galat" | "info";
export type Toast = { id: number; jenis: JenisToast; teks: string };
export type OpsiKonfirmasi = {
  judul: string;
  isi?: string;
  ya?: string;
  batal?: string;
  /** Tindakan merusak/sulit dibatalkan: tombol "ya" berwarna merah. */
  bahaya?: boolean;
};
export type KonfirmasiAktif = {
  judul: string;
  isi: string;
  ya: string;
  batal: string;
  bahaya: boolean;
  selesai: (setuju: boolean) => void;
};
type State = { toasts: Toast[]; konfirmasi: KonfirmasiAktif | null };

const MAKS_TOAST = 3;
let state: State = { toasts: [], konfirmasi: null };
let seq = 0;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((cb) => cb());
}

function tampil(jenis: JenisToast, teks: string) {
  // Pesan yang sama dan masih tampil tidak ditumpuk.
  if (state.toasts.some((t) => t.jenis === jenis && t.teks === teks)) return;
  set({ toasts: [...state.toasts, { id: ++seq, jenis, teks }].slice(-MAKS_TOAST) });
}

export const notif = {
  sukses: (teks: string) => tampil("sukses", teks),
  galat: (teks: string) => tampil("galat", teks),
  info: (teks: string) => tampil("info", teks),
  tutup: (id: number) => set({ toasts: state.toasts.filter((t) => t.id !== id) }),
};

/** Dialog konfirmasi. Hasilnya `true` bila pengguna setuju; Esc, klik di luar, atau Batal = `false`. */
export function konfirmasi(opsi: OpsiKonfirmasi): Promise<boolean> {
  return new Promise((resolve) => {
    // Hanya satu dialog sekali waktu: yang lama dianggap dibatalkan.
    state.konfirmasi?.selesai(false);
    const aktif: KonfirmasiAktif = {
      judul: opsi.judul,
      isi: opsi.isi ?? "",
      ya: opsi.ya ?? "Ya",
      batal: opsi.batal ?? "Batal",
      bahaya: opsi.bahaya ?? false,
      selesai: (setuju) => {
        if (state.konfirmasi === aktif) set({ konfirmasi: null });
        resolve(setuju);
      },
    };
    set({ konfirmasi: aktif });
  });
}

const SERVER_STATE: State = { toasts: [], konfirmasi: null };

export function useNotif(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => state,
    () => SERVER_STATE,
  );
}

// Pesan yang dibawa lewat URL setelah redirect (mis. dari /auth/callback).
const PESAN_URL: Record<string, [JenisToast, string]> = {
  terkonfirmasi: ["sukses", "Email Anda sudah terkonfirmasi. Selamat datang di SiapAjar!"],
  masuk: ["sukses", "Berhasil masuk."],
  reset: ["info", "Tautan valid. Buat password baru Anda di bawah."],
};

/** Tampilkan pesan dari parameter `?notif=` lalu hapus parameternya dari URL (sekali saja). */
export function bacaNotifDariUrl() {
  const url = new URL(window.location.href);
  const kunci = url.searchParams.get("notif");
  if (kunci === null) return;
  url.searchParams.delete("notif");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  const pesan = Object.hasOwn(PESAN_URL, kunci) ? PESAN_URL[kunci] : null;
  if (pesan) tampil(pesan[0], pesan[1]);
}
