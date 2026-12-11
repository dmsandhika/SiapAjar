import { ambilPenanda, identifikasi } from "@/lib/admin";
import { AiError, generateJson } from "@/lib/ai";
import { buildUnitPrompt } from "@/lib/prompts/soal";
import { checkRateLimit } from "@/lib/rate-limit";
import { simpanRiwayat } from "@/lib/riwayat";
import { getPengaturan } from "@/lib/settings";
import { komposisiUnit, mergeResults, planUnits } from "@/lib/soal-plan";
import {
  makeSoalOutputSchema,
  soalInputSchema,
  soalResponseSchema,
} from "@/lib/schemas";

export const maxDuration = 60;

const HARI_MS = 24 * 60 * 60 * 1000;

function fail(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ ok: false, error }, { status, headers });
}

export async function POST(request: Request) {
  // Kuota diatur admin: tamu dihitung per IP, pengguna login per akun
  // (boleh punya kuota khusus). Akun yang diblokir ditolak.
  const [pengaturan, user] = await Promise.all([getPengaturan(), identifikasi()]);
  const penanda = user ? await ambilPenanda(user.id) : null;
  if (user && penanda?.diblokir) {
    return fail(403, "Akun Anda sedang diblokir. Hubungi admin jika ini keliru.");
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const kunci = user ? `soal:u:${user.id}` : `soal:${ip}`;
  const batas = user ? (penanda?.kuotaHarian ?? pengaturan.kuotaLogin) : pengaturan.kuotaTamu;
  const limit = await checkRateLimit(kunci, batas, HARI_MS);
  if (!limit.ok) {
    const ajakMasuk = !user && pengaturan.kuotaLogin > pengaturan.kuotaTamu;
    return fail(
      429,
      ajakMasuk
        ? "Batas pemakaian harian tamu tercapai. Masuk dengan akun untuk kuota lebih banyak, atau coba lagi besok."
        : "Batas pemakaian harian tercapai. Coba lagi besok.",
      { "Retry-After": String(limit.retryAfterSec) },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Permintaan tidak valid.");
  }

  const parsed = soalInputSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, parsed.error.issues[0]?.message ?? "Isian form tidak valid.");
  }
  const input = parsed.data;

  try {
    // Default: satu panggilan. SOAL_PARALEL=1 memecah jadi beberapa panggilan
    // paralel (lebih cepat, tapi memakai lebih banyak permintaan/kuota).
    const paralel = process.env.SOAL_PARALEL === "1";
    const hasil = await Promise.all(
      planUnits(input, { paralel }).map((unit) => {
        const schema = makeSoalOutputSchema({
          ...input,
          jumlah: unit.jumlah,
          jenis: unit.rincian.map((r) => r.jenis),
          komposisi: komposisiUnit(unit),
        });
        return generateJson({
          prompt: buildUnitPrompt(input, unit),
          responseSchema: soalResponseSchema,
          validate: (raw) => schema.parse(raw),
          size: unit.jumlah,
        });
      }),
    );
    const data = mergeResults(hasil);
    // Guru yang login: simpan otomatis ke riwayat akunnya.
    const idRiwayat = user ? await simpanRiwayat(user.id, input, data) : null;
    return Response.json({ ok: true, data, tersimpan: idRiwayat !== null });
  } catch (err) {
    if (err instanceof AiError) {
      const status =
        err.code === "NO_API_KEY" ? 503 : err.code === "RATE_LIMITED" ? 429 : 502;
      // Pesan AiError sengaja ditulis aman untuk ditampilkan ke guru.
      return fail(
        status,
        err.code === "NO_API_KEY"
          ? "Layanan AI belum dikonfigurasi."
          : err.message,
      );
    }
    return fail(500, "Terjadi kesalahan di server.");
  }
}
