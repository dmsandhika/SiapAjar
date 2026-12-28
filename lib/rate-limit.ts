// Pembatas per kunci (mis. per IP).
// - Jika Upstash Redis dikonfigurasi (UPSTASH_REDIS_REST_URL/TOKEN atau
//   KV_REST_API_URL/TOKEN dari integrasi Vercel), hitungan dibagi antar instance.
// - Jika tidak, atau Redis sedang bermasalah, jatuh ke hitungan di memori proses
//   (cukup untuk pengembangan lokal; di serverless hitungannya terpecah).

type Result = { ok: true } | { ok: false; retryAfterSec: number };

type Bucket = { count: number; resetAt: number };
// Di globalThis: tiap route handler bisa memuat salinan modul sendiri, padahal hitungan harus satu.
const g = globalThis as unknown as { __siapajarBuckets?: Map<string, Bucket> };
const buckets = (g.__siapajarBuckets ??= new Map<string, Bucket>());

function checkMemory(key: string, limit: number, windowMs: number): Result {
  const now = Date.now();

  // Bersihkan entri kedaluwarsa agar Map tidak tumbuh tanpa batas.
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true };
}

function redisConfig() {
  // Pakai satu pasangan utuh (URL + token dari sumber yang sama), jangan dicampur.
  const pairs = [
    [process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN],
    [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN],
  ];
  for (const [url, token] of pairs) {
    if (url && token) return { url: url.replace(/\/+$/, ""), token };
  }
  return null;
}

type PipelineItem = { result?: unknown; error?: string };

async function pipeline(
  cfg: { url: string; token: string },
  commands: (string | number)[][],
): Promise<PipelineItem[]> {
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "content-type": "application/json" },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(2500),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`redis http ${res.status}`);
  const json = (await res.json()) as PipelineItem[];
  const bad = json.find((r) => r.error);
  if (bad) throw new Error(`redis: ${bad.error}`);
  return json;
}

async function checkRedis(
  cfg: { url: string; token: string },
  key: string,
  limit: number,
  windowMs: number,
): Promise<Result> {
  const redisKey = `siapajar:rl:${key}`;
  const windowSec = Math.ceil(windowMs / 1000);

  const [incr, ttl] = await pipeline(cfg, [
    ["INCR", redisKey],
    ["TTL", redisKey],
  ]);
  const count = Number(incr.result);
  let ttlSec = Number(ttl.result);

  // Kunci baru (atau tanpa kedaluwarsa karena kegagalan sebelumnya): pasang jendela waktunya.
  if (count === 1 || ttlSec < 0) {
    await pipeline(cfg, [["EXPIRE", redisKey, windowSec]]);
    ttlSec = windowSec;
  }

  if (count > limit) return { ok: false, retryAfterSec: Math.max(1, ttlSec) };
  return { ok: true };
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<Result> {
  // Kuota 0 = ditutup sama sekali.
  if (limit <= 0) return { ok: false, retryAfterSec: Math.ceil(windowMs / 1000) };
  const cfg = redisConfig();
  if (cfg) {
    try {
      return await checkRedis(cfg, key, limit, windowMs);
    } catch (e) {
      // Jangan memblokir guru karena masalah penyimpanan: pakai hitungan memori.
      console.warn("[rate-limit] Redis gagal, pakai memori:", e instanceof Error ? e.message : e);
    }
  }
  return checkMemory(key, limit, windowMs);
}

/** Jumlah pemakaian saat ini (tanpa menambah hitungan), per kunci. Gagal = 0. */
export async function peekUsage(keys: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));
  if (keys.length === 0) return out;
  const cfg = redisConfig();
  if (cfg) {
    try {
      const res = await pipeline(cfg, keys.map((k) => ["GET", `siapajar:rl:${k}`]));
      keys.forEach((k, i) => (out[k] = Number(res[i]?.result ?? 0) || 0));
      return out;
    } catch (e) {
      console.warn("[rate-limit] peek Redis gagal:", e instanceof Error ? e.message : e);
    }
  }
  const now = Date.now();
  for (const k of keys) {
    const b = buckets.get(k);
    if (b && b.resetAt > now) out[k] = b.count;
  }
  return out;
}

/** Hapus hitungan satu kunci (admin mereset pemakaian). */
export async function resetUsage(key: string): Promise<void> {
  buckets.delete(key);
  const cfg = redisConfig();
  if (!cfg) return;
  try {
    await pipeline(cfg, [["DEL", `siapajar:rl:${key}`]]);
  } catch (e) {
    console.warn("[rate-limit] reset Redis gagal:", e instanceof Error ? e.message : e);
  }
}

/**
 * Kembalikan satu hitungan pemakaian: permintaan yang gagal (AI error, isian ditolak) tidak boleh
 * menghabiskan jatah guru. Gagal mengembalikan = diam (jatah tetap terpotong, bukan memblokir guru).
 */
export async function kembalikanPakai(key: string): Promise<void> {
  const b = buckets.get(key);
  if (b && b.count > 0) b.count -= 1;
  const cfg = redisConfig();
  if (!cfg) return;
  const redisKey = `siapajar:rl:${key}`;
  try {
    const [turun] = await pipeline(cfg, [["DECR", redisKey]]);
    // Habis ke 0 = tidak ada pemakaian sama sekali: buang kuncinya agar jendela waktu tidak ikut tertinggal.
    if (Number(turun.result) <= 0) await pipeline(cfg, [["DEL", redisKey]]);
  } catch (e) {
    console.warn("[rate-limit] kembalikan Redis gagal:", e instanceof Error ? e.message : e);
  }
}
