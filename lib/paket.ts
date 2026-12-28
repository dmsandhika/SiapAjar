import "server-only";
import { JUMLAH_MAX } from "@/lib/data/mapel";
import { getAdminClient } from "@/lib/supabase/admin";
import { PAKET_AWAL, type Paket, type PaketInput } from "@/lib/paket-schemas";

// Paket dibaca dari tabel `paket` (cache 30 dtk). Bila tabelnya belum dibuat, dipakai PAKET_AWAL
// supaya aplikasi tetap jalan; panel admin memberi tahu bahwa SQL-nya belum dijalankan.

type Row = {
  id: string; nama: string; deskripsi: string; urutan: number; aktif: boolean; bawaan: boolean;
  harga_bulan: number; harga_semester: number; kuota_soal: number; kuota_rpm: number; maks_soal?: number;
  boleh_pdf: boolean; boleh_paket_ab: boolean; maks_kop: number; footer_merek: boolean; boleh_referral?: boolean; keunggulan: unknown;
};

const dariRow = (r: Row): Paket => ({
  id: r.id, nama: r.nama, deskripsi: r.deskripsi, urutan: r.urutan, aktif: r.aktif, bawaan: r.bawaan,
  hargaBulan: r.harga_bulan, hargaSemester: r.harga_semester, kuotaSoal: r.kuota_soal, kuotaRpm: r.kuota_rpm, maksSoal: r.maks_soal ?? JUMLAH_MAX,
  bolehPdf: r.boleh_pdf, bolehPaketAb: r.boleh_paket_ab, maksKop: r.maks_kop, footerMerek: r.footer_merek, bolehReferral: r.boleh_referral ?? false,
  keunggulan: Array.isArray(r.keunggulan) ? r.keunggulan.filter((x): x is string => typeof x === "string") : [],
});

const keRow = (p: Paket) => ({
  id: p.id, nama: p.nama, deskripsi: p.deskripsi, urutan: p.urutan, aktif: p.aktif, bawaan: p.bawaan,
  harga_bulan: p.hargaBulan, harga_semester: p.hargaSemester, kuota_soal: p.kuotaSoal, kuota_rpm: p.kuotaRpm, maks_soal: p.maksSoal,
  boleh_pdf: p.bolehPdf, boleh_paket_ab: p.bolehPaketAb, maks_kop: p.maksKop, footer_merek: p.footerMerek, boleh_referral: p.bolehReferral,
  keunggulan: p.keunggulan, updated_at: new Date().toISOString(),
});

const TTL_MS = 30_000;
type Cache = { at: number; v: { paket: Paket[]; tabelSiap: boolean } } | null;
const g = globalThis as unknown as { __siapajarPaket?: { c: Cache } };
const holder = (g.__siapajarPaket ??= { c: null });

const urut = (d: Paket[]) => [...d].sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama));

/** Semua paket (termasuk yang nonaktif) dan apakah tabelnya sudah ada. */
export async function getPaketLengkap(segar = false): Promise<{ paket: Paket[]; tabelSiap: boolean }> {
  if (!segar && holder.c && Date.now() - holder.c.at < TTL_MS) return holder.c.v;
  const admin = getAdminClient();
  if (!admin) return { paket: PAKET_AWAL, tabelSiap: false };
  const { data, error } = await admin.from("paket").select("*").order("urutan", { ascending: true });
  if (error || !data) {
    console.warn("[paket] gagal membaca:", error?.message);
    return holder.c?.v ?? { paket: PAKET_AWAL, tabelSiap: false };
  }
  const v = data.length ? { paket: urut((data as Row[]).map(dariRow)), tabelSiap: true } : { paket: PAKET_AWAL, tabelSiap: true };
  holder.c = { at: Date.now(), v };
  return v;
}

/** Paket yang ditawarkan untuk dibeli (aktif, bukan paket bawaan). */
export async function getPaketDijual(): Promise<Paket[]> {
  return (await getPaketLengkap()).paket.filter((p) => p.aktif && !p.bawaan);
}

/** Paket untuk akun tanpa langganan. */
export async function getPaketBawaan(): Promise<Paket> {
  const { paket } = await getPaketLengkap();
  return paket.find((p) => p.bawaan) ?? PAKET_AWAL[0];
}

/** Menyimpan (menambah atau mengubah) satu paket. Aturan paket bawaan ditegakkan di sini. */
export async function simpanPaket(
  input: PaketInput,
  buatBaru: boolean,
): Promise<{ ok: true } | { ok: false; error: string; status?: number }> {
  const admin = getAdminClient();
  if (!admin) return { ok: false, error: "Supabase belum dikonfigurasi." };
  const { paket, tabelSiap } = await getPaketLengkap(true);
  if (!tabelSiap) return { ok: false, error: "Tabel paket belum ada. Jalankan SQL paket di Supabase dulu." };
  const ada = paket.find((p) => p.id === input.id);
  if (buatBaru && ada) return { ok: false, error: "ID paket itu sudah dipakai." };
  if (!buatBaru && !ada) return { ok: false, error: "Paket tidak ditemukan.", status: 404 };
  const bawaan = ada?.bawaan ?? false;
  const p: Paket = bawaan
    ? { ...input, bawaan: true, aktif: true, hargaBulan: 0, hargaSemester: 0 }
    : { ...input, bawaan: false };
  const { error } = await admin.from("paket").upsert(keRow(p));
  if (error) {
    console.warn("[paket] gagal menyimpan:", error.message);
    if (error.message.includes("maks_soal")) {
      return { ok: false, error: "Kolom batas soal belum ada. Jalankan SQL 20261224000000_maks_soal di Supabase dulu." };
    }
    return { ok: false, error: "Gagal menyimpan paket." };
  }
  holder.c = null;
  return { ok: true };
}

export async function hapusPaket(id: string): Promise<{ ok: true } | { ok: false; error: string; status?: number }> {
  const admin = getAdminClient();
  if (!admin) return { ok: false, error: "Supabase belum dikonfigurasi." };
  const { paket } = await getPaketLengkap(true);
  const p = paket.find((x) => x.id === id);
  if (!p) return { ok: false, error: "Paket tidak ditemukan.", status: 404 };
  if (p.bawaan) return { ok: false, error: "Paket bawaan untuk akun tanpa langganan tidak bisa dihapus." };
  const { error } = await admin.from("paket").delete().eq("id", id);
  if (error?.code === "23503") {
    return { ok: false, error: "Paket ini masih dipegang pengguna. Cabut langganannya dulu, atau matikan “Ditawarkan untuk dibeli” saja." };
  }
  if (error) {
    console.warn("[paket] gagal menghapus:", error.message);
    return { ok: false, error: "Gagal menghapus paket." };
  }
  holder.c = null;
  return { ok: true };
}
