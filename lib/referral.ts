import "server-only";
import { randomInt } from "node:crypto";
import type { Pengaturan } from "@/lib/admin-schemas";
import { ALFABET_KODE, hitungBonus, POLA_KODE, UMUR_KLAIM_MAKS_MS, type RincianBonus } from "@/lib/referral-hitung";
import { getPengaturan } from "@/lib/settings";
import { getAdminClient } from "@/lib/supabase/admin";

const buatKode = () => Array.from({ length: 8 }, () => ALFABET_KODE[randomInt(ALFABET_KODE.length)]).join("");

/** Kode undangan milik akun ini; dibuat saat pertama diminta. Null bila penyimpanan belum siap. */
export async function ambilAtauBuatKode(userId: string): Promise<string | null> {
  const db = getAdminClient();
  if (!db) return null;
  const ada = await db.from("referral_kode").select("kode").eq("user_id", userId).maybeSingle();
  if (ada.error) {
    console.warn("[referral] gagal membaca kode:", ada.error.message);
    return null;
  }
  if (ada.data) return (ada.data as { kode: string }).kode;
  for (let i = 0; i < 4; i++) {
    const kode = buatKode();
    const { error } = await db.from("referral_kode").insert({ user_id: userId, kode });
    if (!error) return kode;
    if (error.code === "23505") {
      // Bentrok: kode sudah dipakai, atau akun ini keburu membuatnya di permintaan lain.
      const lagi = await db.from("referral_kode").select("kode").eq("user_id", userId).maybeSingle();
      if (lagi.data) return (lagi.data as { kode: string }).kode;
      continue;
    }
    console.warn("[referral] gagal membuat kode:", error.message);
    return null;
  }
  return null;
}

export type StatusKlaim = "ok" | "nonaktif" | "kode_salah" | "diri_sendiri" | "sudah_ada" | "akun_lama" | "galat";

/** Catat bahwa `userId` mendaftar lewat kode `kode`. Bonus baru berlaku setelah soal pertamanya selesai. */
export async function klaimReferral(userId: string, kode: string): Promise<StatusKlaim> {
  const p = await getPengaturan();
  if (!p.referralAktif) return "nonaktif";
  const db = getAdminClient();
  if (!db) return "galat";
  if (!POLA_KODE.test(kode)) return "kode_salah";

  const pemilik = await db.from("referral_kode").select("user_id").eq("kode", kode).maybeSingle();
  if (pemilik.error) return "galat";
  if (!pemilik.data) return "kode_salah";
  const pengundangId = (pemilik.data as { user_id: string }).user_id;
  if (pengundangId === userId) return "diri_sendiri";

  const akun = await db.auth.admin.getUserById(userId);
  const dibuat = akun.data.user?.created_at ? Date.parse(akun.data.user.created_at) : NaN;
  if (akun.error || Number.isNaN(dibuat)) return "galat";
  if (Date.now() - dibuat > UMUR_KLAIM_MAKS_MS) return "akun_lama";

  const { error } = await db.from("referral").insert({ pengundang_id: pengundangId, diundang_id: userId, kode });
  if (error) return error.code === "23505" ? "sudah_ada" : "galat";
  return "ok";
}

/**
 * Dipanggil setelah akun berhasil membuat soal. Bila akun ini diundang dan bonusnya belum
 * diaktifkan, aktifkan sekarang. Tidak pernah melempar galat: pembuatan soal tidak boleh terganggu.
 */
export async function aktifkanReferralBila(userId: string): Promise<void> {
  try {
    const db = getAdminClient();
    if (!db) return;
    const p = await getPengaturan();
    if (!p.referralAktif) return;
    await db
      .from("referral")
      .update({ diberi_at: new Date().toISOString() })
      .eq("diundang_id", userId)
      .is("diberi_at", null);
  } catch (e) {
    console.warn("[referral] gagal mengaktifkan:", e instanceof Error ? e.message : e);
  }
}

/** Bonus kuota akun ini saat ini. Gagal membaca = 0 (guru tidak boleh terkunci karena gangguan). */
export async function bonusUntuk(userId: string, p: Pengaturan): Promise<RincianBonus> {
  const nol = hitungBonus(0, false, { ...p, referralAktif: false });
  if (!p.referralAktif) return nol;
  const db = getAdminClient();
  if (!db) return nol;
  try {
    const [teman, diundang] = await Promise.all([
      db
        .from("referral")
        .select("id", { count: "exact", head: true })
        .eq("pengundang_id", userId)
        .not("diberi_at", "is", null),
      db
        .from("referral")
        .select("id", { count: "exact", head: true })
        .eq("diundang_id", userId)
        .not("diberi_at", "is", null),
    ]);
    if (teman.error || diundang.error) return nol;
    return hitungBonus(teman.count ?? 0, (diundang.count ?? 0) > 0, p);
  } catch {
    return nol;
  }
}

export type RingkasanReferral = {
  kode: string;
  /** Teman yang sudah mendaftar lewat kode ini. */
  bergabung: number;
  /** Di antaranya yang sudah membuat soal pertama (menghasilkan bonus). */
  temanAktif: number;
  bonus: RincianBonus;
  diundang: boolean;
};

export async function ringkasanReferral(userId: string, p: Pengaturan): Promise<RingkasanReferral | null> {
  const db = getAdminClient();
  if (!db) return null;
  const kode = await ambilAtauBuatKode(userId);
  if (!kode) return null;
  const [semua, saya] = await Promise.all([
    db.from("referral").select("diberi_at").eq("pengundang_id", userId).limit(1000),
    db.from("referral").select("diberi_at").eq("diundang_id", userId).maybeSingle(),
  ]);
  if (semua.error || saya.error) return null;
  const baris = (semua.data ?? []) as { diberi_at: string | null }[];
  const aktif = baris.filter((r) => r.diberi_at).length;
  const diundangAktif = !!(saya.data as { diberi_at: string | null } | null)?.diberi_at;
  return {
    kode,
    bergabung: baris.length,
    temanAktif: aktif,
    bonus: hitungBonus(aktif, diundangAktif, p),
    diundang: !!saya.data,
  };
}
