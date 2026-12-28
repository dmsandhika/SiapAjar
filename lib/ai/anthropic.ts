import Anthropic from "@anthropic-ai/sdk";
import { AiError, type Connection } from "./types";

export type KonfigClaude = {
  apiKey: string;
  model: string;
  /** Tingkat usaha berpikir: makin rendah makin cepat dan murah. */
  usaha: "low" | "medium" | "high";
};

// Structured output Anthropic tidak menerima batasan angka/panjang/pola; yang tidak didukung dibuang dari skema
// (validasi penuh tetap oleh Zod di pemanggil) dan tiap objek wajib additionalProperties:false.
const DIBUANG = new Set([
  "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf",
  "minLength", "maxLength", "minItems", "maxItems", "uniqueItems", "minProperties", "maxProperties",
  "pattern", "format", "default",
]);

function untukClaude(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(untukClaude);
  if (!node || typeof node !== "object") return node;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (DIBUANG.has(k)) continue;
    // Di dalam `properties`, kunci adalah nama field (bisa saja bernama "format"), jadi hanya nilainya yang dibersihkan.
    o[k] =
      k === "properties" && v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(Object.entries(v).map(([nama, skema]) => [nama, untukClaude(skema)]))
        : untukClaude(v);
  }
  if (o.type === "object") o.additionalProperties = false;
  return o;
}

/** Rincian untuk log: dipadatkan, dipotong, dan kunci tidak pernah ikut. */
const rinci = (teks: string, kunci: string) => {
  const bersih = teks.replace(/\s+/g, " ");
  return (kunci ? bersih.split(kunci).join("***") : bersih).slice(0, 300);
};

function galat(err: unknown, signal: AbortSignal, kunci: string): AiError {
  if (err instanceof AiError) return err;
  if (signal.aborted) return new AiError("UPSTREAM", "Layanan AI terlalu lama merespons.");
  const pesan = err instanceof Error ? err.message : "";
  if (err instanceof Anthropic.RateLimitError) return new AiError("RATE_LIMITED", "Kuota layanan AI sedang penuh.", rinci(pesan, kunci));
  if (err instanceof Anthropic.APIError && err.status) {
    return new AiError("UPSTREAM", `Layanan AI mengembalikan status ${err.status}.`, rinci(pesan, kunci));
  }
  return new AiError("UPSTREAM", "Layanan AI tidak merespons. Coba lagi.", rinci(pesan, kunci));
}

/** Koneksi langsung ke API Claude (Anthropic) lewat SDK resmi. Hanya dipakai di server. */
export function claudeConnection(c: KonfigClaude): Connection {
  // Percobaan ulang diatur rantai fallback kita sendiri, bukan SDK. Alamat dasar mengikuti ANTHROPIC_BASE_URL bila diset.
  const client = new Anthropic({ apiKey: c.apiKey, maxRetries: 0 });
  return {
    id: `claude:${c.model}`,
    label: `Claude · ${c.model}`,
    timeoutMs: (size) => 10_000 + size * 2_000,
    async call({ prompt, schema, signal }) {
      let msg: Anthropic.Message;
      try {
        msg = await client.messages.create(
          {
            model: c.model,
            max_tokens: 16_000,
            output_config: {
              effort: c.usaha,
              format: { type: "json_schema", schema: untukClaude(schema) as Record<string, unknown> },
            },
            messages: [{ role: "user", content: prompt }],
          },
          { signal },
        );
      } catch (err) {
        throw galat(err, signal, c.apiKey);
      }
      if (msg.stop_reason === "refusal") throw new AiError("BLOCKED", "Permintaan ditolak oleh filter layanan AI.");
      if (msg.stop_reason === "max_tokens") throw new AiError("INVALID_OUTPUT", "Hasil AI terpotong. Coba buat ulang.", "stop_reason=max_tokens");
      const teks = msg.content.find((b): b is Anthropic.TextBlock => b.type === "text")?.text;
      if (!teks) throw new AiError("INVALID_OUTPUT", "Layanan AI tidak mengembalikan hasil.");
      return teks;
    },
  };
}
