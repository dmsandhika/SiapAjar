import type { SupabaseClient } from "@supabase/supabase-js";

// Profil kop yang tersimpan: di akun (tabel kop_tersimpan) bila sudah masuk, di browser ini bila belum.
// Tamu: localStorage saja, tidak dikirim ke server.

export type Kop = { sekolah: string; guru: string; nip: string; kepsek: string };
export type KopTersimpan = Kop & { id: string; dipakai: string };

/** Batas bawaan selama beta (penagihan mati); saat penagihan nyala batasnya mengikuti paket (lihat useHak). */
export const KOP_MAKS = 10;

const KEY_V2 = "siapajar:kop:v2";
const KEY_V1 = "siapajar:kop:v1"; // satu kop tunggal, dipindah menjadi profil pertama

const str = (v: unknown) => (typeof v === "string" ? v : "");
const dariBaris = (j: Record<string, unknown>, id: string): KopTersimpan => ({
  id,
  sekolah: str(j.sekolah),
  guru: str(j.guru),
  nip: str(j.nip),
  kepsek: str(j.kepsek),
  dipakai: str(j.dipakai) || new Date(0).toISOString(),
});

const urut = (d: KopTersimpan[]) => [...d].sort((a, b) => b.dipakai.localeCompare(a.dipakai));
const idBaru = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// --- browser ini (tamu) -----------------------------------------------------------------------

export function muatLokal(): KopTersimpan[] {
  if (typeof window === "undefined") return [];
  try {
    const v2 = JSON.parse(localStorage.getItem(KEY_V2) ?? "null");
    if (Array.isArray(v2)) {
      return urut(
        v2
          .filter((j): j is Record<string, unknown> => !!j && typeof j === "object")
          .map((j) => dariBaris(j, str(j.id) || idBaru())),
      );
    }
    const v1 = JSON.parse(localStorage.getItem(KEY_V1) ?? "null");
    if (v1 && typeof v1 === "object" && str(v1.sekolah).trim()) {
      return [{ ...dariBaris(v1, idBaru()), dipakai: new Date().toISOString() }];
    }
  } catch {
    /* data rusak: anggap kosong */
  }
  return [];
}

function tulisLokal(daftar: KopTersimpan[]) {
  try {
    localStorage.setItem(KEY_V2, JSON.stringify(daftar));
    localStorage.removeItem(KEY_V1);
  } catch {
    /* penyimpanan penuh / diblokir: abaikan */
  }
}

// --- akun (Supabase) --------------------------------------------------------------------------

const KOLOM = "id, sekolah, guru, nip, kepsek, dipakai_at";
type Baris = { id: string; sekolah: string; guru: string; nip: string; kepsek: string; dipakai_at: string };
const dariAkun = (r: Baris): KopTersimpan => ({ ...r, dipakai: r.dipakai_at });

/**
 * Daftar profil. Sudah masuk: dari akun; bila tabelnya belum ada atau gagal dibaca, memakai daftar di browser ini.
 * `dariAkun` memberi tahu pemanggil apakah daftar ini benar-benar berasal dari akun.
 */
export async function muatDaftar(
  supabase: SupabaseClient | null,
  userId: string | null,
): Promise<{ daftar: KopTersimpan[]; dariAkun: boolean }> {
  if (!supabase || !userId) return { daftar: muatLokal(), dariAkun: false };
  const { data, error } = await supabase
    .from("kop_tersimpan")
    .select(KOLOM)
    .order("dipakai_at", { ascending: false })
    .limit(KOP_MAKS + 10);
  if (error || !data) return { daftar: muatLokal(), dariAkun: false };
  return { daftar: (data as Baris[]).map(dariAkun), dariAkun: true };
}

export type HasilSimpan = { ok: true; daftar: KopTersimpan[] } | { ok: false; galat: string };

/** Menyimpan kop: memperbarui profil `id` bila ada, kalau tidak membuat profil baru. */
export async function simpanKop(
  supabase: SupabaseClient | null,
  userId: string | null,
  kop: Kop,
  id: string | null,
  daftar: KopTersimpan[],
  dariAkunSaatIni: boolean,
  maks: number = KOP_MAKS,
): Promise<HasilSimpan> {
  const sekarang = new Date().toISOString();
  const ada = id ? daftar.find((k) => k.id === id) : undefined;
  if (!ada && daftar.length >= maks) {
    return { ok: false, galat: `Batas ${maks} profil kop tercapai. Hapus salah satu dulu.` };
  }

  if (supabase && userId && dariAkunSaatIni) {
    if (ada) {
      const { error } = await supabase.from("kop_tersimpan").update({ ...kop, dipakai_at: sekarang }).eq("id", ada.id);
      if (error) return { ok: false, galat: "Profil belum tersimpan di akun." };
      return { ok: true, daftar: urut(daftar.map((k) => (k.id === ada.id ? { ...k, ...kop, dipakai: sekarang } : k))) };
    }
    const { data, error } = await supabase
      .from("kop_tersimpan")
      .insert({ user_id: userId, ...kop, dipakai_at: sekarang })
      .select(KOLOM)
      .single();
    if (error || !data) return { ok: false, galat: "Profil belum tersimpan di akun." };
    return { ok: true, daftar: urut([dariAkun(data as Baris), ...daftar]) };
  }

  // Tamu (atau akun yang tabelnya belum siap): simpan di browser ini.
  const berikut = ada
    ? daftar.map((k) => (k.id === ada.id ? { ...k, ...kop, dipakai: sekarang } : k))
    : [{ id: idBaru(), ...kop, dipakai: sekarang }, ...daftar];
  const hasil = urut(berikut);
  tulisLokal(hasil);
  return { ok: true, daftar: hasil };
}

export async function hapusKop(
  supabase: SupabaseClient | null,
  userId: string | null,
  id: string,
  daftar: KopTersimpan[],
  dariAkunSaatIni: boolean,
): Promise<HasilSimpan> {
  if (supabase && userId && dariAkunSaatIni) {
    const { error } = await supabase.from("kop_tersimpan").delete().eq("id", id);
    if (error) return { ok: false, galat: "Profil belum terhapus. Coba lagi." };
    return { ok: true, daftar: daftar.filter((k) => k.id !== id) };
  }
  const sisa = daftar.filter((k) => k.id !== id);
  tulisLokal(sisa);
  return { ok: true, daftar: sisa };
}
