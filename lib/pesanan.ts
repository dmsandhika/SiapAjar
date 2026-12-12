import "server-only";
import { randomBytes } from "node:crypto";
import { aktifkanDariPesanan } from "@/lib/langganan";
import { hargaDiskon } from "@/lib/referral-hitung";
import { diskonUntuk, tandaiDiskonDipakai } from "@/lib/referral";
import { bacaStatusMidtrans, buatTransaksiSnap, petakanStatus, type TransaksiMidtrans } from "@/lib/midtrans";
import { getKunciAktif, getKunciTandaTangan, getServerKeyMode } from "@/lib/pembayaran-kunci";
import { getPaketLengkap } from "@/lib/paket";
import type { ModeBayar } from "@/lib/pembayaran-schemas";
import { PERIODE_BELI, type PesananAdmin, type PesananPublik, type PeriodeBeli, type StatusPesanan } from "@/lib/pesanan-schemas";
import { getAdminClient } from "@/lib/supabase/admin";

type Row = {
  id: string; user_id: string; paket_id: string; periode: PeriodeBeli; jumlah: number; mode: ModeBayar;
  status: StatusPesanan; diskon_persen?: number; jumlah_asli?: number; snap_token: string; bayar_url: string; metode: string; dibuat: string; dibayar_at: string | null;
};

const publik = (r: Row, nama: Map<string, string>): PesananPublik => ({
  id: r.id,
  paketId: r.paket_id,
  paketNama: nama.get(r.paket_id) ?? r.paket_id,
  periode: r.periode,
  jumlah: r.jumlah,
  diskonPersen: r.diskon_persen ?? 0,
  jumlahAsli: r.jumlah_asli || r.jumlah,
  status: r.status,
  dibuat: r.dibuat,
  dibayarAt: r.dibayar_at,
  bayarUrl: r.status === "menunggu" && r.bayar_url ? r.bayar_url : null,
});

const namaPaket = async () => new Map((await getPaketLengkap()).paket.map((p) => [p.id, p.nama]));

type Galat = { ok: false; error: string; status: number };
const galat = (error: string, status = 400): Galat => ({ ok: false, error, status });

const PAKAI_ULANG_MS = 30 * 60_000;

/** Membuat pesanan dan transaksi Snap. Harga selalu dari tabel paket di server, bukan dari klien. */
export async function buatPesanan(
  userId: string,
  paketId: string,
  periode: PeriodeBeli,
  kembaliKe: (orderId: string) => string,
): Promise<{ ok: true; pesanan: PesananPublik; bayarUrl: string } | Galat> {
  const db = getAdminClient();
  if (!db) return galat("Supabase belum dikonfigurasi.", 503);
  const { paket, tabelSiap } = await getPaketLengkap(true);
  if (!tabelSiap) return galat("Pembayaran belum siap.", 503);
  const p = paket.find((x) => x.id === paketId);
  if (!p || !p.aktif || p.bawaan) return galat("Paket ini tidak dijual.", 404);
  const asli = periode === "bulan" ? p.hargaBulan : p.hargaSemester;
  if (asli <= 0) return galat("Periode ini belum dijual untuk paket tersebut.");
  // Diskon undangan (pembelian pertama akun yang diundang) dihitung di server; harga paket sendiri tidak berubah.
  const persen = await diskonUntuk(userId);
  const jumlah = persen > 0 ? Math.max(1, hargaDiskon(asli, persen)) : asli;
  const kunci = await getKunciAktif();
  if (!kunci.serverKey) return galat("Pembayaran belum siap. Coba lagi nanti.", 503);

  // Klik "Beli" berulang untuk paket yang sama memakai transaksi yang sama (belum dibayar, masih baru).
  const { data: lama } = await db
    .from("pesanan").select("*").eq("user_id", userId).eq("paket_id", paketId).eq("periode", periode)
    .eq("status", "menunggu").eq("mode", kunci.mode).order("dibuat", { ascending: false }).limit(1);
  const r0 = (lama as Row[] | null)?.[0];
  if (r0 && r0.bayar_url && r0.jumlah === jumlah && Date.now() - Date.parse(r0.dibuat) < PAKAI_ULANG_MS) {
    return { ok: true, pesanan: publik(r0, await namaPaket()), bayarUrl: r0.bayar_url };
  }

  const id = `SA-${randomBytes(10).toString("hex")}`;
  const label = PERIODE_BELI.find((x) => x.id === periode)?.label ?? periode;
  // Pesanan dicatat dulu: kalau tabelnya belum ada, tidak ada transaksi yatim di Midtrans.
  const baris = {
    id, user_id: userId, paket_id: paketId, periode, jumlah, mode: kunci.mode, status: "menunggu" as const, snap_token: "", bayar_url: "",
    ...(persen > 0 ? { diskon_persen: persen, jumlah_asli: asli } : {}),
  };
  const { error } = await db.from("pesanan").insert(baris);
  if (error) {
    console.warn("[pesanan] gagal menyimpan:", error.message);
    return galat("Gagal menyimpan pesanan. Pastikan SQL pesanan sudah dijalankan di Supabase.", 500);
  }
  const snap = await buatTransaksiSnap(kunci.mode, kunci.serverKey, {
    orderId: id,
    jumlah,
    itemId: `${paketId}-${periode}`,
    itemNama: `SiapAjar ${p.nama} ${label}${persen > 0 ? ` diskon ${persen}%` : ""}`,
    kembaliKe: kembaliKe(id),
  });
  if (!snap.ok) {
    await db.from("pesanan").update({ status: "gagal" }).eq("id", id);
    return galat(snap.error, 502);
  }
  const { error: e2 } = await db.from("pesanan").update({ snap_token: snap.token, bayar_url: snap.redirectUrl }).eq("id", id);
  if (e2) console.warn("[pesanan] gagal menyimpan alamat bayar:", e2.message);
  const row: Row = { ...baris, snap_token: snap.token, bayar_url: snap.redirectUrl, metode: "", dibuat: new Date().toISOString(), dibayar_at: null };
  return { ok: true, pesanan: publik(row, await namaPaket()), bayarUrl: snap.redirectUrl };
}

/**
 * Menyelaraskan pesanan dengan status dari Midtrans. Mengaktifkan langganan sekali saja (pesanan_id unik),
 * dan tidak pernah menurunkan pesanan yang sudah lunas.
 */
async function terapkan(r: Row, tx: TransaksiMidtrans): Promise<Row> {
  const db = getAdminClient();
  if (!db) return r;
  if (tx.order_id !== r.id) return r;
  // Nominal dari Midtrans harus sama dengan nominal pesanan; selisih = jangan beri apa pun.
  if (Math.round(Number(tx.gross_amount)) !== r.jumlah) {
    console.warn("[pesanan] nominal tidak cocok untuk", r.id);
    return r;
  }
  const hasil = petakanStatus(tx);
  if (hasil === "abaikan" || r.status === "lunas") return r;
  if (hasil === "lunas") {
    const hari = PERIODE_BELI.find((x) => x.id === r.periode)?.hari ?? 30;
    const a = await aktifkanDariPesanan({ pesananId: r.id, userId: r.user_id, paketId: r.paket_id, hari });
    if (!a.ok) throw new Error("gagal mengaktifkan langganan"); // webhook dijawab 500 supaya Midtrans mengulang
    const waktu = new Date().toISOString();
    const { error } = await db.from("pesanan").update({ status: "lunas", dibayar_at: waktu, metode: String(tx.payment_type ?? "").slice(0, 40) }).eq("id", r.id);
    if (error) throw new Error("gagal menandai lunas");
    if ((r.diskon_persen ?? 0) > 0) await tandaiDiskonDipakai(r.user_id);
    return { ...r, status: "lunas", dibayar_at: waktu, metode: String(tx.payment_type ?? "") };
  }
  if (hasil !== r.status) {
    await db.from("pesanan").update({ status: hasil }).eq("id", r.id).eq("status", "menunggu");
    return { ...r, status: hasil };
  }
  return r;
}

async function ambil(id: string): Promise<Row | null> {
  const db = getAdminClient();
  if (!db) return null;
  const { data } = await db.from("pesanan").select("*").eq("id", id).maybeSingle();
  return (data as Row | null) ?? null;
}

/** Tanya Midtrans lalu selaraskan. Mengembalikan pesanan terbaru, atau null bila Midtrans tidak terjangkau. */
async function segarkan(r: Row): Promise<Row | null> {
  const kunci = await getServerKeyMode(r.mode);
  if (!kunci) return null;
  const st = await bacaStatusMidtrans(r.mode, kunci, r.id);
  if (!st.ok) return null;
  return st.tx ? terapkan(r, st.tx) : r;
}

/** Halaman Paket memeriksa pesanannya sendiri (webhook bisa terlambat atau belum terpasang). */
export async function periksaPesanan(userId: string, orderId: string): Promise<{ ok: true; pesanan: PesananPublik; sinkron: boolean } | Galat> {
  const r = await ambil(orderId);
  if (!r || r.user_id !== userId) return galat("Pesanan tidak ditemukan.", 404);
  let akhir = r;
  let sinkron = true;
  if (r.status === "menunggu") {
    try {
      const baru = await segarkan(r);
      if (baru) akhir = baru;
      else sinkron = false;
    } catch {
      sinkron = false;
    }
  }
  return { ok: true, pesanan: publik(akhir, await namaPaket()), sinkron };
}

export type HasilNotifikasi = { status: number; body: Record<string, unknown> };

/** Notifikasi dari Midtrans. Tanda tangan diperiksa, lalu statusnya dibaca ulang dari Midtrans sebagai sumber yang sah. */
export async function prosesNotifikasi(n: TransaksiMidtrans, signatureValid: (serverKey: string) => boolean): Promise<HasilNotifikasi> {
  const id = typeof n.order_id === "string" ? n.order_id : "";
  const r = /^SA-[0-9a-f]{20}$/.test(id) ? await ambil(id) : null;
  // Order yang bukan milik kita (mis. "Test notification" dari dashboard): dijawab 200 tanpa mengubah apa pun.
  if (!r) return { status: 200, body: { ok: true, diabaikan: true } };
  const kunciTtd = await getKunciTandaTangan(r.mode);
  if (!kunciTtd.some((k) => signatureValid(k))) {
    // Alasan ditulis ke log dan badan jawaban (tanpa isi kunci) supaya salah kunci mudah dilacak di dashboard Midtrans.
    const lain = await getKunciTandaTangan(r.mode === "sandbox" ? "production" : "sandbox");
    const alasan = !kunciTtd.length ? "kunci_mode_pesanan_kosong" : lain.some((k) => signatureValid(k)) ? "ditandatangani_kunci_mode_lain" : "tanda_tangan_tidak_cocok";
    console.warn("[pesanan] notifikasi ditolak:", alasan, "mode pesanan:", r.mode, "jumlah kunci diperiksa:", kunciTtd.length);
    return { status: 403, body: { ok: false, alasan, mode: r.mode } };
  }
  try {
    const baru = await segarkan(r);
    if (!baru) return { status: 502, body: { ok: false } };
    return { status: 200, body: { ok: true, status: baru.status } };
  } catch (e) {
    console.warn("[pesanan] notifikasi gagal diproses:", e instanceof Error ? e.message : e);
    return { status: 500, body: { ok: false } };
  }
}

export async function daftarPesananUser(userId: string, batas = 5): Promise<PesananPublik[]> {
  const db = getAdminClient();
  if (!db) return [];
  const { data, error } = await db.from("pesanan").select("*").eq("user_id", userId).order("dibuat", { ascending: false }).limit(batas);
  if (error || !data) return [];
  const nama = await namaPaket();
  return (data as Row[]).map((r) => publik(r, nama));
}

export async function daftarPesananAdmin(batas = 30): Promise<{ tabelSiap: boolean; pesanan: PesananAdmin[] }> {
  const db = getAdminClient();
  if (!db) return { tabelSiap: false, pesanan: [] };
  const { data, error } = await db.from("pesanan").select("*").order("dibuat", { ascending: false }).limit(batas);
  if (error || !data) return { tabelSiap: false, pesanan: [] };
  const rows = data as Row[];
  const nama = await namaPaket();
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const email = new Map<string, string>();
  await Promise.all(
    ids.map(async (uid) => {
      const { data: u } = await db.auth.admin.getUserById(uid);
      email.set(uid, u?.user?.email ?? "");
    }),
  );
  return {
    tabelSiap: true,
    pesanan: rows.map((r) => ({ ...publik(r, nama), bayarUrl: null, userId: r.user_id, email: email.get(r.user_id) ?? "", mode: r.mode, metode: r.metode })),
  };
}
