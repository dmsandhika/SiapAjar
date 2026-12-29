import "server-only";
import { randomInt } from "node:crypto";
import type { Pengaturan } from "@/lib/admin-schemas";
import { ALFABET_KODE, hitungBonus, periksaKlaim, POLA_KODE, type RincianBonus } from "@/lib/referral-hitung";
import { paketUntukUser } from "@/lib/langganan";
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

export type StatusKlaim = "ok" | "tidak_berlaku" | "nonaktif" | "kode_salah" | "diri_sendiri" | "akun_lama" | "sudah_ada" | "galat";

/** Catat bahwa `userId` mendaftar lewat kode `kode`. Pengundang baru mendapat tambahan jatah setelah teman membuat soal pertamanya. */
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
  // Saling mengundang (A mengundang B, lalu B "mengundang" A) tidak dihitung.
  const balik = await db.from("referral").select("id").eq("pengundang_id", userId).eq("diundang_id", pengundangId).maybeSingle();
  if (balik.error) return "galat";
  if (balik.data) return "diri_sendiri";
  // Penagihan nyala: hanya kode milik pemegang paket yang mengizinkan referral yang berlaku.
  if (p.penagihanAktif && !(await paketUntukUser(pengundangId)).bolehReferral) return "tidak_berlaku";

  // Pemeriksaan penyalahgunaan (alias email yang sama, akun lama, pengundang kebanyakan teman). Gagal membaca = ditolak.
  try {
    const [diundang, pengundang, jumlah] = await Promise.all([
      db.auth.admin.getUserById(userId),
      db.auth.admin.getUserById(pengundangId),
      db.from("referral").select("id", { count: "exact", head: true }).eq("pengundang_id", pengundangId),
    ]);
    if (diundang.error || pengundang.error || jumlah.error) return "galat";
    const tolak = periksaKlaim({
      emailPengundang: pengundang.data.user?.email ?? "",
      emailDiundang: diundang.data.user?.email ?? "",
      dibuatDiundang: diundang.data.user?.created_at ?? null,
      jumlahUndangan: jumlah.count ?? 0,
    });
    if (tolak) return tolak;
  } catch (e) {
    console.warn("[referral] gagal memeriksa klaim:", e instanceof Error ? e.message : e);
    return "galat";
  }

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

/**
 * Tambahan jatah soal akun ini dari teman yang diundangnya. `boleh` = paketnya mengizinkan referral
 * (selalu true selama penagihan mati). Gagal membaca = 0 (guru tidak boleh terkunci karena gangguan).
 */
export async function bonusUntuk(userId: string, p: Pengaturan, boleh = true): Promise<RincianBonus> {
  const nol = hitungBonus(0, { ...p, referralAktif: false });
  if (!p.referralAktif || !boleh) return nol;
  const db = getAdminClient();
  if (!db) return nol;
  try {
    const teman = await db
      .from("referral")
      .select("id", { count: "exact", head: true })
      .eq("pengundang_id", userId)
      .not("diberi_at", "is", null);
    if (teman.error) return nol;
    return hitungBonus(teman.count ?? 0, p);
  } catch {
    return nol;
  }
}

/**
 * Diskon (persen) untuk pembelian pertama akun yang diundang, atau 0. Syarat: referral nyala, akun ini
 * tercatat diundang dan diskonnya belum terpakai, dan (saat penagihan nyala) pengundangnya masih
 * memegang paket yang mengizinkan referral. Gagal membaca = 0 (tanpa diskon, tidak pernah salah harga).
 */
export async function diskonUntuk(userId: string): Promise<number> {
  const p = await getPengaturan();
  if (!p.referralAktif || p.diskonDiundang <= 0) return 0;
  const db = getAdminClient();
  if (!db) return 0;
  try {
    const { data, error } = await db.from("referral").select("pengundang_id").eq("diundang_id", userId).is("diskon_dipakai_at", null).maybeSingle();
    if (error || !data) return 0;
    if (p.penagihanAktif && !(await paketUntukUser((data as { pengundang_id: string }).pengundang_id)).bolehReferral) return 0;
    return p.diskonDiundang;
  } catch {
    return 0;
  }
}

/** Diskon undangan akun ini sudah terpakai (pesanan berdiskonnya lunas). */
export async function tandaiDiskonDipakai(userId: string): Promise<void> {
  const db = getAdminClient();
  if (!db) return;
  const { error } = await db.from("referral").update({ diskon_dipakai_at: new Date().toISOString() }).eq("diundang_id", userId).is("diskon_dipakai_at", null);
  if (error) console.warn("[referral] gagal menandai diskon terpakai:", error.message);
}

export type RingkasanReferral = {
  kode: string;
  /** Teman yang sudah mendaftar lewat kode ini. */
  bergabung: number;
  /** Di antaranya yang sudah membuat soal pertama (menghasilkan tambahan jatah). */
  temanAktif: number;
  bonus: RincianBonus;
  /** Akun ini mendaftar lewat undangan teman. */
  diundang: boolean;
};

export async function ringkasanReferral(userId: string, p: Pengaturan): Promise<RingkasanReferral | null> {
  const db = getAdminClient();
  if (!db) return null;
  const kode = await ambilAtauBuatKode(userId);
  if (!kode) return null;
  const [semua, saya] = await Promise.all([
    db.from("referral").select("diberi_at").eq("pengundang_id", userId).limit(1000),
    db.from("referral").select("id").eq("diundang_id", userId).maybeSingle(),
  ]);
  if (semua.error || saya.error) return null;
  const baris = (semua.data ?? []) as { diberi_at: string | null }[];
  const aktif = baris.filter((r) => r.diberi_at).length;
  return { kode, bergabung: baris.length, temanAktif: aktif, bonus: hitungBonus(aktif, p), diundang: !!saya.data };
}
