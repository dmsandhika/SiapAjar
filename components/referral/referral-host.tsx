"use client";

import { useEffect, useSyncExternalStore } from "react";
import { notif } from "@/lib/notif";
import { POLA_KODE } from "@/lib/referral-hitung";
import { useAuth } from "@/lib/supabase/auth-store";

const KUNCI = "siapajar:ref";
const SIMPAN_MAKS_MS = 14 * 24 * 60 * 60 * 1000;

function bacaKode(): string | null {
  try {
    const j = JSON.parse(localStorage.getItem(KUNCI) ?? "null") as { kode?: unknown; at?: unknown } | null;
    if (!j || typeof j.kode !== "string" || typeof j.at !== "number") return null;
    if (Date.now() - j.at > SIMPAN_MAKS_MS || !POLA_KODE.test(j.kode)) return null;
    return j.kode;
  } catch {
    return null;
  }
}

/**
 * Menangkap kode undangan dari tautan (?ref=KODE), menyimpannya sementara di browser, lalu
 * mencatatnya ke akun begitu pengunjung login (daftar baru lewat Google maupun email).
 * Tidak menampilkan apa pun selain satu toast saat kode berhasil dipakai.
 */
export function ReferralHost() {
  const auth = useAuth();
  const masuk = auth.status === "in";

  useEffect(() => {
    try {
      const kode = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
      if (kode && POLA_KODE.test(kode)) localStorage.setItem(KUNCI, JSON.stringify({ kode, at: Date.now() }));
    } catch {
      // Penyimpanan browser dimatikan: undangan tidak bisa dibawa, abaikan.
    }
  }, []);

  useEffect(() => {
    if (!masuk) return;
    const kode = bacaKode();
    if (!kode) return;
    let batal = false;
    fetch("/api/referral/klaim", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kode }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { status?: string; diskon?: number } | null) => {
        if (!d) return; // gagal jaringan/server: coba lagi saat halaman berikutnya
        try {
          localStorage.removeItem(KUNCI);
        } catch {}
        if (!batal && d.status === "ok") {
          notif.sukses(
            d.diskon ? `Kode undangan dipakai. Anda mendapat diskon ${d.diskon}% untuk pembelian paket pertama.` : "Kode undangan dipakai.",
          );
        }
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [masuk]);

  return null;
}

const dengar = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/** Apakah browser ini membawa kode undangan yang masih berlaku? (false saat render di server) */
export function useAdaUndangan(): boolean {
  return useSyncExternalStore(dengar, () => bacaKode() !== null, () => false);
}
