import { ambilPenanda, asalSama, identifikasi } from "@/lib/admin";
import { buatPesanan } from "@/lib/pesanan";
import { pesanSchema } from "@/lib/pesanan-schemas";
import { checkRateLimit } from "@/lib/rate-limit";
import { getPengaturan } from "@/lib/settings";

const galat = (status: number, error: string) => Response.json({ ok: false, error }, { status, headers: { "Cache-Control": "no-store" } });

/** Membuat pesanan paket dan transaksi Midtrans untuk pengguna yang login. Mengembalikan alamat halaman bayar. */
export async function POST(request: Request) {
  if (!asalSama(request)) return galat(403, "Permintaan ditolak.");
  const user = await identifikasi();
  if (!user) return galat(401, "Masuk dulu untuk membeli paket.");
  const penanda = await ambilPenanda(user.id);
  if (penanda.diblokir) return galat(403, "Akun Anda sedang dinonaktifkan.");
  const { penagihanAktif } = await getPengaturan();
  // Selama penagihan mati hanya admin yang boleh mencoba alurnya.
  if (!penagihanAktif && !penanda.isAdmin) return galat(403, "Pembelian paket belum dibuka.");

  const rl = await checkRateLimit(`bayar:u:${user.id}`, 20, 10 * 60_000);
  if (!rl.ok) return galat(429, "Terlalu sering mencoba. Tunggu beberapa menit lalu coba lagi.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return galat(400, "Permintaan tidak valid.");
  }
  const parsed = pesanSchema.safeParse(body);
  if (!parsed.success) return galat(400, parsed.error.issues[0]?.message ?? "Isian tidak valid.");

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host;
  const proto = request.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  const hasil = await buatPesanan(user.id, parsed.data.paketId, parsed.data.periode, (id) => `${proto}://${host}/paket?order=${id}`);
  if (!hasil.ok) return galat(hasil.status, hasil.error);
  return Response.json({ ok: true, data: { bayarUrl: hasil.bayarUrl, pesanan: hasil.pesanan } }, { headers: { "Cache-Control": "no-store" } });
}
