"use client";

import { useCallback, useEffect, useState } from "react";
import { makeSoalOutputSchema, soalInputSchema, type SoalInput, type SoalOutput } from "@/lib/schemas";
import { getBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-store";

export type RingkasanRiwayat = {
  id: string;
  judul: string;
  mapel: string;
  jenjang: string;
  kelas: string;
  topik: string;
  jumlah: number;
  created_at: string;
};

const KOLOM = "id,judul,mapel,jenjang,kelas,topik,jumlah,created_at";

/** Daftar riwayat milik pengguna yang login (RLS membatasi ke baris sendiri). `null` = gagal membaca. */
export async function daftarRiwayat(limit = 30): Promise<RingkasanRiwayat[] | null> {
  const supabase = getBrowserClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("soal_tersimpan")
    .select(KOLOM)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return null;
  return data as RingkasanRiwayat[];
}

export type HasilBuka =
  | { status: "ok"; input: SoalInput; hasil: SoalOutput }
  | { status: "tidak-ada" }
  | { status: "galat" };

export async function bukaRiwayat(id: string): Promise<HasilBuka> {
  const supabase = getBrowserClient();
  if (!supabase) return { status: "galat" };
  const { data, error } = await supabase
    .from("soal_tersimpan")
    .select("input,hasil")
    .eq("id", id)
    .maybeSingle();
  if (error) return { status: error.code === "22P02" ? "tidak-ada" : "galat" };
  if (!data) return { status: "tidak-ada" };
  // Validasi ulang: skema bisa berubah sejak soal disimpan.
  const input = soalInputSchema.safeParse(data.input);
  if (!input.success) return { status: "galat" };
  const hasil = makeSoalOutputSchema(input.data).safeParse(data.hasil);
  if (!hasil.success) return { status: "galat" };
  return { status: "ok", input: input.data, hasil: hasil.data };
}

export async function hapusRiwayat(id: string): Promise<boolean> {
  const supabase = getBrowserClient();
  if (!supabase) return false;
  const { data, error } = await supabase.from("soal_tersimpan").delete().eq("id", id).select("id");
  return !error && (data?.length ?? 0) > 0;
}

export type StateRiwayat =
  | { status: "loading" }
  | { status: "tamu" }
  | { status: "galat" }
  | { status: "ok"; items: RingkasanRiwayat[] };

/** Muat riwayat untuk pengguna yang sedang login. `hapus` langsung memperbarui daftar. */
export function useRiwayat(limit = 30) {
  const auth = useAuth();
  const [hasil, setHasil] = useState<
    { status: "galat" } | { status: "ok"; items: RingkasanRiwayat[] } | null
  >(null);

  const masuk = auth.status === "in";
  useEffect(() => {
    if (!masuk) return;
    let batal = false;
    void daftarRiwayat(limit).then((items) => {
      if (!batal) setHasil(items ? { status: "ok", items } : { status: "galat" });
    });
    return () => {
      batal = true;
    };
  }, [masuk, limit]);

  const hapus = useCallback(async (id: string) => {
    const ok = await hapusRiwayat(id);
    if (ok) {
      setHasil((s) => (s?.status === "ok" ? { status: "ok", items: s.items.filter((x) => x.id !== id) } : s));
    }
    return ok;
  }, []);

  const state: StateRiwayat =
    auth.status === "out" ? { status: "tamu" } : !masuk || !hasil ? { status: "loading" } : hasil;
  return { state, hapus };
}

const fmtTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });
const fmtJam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false });

/** "Hari ini 14.05", "Kemarin 09.30", atau "12 Des 2026". */
export function formatWaktu(iso: string, sekarang = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hariIni = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate());
  const hariD = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const selisih = Math.round((hariIni.getTime() - hariD.getTime()) / 86_400_000);
  const jam = fmtJam.format(d).replace(":", ".");
  if (selisih === 0) return `Hari ini ${jam}`;
  if (selisih === 1) return `Kemarin ${jam}`;
  return fmtTanggal.format(d);
}

/** Simpan isi soal yang sudah diedit/diganti ke riwayat. Gagal = false (tampilkan peringatan ke guru). */
export async function perbaruiRiwayat(id: string, hasil: SoalOutput): Promise<boolean> {
  try {
    const res = await fetch(`/api/riwayat/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ hasil }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
