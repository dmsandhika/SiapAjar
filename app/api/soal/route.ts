import { AiError, generateJson } from "@/lib/ai";
import { buildSoalPrompt } from "@/lib/prompts/soal";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  makeSoalOutputSchema,
  soalInputSchema,
  soalResponseSchema,
} from "@/lib/schemas";

export const maxDuration = 60;

const LIMIT_PER_HARI = 10;
const HARI_MS = 24 * 60 * 60 * 1000;

function fail(status: number, error: string, headers?: HeadersInit) {
  return Response.json({ ok: false, error }, { status, headers });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
  const limit = checkRateLimit(`soal:${ip}`, LIMIT_PER_HARI, HARI_MS);
  if (!limit.ok) {
    return fail(
      429,
      "Batas pemakaian harian tercapai. Coba lagi besok.",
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

  const outputSchema = makeSoalOutputSchema(input);
  try {
    const data = await generateJson({
      prompt: buildSoalPrompt(input),
      responseSchema: soalResponseSchema,
      validate: (raw) => outputSchema.parse(raw),
    });
    return Response.json({ ok: true, data });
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
