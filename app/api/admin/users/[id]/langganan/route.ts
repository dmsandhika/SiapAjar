import { z } from "zod";
import { catatAudit, wajibAdmin } from "@/lib/admin";
import { beriPaket, cabutLangganan, riwayatLangganan } from "@/lib/langganan";
import type { IdDurasi } from "@/lib/langganan-hitung";
import { beriPaketSchema, type LanggananPengguna } from "@/lib/langganan-schemas";
import { getPaketLengkap } from "@/lib/paket";
import { getAdminClient } from "@/lib/supabase/admin";

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

/** Memastikan pengguna ada; mengembalikan email-nya untuk log audit. */
async function targetPengguna(ctx: { params: Promise<{ id: string }> }) {
  const id = z.guid().safeParse((await ctx.params).id);
  if (!id.success) return { response: fail(400, "ID pengguna tidak valid.") };
  const db = getAdminClient();
  if (!db) return { response: fail(503, "Supabase belum dikonfigurasi.") };
  const t = await db.auth.admin.getUserById(id.data);
  if (t.error || !t.data.user) return { response: fail(404, "Pengguna tidak ditemukan.") };
  return { id: id.data, email: t.data.user.email ?? "" };
}

async function keadaan(userId: string): Promise<LanggananPengguna> {
  const [{ tabelSiap, riwayat }, { paket }] = await Promise.all([riwayatLangganan(userId), getPaketLengkap()]);
  return {
    tabelSiap,
    riwayat,
    paket: paket.filter((p) => !p.bawaan).map(({ id, nama, aktif }) => ({ id, nama, aktif })),
    bawaan: paket.find((p) => p.bawaan)?.nama ?? "Gratis",
  };
}

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const t = await targetPengguna(ctx);
  if ("response" in t) return t.response;
  return Response.json({ ok: true, data: await keadaan(t.id) });
}

/** Memberi paket kepada pengguna. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const t = await targetPengguna(ctx);
  if ("response" in t) return t.response;
  const parsed = beriPaketSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Isian tidak valid.");
  const { paketId, durasi, catatan } = parsed.data;
  const r = await beriPaket(t.id, paketId, durasi as IdDurasi, catatan, auth.admin.id);
  if (!r.ok) return fail(r.status ?? 400, r.error);
  await catatAudit(auth.admin, "beri_paket", { id: t.id, email: t.email }, `${paketId}, ${durasi}${catatan ? `, ${catatan}` : ""}`.slice(0, 300));
  return Response.json({ ok: true, data: await keadaan(t.id) });
}

/** Mencabut satu langganan (?lid=...). Pengguna kembali ke paket lain yang masih berlaku atau paket bawaan. */
export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const t = await targetPengguna(ctx);
  if ("response" in t) return t.response;
  const lid = z.guid().safeParse(new URL(request.url).searchParams.get("lid"));
  if (!lid.success) return fail(400, "ID langganan tidak valid.");
  const r = await cabutLangganan(t.id, lid.data);
  if (!r.ok) return fail(r.status ?? 400, r.error);
  await catatAudit(auth.admin, "cabut_paket", { id: t.id, email: t.email }, r.paketId);
  return Response.json({ ok: true, data: await keadaan(t.id) });
}
