import "server-only";
import { berlaku, hitungBerakhir, pilihAktif, type IdDurasi, type Langganan, type SumberLangganan } from "@/lib/langganan-hitung";
import type { LanggananAdmin, StatusLangganan } from "@/lib/langganan-schemas";
import { getPaketLengkap } from "@/lib/paket";
import { PAKET_AWAL, type Paket } from "@/lib/paket-schemas";
import { getAdminClient } from "@/lib/supabase/admin";

type Row = {
  id: string; user_id: string; paket_id: string; mulai: string; berakhir: string | null;
  sumber: SumberLangganan; catatan: string; dicabut_at: string | null;
};
const dariRow = (r: Row): Langganan => ({
  id: r.id, paketId: r.paket_id, mulai: r.mulai, berakhir: r.berakhir, sumber: r.sumber, catatan: r.catatan, dicabutAt: r.dicabut_at,
});

/** Riwayat langganan satu pengguna (terbaru dulu) untuk panel admin. tabelSiap=false bila SQL belum dijalankan. */
export async function riwayatLangganan(userId: string): Promise<{ tabelSiap: boolean; riwayat: LanggananAdmin[] }> {
  const db = getAdminClient();
  if (!db) return { tabelSiap: false, riwayat: [] };
  const { data, error } = await db.from("langganan").select("*").eq("user_id", userId).order("mulai", { ascending: false }).limit(50);
  if (error || !data) return { tabelSiap: false, riwayat: [] };
  const { paket } = await getPaketLengkap();
  const nama = new Map(paket.map((p) => [p.id, p.nama]));
  const urutan = new Map(paket.map((p) => [p.id, p.urutan]));
  const rows = (data as Row[]).map(dariRow);
  const aktifId = pilihAktif(rows, (id) => urutan.get(id))?.id;
  return {
    tabelSiap: true,
    riwayat: rows.map((l) => {
      const status: StatusLangganan = l.dicabutAt ? "dicabut" : !berlaku(l) ? "berakhir" : l.id === aktifId ? "dipakai" : "berlaku";
      return { ...l, paketNama: nama.get(l.paketId) ?? l.paketId, status };
    }),
  };
}

/** Paket aktif banyak pengguna sekaligus (untuk daftar pengguna). Pengguna tanpa langganan aktif tidak muncul. */
export async function paketAktifBanyak(userIds: string[]): Promise<Map<string, { id: string; nama: string; berakhir: string | null; kuotaSoal: number; bolehReferral: boolean }>> {
  const hasil = new Map<string, { id: string; nama: string; berakhir: string | null; kuotaSoal: number; bolehReferral: boolean }>();
  const db = getAdminClient();
  if (!db || !userIds.length) return hasil;
  const { data, error } = await db.from("langganan").select("*").in("user_id", userIds).is("dicabut_at", null);
  if (error || !data) return hasil;
  const { paket } = await getPaketLengkap();
  const info = new Map(paket.map((p) => [p.id, p]));
  const perUser = new Map<string, Langganan[]>();
  for (const r of data as Row[]) perUser.set(r.user_id, [...(perUser.get(r.user_id) ?? []), dariRow(r)]);
  for (const [uid, rows] of perUser) {
    const a = pilihAktif(rows, (id) => info.get(id)?.urutan);
    if (a) hasil.set(uid, { id: a.paketId, nama: info.get(a.paketId)?.nama ?? a.paketId, berakhir: a.berakhir, kuotaSoal: info.get(a.paketId)?.kuotaSoal ?? 0, bolehReferral: info.get(a.paketId)?.bolehReferral ?? false });
  }
  return hasil;
}

export async function beriPaket(
  userId: string,
  paketId: string,
  durasi: IdDurasi,
  catatan: string,
  adminId: string,
): Promise<{ ok: true; paketNama: string } | { ok: false; error: string; status?: number }> {
  const db = getAdminClient();
  if (!db) return { ok: false, error: "Supabase belum dikonfigurasi." };
  const { paket, tabelSiap } = await getPaketLengkap(true);
  if (!tabelSiap) return { ok: false, error: "Tabel paket belum ada. Jalankan SQL paket dan langganan di Supabase dulu." };
  const p = paket.find((x) => x.id === paketId);
  if (!p) return { ok: false, error: "Paket tidak ditemukan.", status: 404 };
  if (p.bawaan) return { ok: false, error: "Paket bawaan dipakai otomatis oleh akun tanpa langganan. Pilih paket lain." };
  const { error } = await db.from("langganan").insert({
    user_id: userId,
    paket_id: paketId,
    mulai: new Date().toISOString(),
    berakhir: hitungBerakhir(durasi),
    sumber: "admin",
    catatan,
    dibuat_oleh: adminId,
  });
  if (error) {
    console.warn("[langganan] gagal memberi paket:", error.message);
    return { ok: false, error: "Gagal memberi paket. Pastikan SQL langganan sudah dijalankan di Supabase." };
  }
  return { ok: true, paketNama: p.nama };
}

export async function cabutLangganan(userId: string, langgananId: string): Promise<{ ok: true; paketId: string } | { ok: false; error: string; status?: number }> {
  const db = getAdminClient();
  if (!db) return { ok: false, error: "Supabase belum dikonfigurasi." };
  const { data, error } = await db.from("langganan").select("*").eq("id", langgananId).eq("user_id", userId).maybeSingle();
  if (error) return { ok: false, error: "Gagal membaca langganan." };
  const row = data as Row | null;
  if (!row) return { ok: false, error: "Langganan tidak ditemukan.", status: 404 };
  if (!berlaku(dariRow(row))) return { ok: false, error: "Langganan ini sudah tidak berlaku." };
  const { error: e2 } = await db.from("langganan").update({ dicabut_at: new Date().toISOString() }).eq("id", langgananId).eq("user_id", userId);
  if (e2) return { ok: false, error: "Gagal mencabut langganan." };
  return { ok: true, paketId: row.paket_id };
}

/** Paket yang berlaku untuk pengguna: langganan aktif tertinggi, atau paket bawaan. Gagal membaca = paket bawaan. */
export async function paketUntukUser(userId: string): Promise<Paket> {
  const { paket } = await getPaketLengkap();
  const bawaan = paket.find((p) => p.bawaan) ?? PAKET_AWAL[0];
  const db = getAdminClient();
  if (!db) return bawaan;
  const { data, error } = await db.from("langganan").select("*").eq("user_id", userId).is("dicabut_at", null);
  if (error || !data) return bawaan;
  const aktif = pilihAktif((data as Row[]).map(dariRow), (id) => paket.find((p) => p.id === id)?.urutan);
  return (aktif && paket.find((p) => p.id === aktif.paketId)) || bawaan;
}

/** Langganan berbayar dari satu pesanan. Aman dipanggil berulang: pesanan_id unik, jadi tidak pernah ganda. */
export async function aktifkanDariPesanan(p: { pesananId: string; userId: string; paketId: string; hari: number }): Promise<{ ok: true; baru: boolean } | { ok: false }> {
  const db = getAdminClient();
  if (!db) return { ok: false };
  // Membeli paket yang sama saat masih berlaku = perpanjangan: mulai setelah yang sekarang berakhir.
  const { data: ada, error: e0 } = await db.from("langganan").select("*").eq("user_id", p.userId).is("dicabut_at", null);
  if (e0) return { ok: false };
  const sekarang = Date.now();
  let mulai = sekarang;
  for (const r of (ada ?? []) as Row[]) {
    if (r.paket_id !== p.paketId || r.berakhir === null) continue;
    mulai = Math.max(mulai, Date.parse(r.berakhir));
  }
  const { error } = await db.from("langganan").insert({
    user_id: p.userId,
    paket_id: p.paketId,
    mulai: new Date(mulai).toISOString(),
    berakhir: new Date(mulai + p.hari * 86_400_000).toISOString(),
    sumber: "bayar",
    catatan: `Pesanan ${p.pesananId}`,
    pesanan_id: p.pesananId,
  });
  if (error) {
    if (error.code === "23505") return { ok: true, baru: false };
    console.warn("[langganan] gagal mengaktifkan pesanan:", error.message);
    return { ok: false };
  }
  return { ok: true, baru: true };
}

/** Paket berbayar yang sedang berlaku untuk pengguna (untuk halaman Paket), atau null. */
export async function langgananAktifUser(userId: string): Promise<{ paketId: string; paketNama: string; berakhir: string | null } | null> {
  const db = getAdminClient();
  if (!db) return null;
  const { paket } = await getPaketLengkap();
  const { data, error } = await db.from("langganan").select("*").eq("user_id", userId).is("dicabut_at", null);
  if (error || !data) return null;
  const a = pilihAktif((data as Row[]).map(dariRow), (id) => paket.find((p) => p.id === id)?.urutan);
  return a ? { paketId: a.paketId, paketNama: paket.find((p) => p.id === a.paketId)?.nama ?? a.paketId, berakhir: a.berakhir } : null;
}
