import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import type { HasilUji, ModeBayar, StatusKunci, StatusKunciMode } from "@/lib/pembayaran-schemas";
import { AWALAN_KUNCI, NAMA_MODE } from "@/lib/pembayaran-schemas";

// Kunci Midtrans disimpan di tabel pembayaran_kunci (hanya terbaca oleh server).
// Server key TIDAK PERNAH dikirim ke browser: antarmuka admin hanya menerima 4 karakter terakhirnya.
// Bila panel belum diisi, env MIDTRANS_SERVER_KEY / MIDTRANS_CLIENT_KEY / MIDTRANS_MODE dipakai sebagai cadangan.

type Baris = {
  mode: ModeBayar;
  sandbox_client_key: string;
  sandbox_server_key: string;
  production_client_key: string;
  production_server_key: string;
  sandbox_signature_key: string;
  production_signature_key: string;
};
const KOSONG: Baris = {
  mode: "sandbox",
  sandbox_client_key: "",
  sandbox_server_key: "",
  production_client_key: "",
  production_server_key: "",
  sandbox_signature_key: "",
  production_signature_key: "",
};

export type KunciAktif = {
  mode: ModeBayar;
  clientKey: string;
  serverKey: string;
  sumber: "panel" | "env" | "kosong";
};

const TTL_MS = 30_000;
const g = globalThis as unknown as { __siapajarKunciBayar?: { c: { at: number; v: Baris } | null; kolomTandaTangan?: boolean } };
const holder = (g.__siapajarKunciBayar ??= { c: null });

async function bacaBaris(segar = false): Promise<Baris> {
  if (!segar && holder.c && Date.now() - holder.c.at < TTL_MS) return holder.c.v;
  const admin = getAdminClient();
  if (!admin) return KOSONG;
  const { data, error } = await admin.from("pembayaran_kunci").select("*").eq("id", 1).maybeSingle();
  if (error) {
    console.warn("[pembayaran] gagal membaca kunci:", error.message); // pesan galat saja, tidak pernah isi kunci
    return holder.c?.v ?? KOSONG;
  }
  const v = data ? { ...KOSONG, ...(data as Partial<Baris>) } : KOSONG;
  holder.kolomTandaTangan = Boolean(data && "sandbox_signature_key" in (data as object));
  holder.c = { at: Date.now(), v };
  return v;
}

const kunciModeDari = (b: Baris, m: ModeBayar) =>
  m === "sandbox"
    ? { clientKey: b.sandbox_client_key, serverKey: b.sandbox_server_key, signatureKey: b.sandbox_signature_key ?? "" }
    : { clientKey: b.production_client_key, serverKey: b.production_server_key, signatureKey: b.production_signature_key ?? "" };

const modeEnv = (): ModeBayar => (process.env.MIDTRANS_MODE === "production" ? "production" : "sandbox");

/** Kunci yang dipakai aplikasi saat ini (untuk membuat transaksi dan memeriksa notifikasi). */
export async function getKunciAktif(): Promise<KunciAktif> {
  const b = await bacaBaris();
  const k = kunciModeDari(b, b.mode);
  if (k.serverKey) return { mode: b.mode, ...k, sumber: "panel" };
  const serverKey = process.env.MIDTRANS_SERVER_KEY ?? "";
  if (serverKey) {
    return { mode: modeEnv(), clientKey: process.env.MIDTRANS_CLIENT_KEY ?? "", serverKey, sumber: "env" };
  }
  return { mode: b.mode, clientKey: "", serverKey: "", sumber: "kosong" };
}

/** Server key untuk mode tertentu (pesanan lama tetap diperiksa dengan kunci mode saat dipesan). */
export async function getServerKeyMode(mode: ModeBayar): Promise<string> {
  const k = kunciModeDari(await bacaBaris(), mode);
  if (k.serverKey) return k.serverKey;
  return modeEnv() === mode ? (process.env.MIDTRANS_SERVER_KEY ?? "") : "";
}

/**
 * Kunci yang boleh menandatangani notifikasi mode ini. Signature Secret Key lebih dulu; Server Key tetap diterima
 * (akun lama memakai nilai yang sama, dan Midtrans masih bisa mengirim notifikasi bertanda tangan kunci lama setelah rotasi).
 */
export async function getKunciTandaTangan(mode: ModeBayar): Promise<string[]> {
  const k = kunciModeDari(await bacaBaris(), mode);
  const env = modeEnv() === mode ? [process.env.MIDTRANS_SIGNATURE_KEY ?? "", process.env.MIDTRANS_SERVER_KEY ?? ""] : [];
  return [...new Set([k.signatureKey, k.serverKey, ...env].filter(Boolean))];
}

const statusMode = (k: { clientKey: string; serverKey: string; signatureKey: string }): StatusKunciMode => ({
  clientKey: k.clientKey,
  serverKeyTerisi: k.serverKey !== "",
  serverKeyAkhir: k.serverKey.slice(-4),
  signatureKeyTerisi: k.signatureKey !== "",
  signatureKeyAkhir: k.signatureKey.slice(-4),
});

/** Status untuk panel admin. Tidak memuat server key utuh. */
export async function statusKunci(): Promise<StatusKunci> {
  const b = await bacaBaris(true);
  return {
    mode: b.mode,
    sandbox: statusMode(kunciModeDari(b, "sandbox")),
    production: statusMode(kunciModeDari(b, "production")),
    envTersedia: Boolean(process.env.MIDTRANS_SERVER_KEY),
  };
}

type Parsed = {
  mode: ModeBayar;
  sandbox: { clientKey: string; serverKey: string; signatureKey: string; hapus: boolean };
  production: { clientKey: string; serverKey: string; signatureKey: string; hapus: boolean };
};

/** Menyimpan kunci. Server key kosong = tidak diubah. Mengembalikan pesan galat bila ditolak. */
export async function simpanKunci(p: Parsed, adminId: string): Promise<{ ok: true; diubah: string[] } | { ok: false; error: string }> {
  const admin = getAdminClient();
  if (!admin) return { ok: false, error: "Supabase belum dikonfigurasi." };
  const lama = await bacaBaris(true);
  const baru: Baris = { ...lama, mode: p.mode };
  const diubah: string[] = [];

  for (const m of ["sandbox", "production"] as const) {
    const masuk = p[m];
    const kClient = `${m}_client_key` as const;
    const kServer = `${m}_server_key` as const;
    const kSign = `${m}_signature_key` as const;
    if (masuk.hapus) {
      if (lama[kClient] || lama[kServer] || lama[kSign]) diubah.push(`${m}: kunci dihapus`);
      baru[kClient] = "";
      baru[kServer] = "";
      baru[kSign] = "";
      continue;
    }
    if (masuk.signatureKey && masuk.signatureKey !== (lama[kSign] ?? "")) {
      baru[kSign] = masuk.signatureKey;
      diubah.push(`${m}: signature secret key`);
    }
    if (masuk.clientKey !== lama[kClient]) {
      baru[kClient] = masuk.clientKey;
      diubah.push(`${m}: client key`);
    }
    if (masuk.serverKey && masuk.serverKey !== lama[kServer]) {
      baru[kServer] = masuk.serverKey;
      diubah.push(`${m}: server key`);
    }
  }
  if (p.mode !== lama.mode) diubah.push(`mode: ${lama.mode} -> ${p.mode}`);

  const aktif = kunciModeDari(baru, p.mode);
  if (p.mode === "production" && (!aktif.serverKey || !aktif.clientKey)) {
    return { ok: false, error: "Isi client key dan server key Production dulu sebelum memakai mode Production." };
  }

  // Kolom signature baru ada setelah migrasi 20261223; sebelum itu jangan ikut ditulis agar simpan kunci lain tetap jalan.
  const { sandbox_signature_key: sigS, production_signature_key: sigP, ...inti } = baru;
  const sertakan = Boolean(holder.kolomTandaTangan || sigS || sigP);
  const tulis = sertakan ? baru : inti;
  const { error } = await admin.from("pembayaran_kunci").upsert({
    id: 1,
    ...tulis,
    updated_at: new Date().toISOString(),
    updated_by: adminId,
  });
  if (error) {
    console.warn("[pembayaran] gagal menyimpan kunci:", error.message);
    return { ok: false, error: "Gagal menyimpan. Pastikan SQL pembayaran sudah dijalankan di Supabase." };
  }
  if (sertakan) holder.kolomTandaTangan = true;
  holder.c = { at: Date.now(), v: baru };
  return { ok: true, diubah };
}

const BASE_API: Record<ModeBayar, string> = {
  sandbox: process.env.MIDTRANS_API_SANDBOX ?? "https://api.sandbox.midtrans.com",
  production: process.env.MIDTRANS_API_PRODUCTION ?? "https://api.midtrans.com",
};

/**
 * Menguji server key yang tersimpan dengan menanyakan status order yang tidak ada:
 * kunci benar -> Midtrans menjawab 404 (order tidak ditemukan); kunci salah -> 401.
 * Tidak membuat transaksi apa pun.
 */
export async function ujiKoneksi(mode: ModeBayar): Promise<HasilUji> {
  const b = await bacaBaris(true);
  const { serverKey } = kunciModeDari(b, mode);
  if (!serverKey) return { ok: false, pesan: `Server key ${NAMA_MODE[mode]} belum diisi.` };
  if (!serverKey.startsWith(AWALAN_KUNCI[mode].server)) {
    return { ok: false, pesan: `Server key tersimpan bukan kunci ${NAMA_MODE[mode]}.` };
  }
  try {
    const res = await fetch(`${BASE_API[mode]}/v2/siapajar-uji-koneksi/status`, {
      headers: { accept: "application/json", authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const j = (await res.json().catch(() => null)) as { status_code?: string } | null;
    const kode = String(j?.status_code ?? res.status);
    if (kode === "404") return { ok: true, pesan: `Terhubung ke Midtrans ${NAMA_MODE[mode]}. Server key diterima.` };
    if (kode === "401") return { ok: false, pesan: "Midtrans menolak server key ini. Periksa kuncinya dan modenya." };
    return { ok: false, pesan: `Jawaban Midtrans tidak terduga (kode ${kode}).` };
  } catch {
    return { ok: false, pesan: "Tidak bisa menghubungi Midtrans. Coba lagi sebentar lagi." };
  }
}
