import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { ModeBayar } from "@/lib/pembayaran-schemas";

// Panggilan ke Midtrans: membuat transaksi Snap dan membaca status. Server key hanya dipakai di sini
// (header Authorization) dan tidak pernah masuk log, galat, atau respons ke browser.

const API: Record<ModeBayar, string> = {
  sandbox: process.env.MIDTRANS_API_SANDBOX ?? "https://api.sandbox.midtrans.com",
  production: process.env.MIDTRANS_API_PRODUCTION ?? "https://api.midtrans.com",
};
const SNAP: Record<ModeBayar, string> = {
  sandbox: process.env.MIDTRANS_SNAP_SANDBOX ?? "https://app.sandbox.midtrans.com",
  production: process.env.MIDTRANS_SNAP_PRODUCTION ?? "https://app.midtrans.com",
};

const auth = (serverKey: string) => `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;

export type TransaksiMidtrans = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
  signature_key?: string;
};

/** signature_key = SHA512(order_id + status_code + gross_amount + serverKey). */
export function signatureValid(n: TransaksiMidtrans, serverKey: string): boolean {
  if (!n.order_id || !n.status_code || !n.gross_amount || !n.signature_key || !serverKey) return false;
  const hitung = createHash("sha512").update(`${n.order_id}${n.status_code}${n.gross_amount}${serverKey}`).digest("hex");
  const a = Buffer.from(hitung);
  const b = Buffer.from(String(n.signature_key).toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

export type HasilSnap = { ok: true; token: string; redirectUrl: string } | { ok: false; error: string };

export async function buatTransaksiSnap(
  mode: ModeBayar,
  serverKey: string,
  p: { orderId: string; jumlah: number; itemId: string; itemNama: string; kembaliKe: string },
): Promise<HasilSnap> {
  try {
    const res = await fetch(`${SNAP[mode]}/snap/v1/transactions`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", authorization: auth(serverKey) },
      body: JSON.stringify({
        transaction_details: { order_id: p.orderId, gross_amount: p.jumlah },
        item_details: [{ id: p.itemId, price: p.jumlah, quantity: 1, name: p.itemNama.slice(0, 50) }],
        callbacks: { finish: p.kembaliKe },
        expiry: { unit: "hours", duration: 24 },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const j = (await res.json().catch(() => null)) as { token?: string; redirect_url?: string; error_messages?: string[] } | null;
    if (res.ok && j?.token && j.redirect_url) return { ok: true, token: j.token, redirectUrl: j.redirect_url };
    console.warn("[midtrans] transaksi ditolak, status", res.status, (j?.error_messages ?? []).join("; ").slice(0, 200));
    if (res.status === 401) return { ok: false, error: "Midtrans menolak kunci pembayaran. Hubungi admin." };
    return { ok: false, error: "Midtrans belum bisa membuat transaksi. Coba lagi sebentar lagi." };
  } catch {
    return { ok: false, error: "Tidak bisa menghubungi Midtrans. Coba lagi sebentar lagi." };
  }
}

export type HasilStatus = { ok: true; tx: TransaksiMidtrans | null } | { ok: false };

/** Status transaksi dari Midtrans. `tx: null` = Midtrans belum mengenal order itu (belum ada metode bayar yang dipilih). */
export async function bacaStatusMidtrans(mode: ModeBayar, serverKey: string, orderId: string): Promise<HasilStatus> {
  try {
    const res = await fetch(`${API[mode]}/v2/${encodeURIComponent(orderId)}/status`, {
      headers: { accept: "application/json", authorization: auth(serverKey) },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const j = (await res.json().catch(() => null)) as (TransaksiMidtrans & { status_code?: string }) | null;
    if (!j) return { ok: false };
    if (String(j.status_code) === "404") return { ok: true, tx: null };
    if (!res.ok && !j.transaction_status) return { ok: false };
    return { ok: true, tx: j };
  } catch {
    return { ok: false };
  }
}

export type HasilTransaksi = "lunas" | "menunggu" | "gagal" | "kedaluwarsa" | "abaikan";

/** Arti status Midtrans bagi pesanan. Refund/chargeback tidak mengubah apa pun otomatis (admin yang menangani). */
export function petakanStatus(tx: TransaksiMidtrans): HasilTransaksi {
  switch (tx.transaction_status) {
    case "settlement":
      return "lunas";
    case "capture":
      return tx.fraud_status === "accept" || !tx.fraud_status ? "lunas" : "menunggu";
    case "pending":
      return "menunggu";
    case "deny":
    case "cancel":
    case "failure":
      return "gagal";
    case "expire":
      return "kedaluwarsa";
    default:
      return "abaikan";
  }
}
