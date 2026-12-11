"use client";

import { useMemo, useSyncExternalStore } from "react";

// Mapel yang diketik sendiri oleh guru, diingat di browser ini saja (localStorage).
const KEY = "siapajar:mapel-lain:v1";
const MAKS = 6;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

// Snapshot berupa string mentah (nilai primitif yang stabil) agar tidak memicu render berulang.
const getSnapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
const getServerSnapshot = () => "[]";

function parse(raw: string): string[] {
  try {
    const j: unknown = JSON.parse(raw);
    return Array.isArray(j) ? j.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Daftar mapel buatan guru (terbaru dulu). Kosong saat render di server. */
export function useMapelTersimpan(): string[] {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parse(raw), [raw]);
}

export function simpanMapel(nama: string) {
  const n = nama.trim();
  if (!n) return;
  try {
    const lama = parse(getSnapshot());
    const baru = [n, ...lama.filter((x) => x.toLowerCase() !== n.toLowerCase())].slice(0, MAKS);
    localStorage.setItem(KEY, JSON.stringify(baru));
    listeners.forEach((cb) => cb());
  } catch {
    /* penyimpanan penuh atau diblokir: abaikan */
  }
}
