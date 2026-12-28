import "server-only";
import { konfigDenganIsian, periksaUrl } from "@/lib/ai-pengaturan";
import type { AiUji, HasilUjiAi } from "@/lib/ai-pengaturan-schemas";
import { koneksiPenyedia } from "./index";
import { AiError } from "./types";

const SKEMA_UJI = { type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] };
const PROMPT_UJI = 'Balas hanya dengan JSON {"ok": true}.';
const BATAS_MS = 25_000;

/**
 * Uji koneksi satu penyedia dengan isian form saat ini (kunci kosong = pakai yang tersimpan). Mengirim satu
 * permintaan kecil; tidak menyentuh jatah guru. Pesan galat dari penyedia ditampilkan agar penyebabnya terlihat,
 * dan kunci tidak pernah ikut tertulis.
 */
export async function ujiPenyedia(u: AiUji): Promise<HasilUjiAi> {
  const mulai = Date.now();
  const detik = () => Math.round((Date.now() - mulai) / 100) / 10;
  if (u.penyedia === "compat") {
    const salah = periksaUrl(u.isian.url);
    if (salah) return { ok: false, pesan: salah, detik: 0 };
  }
  const k = await konfigDenganIsian(u.penyedia, u.isian as never);
  const rahasia = k[u.penyedia].key;
  const bersihkan = (t: string) => (rahasia ? t.split(rahasia).join("***") : t);

  if (u.penyedia !== "compat" && !rahasia) return { ok: false, pesan: "Kunci API belum diisi.", detik: 0 };
  if (u.penyedia === "claude" && !k.claude.model) return { ok: false, pesan: "Nama model belum diisi.", detik: 0 };
  if (u.penyedia === "openai" && !k.openai.model) return { ok: false, pesan: "Nama model belum diisi.", detik: 0 };
  if (u.penyedia === "compat" && (!k.compat.baseUrl || !k.compat.model)) {
    return { ok: false, pesan: "Alamat dan nama model wajib diisi.", detik: 0 };
  }

  const koneksi = koneksiPenyedia(u.penyedia, k);
  const baris = await Promise.all(
    koneksi.map(async (c) => {
      const t0 = Date.now();
      const dtk = () => Math.round((Date.now() - t0) / 100) / 10;
      try {
        const teks = await c.call({ prompt: PROMPT_UJI, schema: SKEMA_UJI, signal: AbortSignal.timeout(BATAS_MS) });
        try {
          JSON.parse(teks.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, "$1"));
        } catch {
          return { ok: false, teks: `${c.label}: terhubung, tetapi jawabannya bukan JSON yang valid (${dtk()} dtk).` };
        }
        return { ok: true, teks: `${c.label}: berhasil (${dtk()} dtk).` };
      } catch (err) {
        const e = err instanceof AiError ? err : new AiError("UPSTREAM", "Layanan AI tidak merespons.");
        return { ok: false, teks: `${c.label}: ${e.message}${e.detail ? ` Rincian: ${e.detail}` : ""}` };
      }
    }),
  );
  return { ok: baris.every((b) => b.ok), pesan: bersihkan(baris.map((b) => b.teks).join("\n")), detik: detik() };
}
