import { AiError, type Connection } from "./types";

export type KonfigCompat = {
  /** Awalan id koneksi: "compat" (router/server lain) atau "openai" (api.openai.com). */
  awalan: "compat" | "openai";
  baseUrl: string;
  /** Boleh kosong untuk server lokal tanpa kunci. */
  apiKey: string;
  model: string;
  nama: string;
  /** "schema": json_schema bila diterima server (jatuh ke "object" bila ditolak), "object": json_object, "none": tanpa response_format. */
  jsonMode: "schema" | "object" | "none";
  /** null = jangan kirim temperature (sebagian model baru menolaknya). */
  temperature: number | null;
  perSoalMs: number;
};

/**
 * Adapter untuk API ala OpenAI `/chat/completions`: OpenAI sendiri, 9Router, OpenRouter, Groq,
 * Ollama, LiteLLM, vLLM, dan sejenisnya. Cukup isi base URL, key, dan model.
 *
 * Tidak semua server mendukung `json_schema`, jadi skema selalu ditulis di
 * dalam prompt dan hasilnya tetap divalidasi Zod oleh pemanggil.
 */
export function openAiCompatibleConnection(c: KonfigCompat): Connection {
  const { baseUrl, apiKey, model } = c;
  return {
    id: `${c.awalan}:${model}`,
    // Kepada guru dan log hanya nama dan model; kunci tidak pernah ikut.
    label: `${c.nama} · ${model}`,
    timeoutMs: (size) => 10_000 + size * c.perSoalMs,
    async call({ prompt, schema, signal }) {
      const fullPrompt = `${prompt}\n\nSkema JSON yang harus diikuti persis:\n${JSON.stringify(schema)}\nJangan tambahkan teks, penjelasan, atau pagar kode di luar JSON.`;
      const bentuk: ("schema" | "object" | "none")[] = c.jsonMode === "schema" ? ["schema", "object"] : [c.jsonMode];

      let res: Response | null = null;
      let isiGalat = "";
      for (const mode of bentuk) {
        try {
          res = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
            },
            body: JSON.stringify({
              model,
              messages: [{ role: "user", content: fullPrompt }],
              ...(c.temperature !== null ? { temperature: c.temperature } : {}),
              ...(mode === "object" ? { response_format: { type: "json_object" } } : {}),
              ...(mode === "schema"
                ? { response_format: { type: "json_schema", json_schema: { name: "hasil", schema, strict: false } } }
                : {}),
            }),
            signal,
          });
        } catch {
          throw new AiError("UPSTREAM", signal.aborted ? "Layanan AI terlalu lama merespons." : "Layanan AI tidak merespons. Coba lagi.");
        }
        // Model yang menolak json_schema (400): ulangi dengan json_object.
        if (res.status === 400 && mode === "schema") {
          isiGalat = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 300);
          continue;
        }
        break;
      }
      if (!res) throw new AiError("UPSTREAM", "Layanan AI tidak merespons. Coba lagi.");

      if (res.status === 429) {
        throw new AiError("RATE_LIMITED", "Kuota layanan AI sedang penuh.");
      }
      if (!res.ok) {
        const isi = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 300);
        throw new AiError("UPSTREAM", `Layanan AI mengembalikan status ${res.status}.`, isi || isiGalat);
      }
      const data = (await res.json().catch(() => null)) as {
        choices?: { message?: { content?: string } }[];
      } | null;
      const text = data?.choices?.[0]?.message?.content;
      if (!text) {
        throw new AiError("INVALID_OUTPUT", "Layanan AI tidak mengembalikan hasil.");
      }
      return text;
    },
  };
}
