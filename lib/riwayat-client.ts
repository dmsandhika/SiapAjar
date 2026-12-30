"use client";

import { useCallback, useEffect, useState } from "react";
import { makeSoalOutputSchema, soalInputSchema, type SoalInput, type SoalOutput } from "@/lib/schemas";
import { bentukLkpdDokumen, type LkpdDokumen } from "@/lib/lkpd/schemas";
import { usulanDari } from "@/lib/rpm/edit";
import { bentukRpmDokumen, rpmInputSchema, type RpmDokumen, type RpmInput } from "@/lib/rpm/schemas";
import { getBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/lib/supabase/auth-store";

export type JenisRiwayat = "soal" | "rpm";

export type RingkasanRiwayat = {
  id: string;
  jenis: JenisRiwayat;
  judul: string;
  mapel: string;
  jenjang: string;
  kelas: string;
  topik: string;
  jumlah: number;
  created_at: string;
};

const KOLOM = "id,judul,mapel,jenjang,kelas,topik,jumlah,created_at";

const TABEL: Record<JenisRiwayat, string> = { soal: "soal_tersimpan", rpm: "rpm_tersimpan" };

/**
 * Daftar riwayat milik pengguna yang login (RLS membatasi ke baris sendiri): soal dan RPM, terbaru dulu.
 * `null` = gagal membaca soal. RPM yang gagal dibaca (mis. tabel belum dibuat) dianggap kosong supaya soal tetap tampil.
 */
export async function daftarRiwayat(limit = 30): Promise<RingkasanRiwayat[] | null> {
  const supabase = getBrowserClient();
  if (!supabase) return null;
  const ambil = (jenis: JenisRiwayat) =>
    supabase.from(TABEL[jenis]).select(KOLOM).order("created_at", { ascending: false }).limit(limit);
  const [soal, rpm] = await Promise.all([ambil("soal"), ambil("rpm")]);
  if (soal.error) return null;
  const a = (soal.data as Omit<RingkasanRiwayat, "jenis">[]).map((r) => ({ ...r, jenis: "soal" as const }));
  const b = rpm.error ? [] : (rpm.data as Omit<RingkasanRiwayat, "jenis">[]).map((r) => ({ ...r, jenis: "rpm" as const }));
  return [...a, ...b].sort((x, y) => (x.created_at < y.created_at ? 1 : -1)).slice(0, limit);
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

export type HasilBukaRpm =
  | { status: "ok"; input: RpmInput; hasil: RpmDokumen }
  | { status: "tidak-ada" }
  | { status: "galat" };

export async function bukaRiwayatRpm(id: string): Promise<HasilBukaRpm> {
  const supabase = getBrowserClient();
  if (!supabase) return { status: "galat" };
  const { data, error } = await supabase.from("rpm_tersimpan").select("input,hasil").eq("id", id).maybeSingle();
  if (error) return { status: error.code === "22P02" ? "tidak-ada" : "galat" };
  if (!data) return { status: "tidak-ada" };
  const input = rpmInputSchema.safeParse(data.input);
  if (!input.success || !bentukRpmDokumen(data.hasil)) return { status: "galat" };
  return { status: "ok", input: input.data, hasil: data.hasil };
}

export async function hapusRiwayat(id: string, jenis: JenisRiwayat = "soal"): Promise<boolean> {
  const supabase = getBrowserClient();
  if (!supabase) return false;
  const { data, error } = await supabase.from(TABEL[jenis]).delete().eq("id", id).select("id");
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

  const hapus = useCallback(async (item: Pick<RingkasanRiwayat, "id" | "jenis">) => {
    const { id } = item;
    const ok = await hapusRiwayat(id, item.jenis);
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

/** Simpan RPM yang sudah diedit ke riwayat. Server hanya mengambil kolom teks yang boleh diubah. Gagal = false. */
export async function perbaruiRiwayatRpm(id: string, hasil: RpmDokumen): Promise<boolean> {
  try {
    const res = await fetch(`/api/riwayat/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jenis: "rpm", hasil: usulanDari(hasil) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** LKPD yang tersimpan untuk satu RPM di Riwayat. Gagal membaca (mis. tabel belum dibuat) dianggap belum ada. */
export async function bacaLkpdTersimpan(rpmId: string): Promise<LkpdDokumen[]> {
  const supabase = getBrowserClient();
  if (!supabase) return [];
  const { data, error } = await supabase.from("lkpd_tersimpan").select("hasil").eq("rpm_id", rpmId);
  if (error || !data) return [];
  return data.map((r) => r.hasil).filter(bentukLkpdDokumen).sort((a, b) => a.identitas.pertemuan - b.identitas.pertemuan);
}
