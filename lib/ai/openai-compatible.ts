import { AiError, type Connection } from "./types";

/**
 * Adapter untuk API ala OpenAI `/chat/completions`: 9Router, OpenRouter, Groq,
 * Ollama, LiteLLM, vLLM, dan sejenisnya. Cukup isi base URL, key, dan model.
 *
 * Tidak semua server mendukung `json_schema`, jadi skema selalu ditulis di
 * dalam prompt dan hasilnya tetap divalidasi Zod oleh pemanggil.
 */
export function openAiCompatibleConnection(env: NodeJS.ProcessEnv): Connection | null {
  const baseUrl = env.AI_COMPAT_BASE_URL?.trim().replace(/\/+$/, "");
  const model = env.AI_COMPAT_MODEL?.trim();
  if (!baseUrl || !model) return null;
  const apiKey = env.AI_COMPAT_API_KEY?.trim();
  // "object" (default): response_format json_object. "none": tanpa response_format.
  const jsonMode = env.AI_COMPAT_JSON_MODE === "none" ? "none" : "object";
  const name = env.AI_COMPAT_NAME?.trim() || "Kompatibel OpenAI";

  return {
    id: `compat:${model}`,
    label: `${name} · ${model}`,
    async call({ prompt, schema, signal }) {
      const fullPrompt = `${prompt}\n\nSkema JSON yang harus diikuti persis:\n${JSON.stringify(schema)}\nJangan tambahkan teks, penjelasan, atau pagar kode di luar JSON.`;

      let res: Response;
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
            temperature: 0.7,
            ...(jsonMode === "object" ? { response_format: { type: "json_object" } } : {}),
          }),
          signal,
        });
      } catch {
        throw new AiError("UPSTREAM", "Layanan AI tidak merespons. Coba lagi.");
      }

      if (res.status === 429) {
        throw new AiError("RATE_LIMITED", "Kuota layanan AI sedang penuh.");
      }
      if (!res.ok) {
        throw new AiError("UPSTREAM", `Layanan AI mengembalikan status ${res.status}.`);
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
