import "server-only";
import { DEFAULT_PENGATURAN, type Pengaturan } from "@/lib/admin-schemas";
import { getAdminClient } from "@/lib/supabase/admin";

// Cache di memori proses selama 30 dtk supaya generator soal tidak menunggu
// database tiap permintaan. Di serverless tiap instance punya cache sendiri,
// jadi perubahan dari panel admin berlaku paling lama sekitar setengah menit.
const TTL_MS = 30_000;
// Disimpan di globalThis: tiap route handler bisa memuat salinan modul sendiri,
// sedangkan perubahan dari panel admin harus terlihat oleh /api/soal dan /api/pengaturan.
type Cache = { at: number; value: Pengaturan } | null;
// `ver` naik tiap pengaturan disimpan: bacaan yang sudah berjalan sebelum penyimpanan tidak boleh
// menimpa cache dengan nilai lama setelah penyimpanan selesai.
const g = globalThis as unknown as { __siapajarPengaturan?: { c: Cache; ver?: number } };
const holder = (g.__siapajarPengaturan ??= { c: null, ver: 0 });

type Row = {
  kuota_tamu: number;
  kuota_login: number;
  banner_aktif: boolean;
  banner_teks: string;
  pendaftaran_dibuka: boolean;
  // Kolom penagihan ada setelah migrasi 20261220; sebelum itu mati.
  penagihan_aktif?: boolean;
  // Kolom referral ada setelah migrasi 20261214; sebelum itu pakai bawaan.
  referral_aktif?: boolean;
  bonus_pengundang?: number;
  diskon_diundang?: number;
  bonus_maks?: number;
};

const fromRow = (r: Row): Pengaturan => ({
  kuotaTamu: r.kuota_tamu,
  kuotaLogin: r.kuota_login,
  bannerAktif: r.banner_aktif,
  bannerTeks: r.banner_teks,
  pendaftaranDibuka: r.pendaftaran_dibuka,
  penagihanAktif: r.penagihan_aktif ?? DEFAULT_PENGATURAN.penagihanAktif,
  referralAktif: r.referral_aktif ?? DEFAULT_PENGATURAN.referralAktif,
  bonusPengundang: r.bonus_pengundang ?? DEFAULT_PENGATURAN.bonusPengundang,
  diskonDiundang: r.diskon_diundang ?? DEFAULT_PENGATURAN.diskonDiundang,
  bonusMaks: r.bonus_maks ?? DEFAULT_PENGATURAN.bonusMaks,
});

/** Pengaturan aktif. Bila database tidak terjangkau, pakai cache terakhir atau bawaan. */
export async function getPengaturan(): Promise<Pengaturan> {
  if (holder.c && Date.now() - holder.c.at < TTL_MS) return holder.c.value;
  const ver = holder.ver ?? 0;
  const admin = getAdminClient();
  // Belum ada secret key (panel admin belum dipasang): pertahankan batas lama 10 per IP,
  // karena tamu belum punya jalan untuk login demi kuota lebih besar.
  if (!admin) return { ...DEFAULT_PENGATURAN, kuotaTamu: 10, referralAktif: false };
  try {
    const { data, error } = await admin.from("app_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw new Error(error.message);
    const value = data ? fromRow(data as unknown as Row) : DEFAULT_PENGATURAN;
    if ((holder.ver ?? 0) === ver) holder.c = { at: Date.now(), value };
    return value;
  } catch (e) {
    console.warn("[settings] gagal membaca:", e instanceof Error ? e.message : e);
    return holder.c?.value ?? DEFAULT_PENGATURAN;
  }
}

export async function simpanPengaturan(p: Pengaturan, adminId: string): Promise<void> {
  const admin = getAdminClient();
  if (!admin) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await admin.from("app_settings").upsert({
    id: 1,
    kuota_tamu: p.kuotaTamu,
    kuota_login: p.kuotaLogin,
    banner_aktif: p.bannerAktif,
    banner_teks: p.bannerTeks,
    pendaftaran_dibuka: p.pendaftaranDibuka,
    penagihan_aktif: p.penagihanAktif,
    referral_aktif: p.referralAktif,
    bonus_pengundang: p.bonusPengundang,
    diskon_diundang: p.diskonDiundang,
    bonus_maks: p.bonusMaks,
    updated_at: new Date().toISOString(),
    updated_by: adminId,
  });
  if (error) throw new Error(error.message);
  holder.ver = (holder.ver ?? 0) + 1;
  holder.c = { at: Date.now(), value: p };
}
