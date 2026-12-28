import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import {
  BAWAAN_AI,
  BERPIKIR_GEMINI,
  hostTerlarang,
  MODE_JSON_COMPAT,
  PENYEDIA,
  USAHA_CLAUDE,
  type AiSimpan,
  type Penyedia,
  type StatusAi,
  type StatusPenyedia,
} from "@/lib/ai-pengaturan-schemas";

// Pengaturan koneksi AI disimpan di tabel ai_pengaturan (hanya terbaca oleh server), seperti kunci Midtrans.
// Kunci TIDAK PERNAH dikirim ke browser (panel hanya menerima 4 karakter terakhir) dan tidak pernah masuk log.
// Nilai yang dipakai: isian panel, lalu env server, lalu bawaan kode. Selama panel kosong, perilaku sama seperti dulu (env).

type Baris = {
  urutan_diatur: boolean;
  urutan: string[];
  claude_aktif: boolean;
  claude_key: string;
  claude_model: string;
  claude_usaha: string;
  gemini_aktif: boolean;
  gemini_key: string;
  gemini_model: string;
  gemini_model_cadangan: string;
  gemini_berpikir: string;
  openai_aktif: boolean;
  openai_key: string;
  openai_model: string;
  compat_aktif: boolean;
  compat_nama: string;
  compat_url: string;
  compat_key: string;
  compat_model: string;
  compat_mode_json: string;
  compat_temperature: string;
  compat_detik_per_soal: number;
};
const KOSONG: Baris = {
  urutan_diatur: false,
  urutan: ["gemini", "compat", "claude", "openai"],
  claude_aktif: true,
  claude_key: "",
  claude_model: "",
  claude_usaha: "",
  gemini_aktif: true,
  gemini_key: "",
  gemini_model: "",
  gemini_model_cadangan: "",
  gemini_berpikir: "",
  openai_aktif: true,
  openai_key: "",
  openai_model: "",
  compat_aktif: true,
  compat_nama: "",
  compat_url: "",
  compat_key: "",
  compat_model: "",
  compat_mode_json: "",
  compat_temperature: "",
  compat_detik_per_soal: 0,
};

/** Nilai akhir yang dipakai adapter (memuat kunci: jangan kirim ke browser atau log). */
export type KonfigAi = {
  urutan: Penyedia[];
  claude: { aktif: boolean; key: string; model: string; usaha: "low" | "medium" | "high" };
  gemini: { aktif: boolean; key: string; baseUrl: string; model: string; modelCadangan: string; berpikir: string };
  openai: { aktif: boolean; key: string; baseUrl: string; model: string };
  compat: {
    aktif: boolean;
    key: string;
    baseUrl: string;
    model: string;
    nama: string;
    modeJson: "object" | "none";
    /** null = jangan kirim temperature. */
    temperature: number | null;
    perSoalMs: number;
  };
};

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta";
const pilih = (panel: string | undefined, env: string | undefined, bawaan = "") => (panel ?? "").trim() || (env ?? "").trim() || bawaan;
const dalam = <T extends string>(daftar: readonly T[], nilai: string, bawaan: T): T => (daftar as readonly string[]).includes(nilai) ? (nilai as T) : bawaan;

function urutanEfektif(b: Baris, env: NodeJS.ProcessEnv): Penyedia[] {
  const valid = (u: string[]) => u.filter((x): x is Penyedia => (PENYEDIA as readonly string[]).includes(x));
  if (b.urutan_diatur) {
    const u = [...new Set(valid(b.urutan))];
    for (const p of PENYEDIA) if (!u.includes(p)) u.push(p);
    return u;
  }
  const u = [...new Set(valid((env.AI_PROVIDER_ORDER || "gemini,compat").split(",").map((s) => s.trim().toLowerCase())))];
  // Penyedia baru (Claude, OpenAI) otomatis di belakang bila belum disebut, supaya kunci dari panel langsung terpakai.
  for (const p of ["claude", "openai"] as const) if (!u.includes(p)) u.push(p);
  return u;
}

function suhu(panel: string, env: string | undefined): number | null {
  const t = pilih(panel, env, BAWAAN_AI.compat.temperature);
  if (t === "none") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : Number(BAWAAN_AI.compat.temperature);
}

export function resolve(b: Baris, env: NodeJS.ProcessEnv): KonfigAi {
  return {
    urutan: urutanEfektif(b, env),
    claude: {
      aktif: b.claude_aktif,
      key: pilih(b.claude_key, env.ANTHROPIC_API_KEY),
      model: pilih(b.claude_model, env.ANTHROPIC_MODEL, BAWAAN_AI.claude.model),
      usaha: dalam(USAHA_CLAUDE, pilih(b.claude_usaha, env.ANTHROPIC_EFFORT), BAWAAN_AI.claude.usaha),
    },
    gemini: {
      aktif: b.gemini_aktif,
      key: pilih(b.gemini_key, env.GEMINI_API_KEY),
      baseUrl: pilih("", env.GEMINI_BASE_URL, GEMINI_URL).replace(/\/+$/, ""),
      model: pilih(b.gemini_model, env.GEMINI_MODEL, BAWAAN_AI.gemini.model),
      modelCadangan: pilih(b.gemini_model_cadangan, env.GEMINI_FALLBACK_MODEL, BAWAAN_AI.gemini.modelCadangan),
      berpikir: b.gemini_berpikir || (env.GEMINI_THINKING_LEVEL ?? BAWAAN_AI.gemini.berpikir),
    },
    openai: {
      aktif: b.openai_aktif,
      key: pilih(b.openai_key, env.OPENAI_API_KEY),
      baseUrl: pilih("", env.OPENAI_BASE_URL, BAWAAN_AI.openai.url).replace(/\/+$/, ""),
      model: pilih(b.openai_model, env.OPENAI_MODEL),
    },
    compat: {
      aktif: b.compat_aktif,
      key: pilih(b.compat_key, env.AI_COMPAT_API_KEY),
      baseUrl: pilih(b.compat_url, env.AI_COMPAT_BASE_URL).replace(/\/+$/, ""),
      model: pilih(b.compat_model, env.AI_COMPAT_MODEL),
      nama: pilih(b.compat_nama, env.AI_COMPAT_NAME, BAWAAN_AI.compat.nama),
      modeJson: dalam(MODE_JSON_COMPAT, b.compat_mode_json || (env.AI_COMPAT_JSON_MODE === "none" ? "none" : "object"), "object"),
      temperature: suhu(b.compat_temperature, env.AI_COMPAT_TEMPERATURE),
      perSoalMs: b.compat_detik_per_soal > 0 ? b.compat_detik_per_soal * 1000 : Number(env.AI_COMPAT_TIMEOUT_PER_SOAL_MS) || BAWAAN_AI.compat.detikPerSoal * 1000,
    },
  };
}

/** Aktif dan isian wajibnya lengkap: layak dicoba saat membuat dokumen. */
export function penyediaSiap(k: KonfigAi, p: Penyedia): boolean {
  switch (p) {
    case "claude":
      return k.claude.aktif && !!k.claude.key && !!k.claude.model;
    case "gemini":
      return k.gemini.aktif && !!k.gemini.key;
    case "openai":
      return k.openai.aktif && !!k.openai.key && !!k.openai.model;
    case "compat":
      return k.compat.aktif && !!k.compat.baseUrl && !!k.compat.model;
  }
}

// ---- Baca (cache 30 detik) ---------------------------------------------------------------------

type Muat = { b: Baris; tabelSiap: boolean };
const TTL_MS = 30_000;
const g = globalThis as unknown as { __siapajarAi?: { c: (Muat & { at: number }) | null; p: Promise<Muat> | null } };
const holder = (g.__siapajarAi ??= { c: null, p: null });

async function bacaDb(segar: boolean): Promise<Muat> {
  const admin = getAdminClient();
  if (!admin) return { b: KOSONG, tabelSiap: false };
  const { data, error } = await admin.from("ai_pengaturan").select("*").eq("id", 1).maybeSingle();
  if (error) {
    console.warn("[ai] gagal membaca pengaturan:", error.message); // pesan galat saja, tidak pernah isi kunci
    // Membuat dokumen tetap memakai pengaturan terakhir yang berhasil dibaca (gangguan DB jangan sampai mematikan AI).
    // Panel admin tidak: ia harus tahu bahwa tabel tidak terbaca, bukan menampilkan data lama.
    if (!segar && holder.c) return { b: holder.c.b, tabelSiap: holder.c.tabelSiap };
    return { b: holder.c?.b ?? KOSONG, tabelSiap: false };
  }
  if (!data) return { b: KOSONG, tabelSiap: true };
  const d = data as Partial<Baris>;
  return { b: { ...KOSONG, ...d, compat_detik_per_soal: Number(d.compat_detik_per_soal) || 0 }, tabelSiap: true };
}

async function muat(segar = false): Promise<Muat> {
  if (!segar) {
    if (holder.c && Date.now() - holder.c.at < TTL_MS) return holder.c;
    if (holder.p) return holder.p; // permintaan paralel berbagi satu pembacaan
  }
  const p = bacaDb(segar);
  if (!segar) holder.p = p;
  try {
    const hasil = await p;
    holder.c = { ...hasil, at: Date.now() };
    return hasil;
  } finally {
    if (!segar) holder.p = null;
  }
}

/** Nilai akhir untuk dipakai membuat koneksi. */
export async function getKonfigAi(segar = false): Promise<KonfigAi> {
  return resolve((await muat(segar)).b, process.env);
}

// ---- Status untuk panel admin ------------------------------------------------------------------

export async function statusAi(): Promise<StatusAi> {
  const { b, tabelSiap } = await muat(true);
  const env = process.env;
  const k = resolve(b, env);
  const kb = resolve(KOSONG, env); // nilai cadangan (env atau bawaan) bila isian panel dikosongkan
  const st = (panel: string, key: string, p: Penyedia, bawaan: Record<string, string>): StatusPenyedia => ({
    kunci: panel ? "panel" : key ? "env" : "kosong",
    kunciAkhir: key.slice(-4),
    siap: penyediaSiap(k, p),
    bawaan,
  });
  return {
    tabelSiap,
    urutan: k.urutan,
    urutanDiatur: b.urutan_diatur,
    claude: {
      aktif: b.claude_aktif,
      model: b.claude_model,
      usaha: dalam(["", ...USAHA_CLAUDE] as const, b.claude_usaha, ""),
      ...st(b.claude_key, k.claude.key, "claude", { model: kb.claude.model, usaha: kb.claude.usaha }),
    },
    gemini: {
      aktif: b.gemini_aktif,
      model: b.gemini_model,
      modelCadangan: b.gemini_model_cadangan,
      berpikir: dalam(["", ...BERPIKIR_GEMINI] as const, b.gemini_berpikir, ""),
      ...st(b.gemini_key, k.gemini.key, "gemini", { model: kb.gemini.model, modelCadangan: kb.gemini.modelCadangan, berpikir: kb.gemini.berpikir }),
    },
    openai: {
      aktif: b.openai_aktif,
      model: b.openai_model,
      ...st(b.openai_key, k.openai.key, "openai", { model: kb.openai.model, url: kb.openai.baseUrl }),
    },
    compat: {
      aktif: b.compat_aktif,
      nama: b.compat_nama,
      url: b.compat_url,
      model: b.compat_model,
      modeJson: dalam(["", ...MODE_JSON_COMPAT] as const, b.compat_mode_json, ""),
      temperature: b.compat_temperature,
      detikPerSoal: b.compat_detik_per_soal,
      ...st(b.compat_key, k.compat.key, "compat", {
        nama: kb.compat.nama,
        url: kb.compat.baseUrl,
        model: kb.compat.model,
        modeJson: kb.compat.modeJson,
        temperature: kb.compat.temperature === null ? "none" : String(kb.compat.temperature),
        detikPerSoal: String(kb.compat.perSoalMs / 1000),
      }),
    },
  };
}

// ---- Simpan ------------------------------------------------------------------------------------

/** Alamat penyedia dari panel: wajib https dan bukan jaringan lokal/internal (kecuali dev atau AI_IZINKAN_LOKAL=1). */
export function periksaUrl(url: string, env: NodeJS.ProcessEnv = process.env): string | null {
  if (!url) return null;
  if (env.AI_IZINKAN_LOKAL === "1" || env.NODE_ENV !== "production") return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return "Alamat tidak valid.";
  }
  if (u.protocol !== "https:") return "Alamat harus memakai https://.";
  if (hostTerlarang(url)) return "Alamat ini mengarah ke jaringan lokal atau internal, tidak diizinkan.";
  return null;
}

type Kolom = Partial<Baris>;
const kunciBaru = (typed: string, hapus: boolean, lama: string) => typed || (hapus ? "" : lama);

function kolomPenyedia<P extends Penyedia>(p: P, i: AiSimpan[P], lama: Baris): Kolom {
  switch (p) {
    case "claude": {
      const x = i as AiSimpan["claude"];
      return { claude_aktif: x.aktif, claude_model: x.model, claude_usaha: x.usaha, claude_key: kunciBaru(x.kunci, x.hapusKunci, lama.claude_key) };
    }
    case "gemini": {
      const x = i as AiSimpan["gemini"];
      return {
        gemini_aktif: x.aktif,
        gemini_model: x.model,
        gemini_model_cadangan: x.modelCadangan,
        gemini_berpikir: x.berpikir,
        gemini_key: kunciBaru(x.kunci, x.hapusKunci, lama.gemini_key),
      };
    }
    case "openai": {
      const x = i as AiSimpan["openai"];
      return { openai_aktif: x.aktif, openai_model: x.model, openai_key: kunciBaru(x.kunci, x.hapusKunci, lama.openai_key) };
    }
    default: {
      const x = i as AiSimpan["compat"];
      return {
        compat_aktif: x.aktif,
        compat_nama: x.nama,
        compat_url: x.url.replace(/\/+$/, ""),
        compat_model: x.model,
        compat_mode_json: x.modeJson,
        compat_temperature: x.temperature,
        compat_detik_per_soal: x.detikPerSoal,
        compat_key: kunciBaru(x.kunci, x.hapusKunci, lama.compat_key),
      };
    }
  }
}

/** Menyimpan pengaturan. Kunci kosong = tidak diubah. Mengembalikan pesan galat bila ditolak. */
export async function simpanAi(p: AiSimpan, adminId: string): Promise<{ ok: true; diubah: string[] } | { ok: false; error: string }> {
  const admin = getAdminClient();
  if (!admin) return { ok: false, error: "Supabase belum dikonfigurasi." };
  const { b: lama, tabelSiap } = await muat(true);
  if (!tabelSiap) return { ok: false, error: "Pengaturan AI tidak bisa dibaca dari Supabase. Pastikan SQL pengaturan AI sudah dijalankan, lalu coba lagi." };
  const salahUrl = periksaUrl(p.compat.url);
  if (salahUrl) return { ok: false, error: `OpenAI-compatible: ${salahUrl}` };

  const baru: Baris = { ...lama, urutan_diatur: true, urutan: p.urutan };
  for (const nama of PENYEDIA) Object.assign(baru, kolomPenyedia(nama, p[nama], lama));

  // Catatan audit: nama bagian yang berubah. Isi kunci tidak pernah dicatat.
  const diubah: string[] = [];
  if (!lama.urutan_diatur || lama.urutan.join() !== baru.urutan.join()) diubah.push(`urutan: ${baru.urutan.join(" > ")}`);
  for (const nama of PENYEDIA) {
    const kol = kolomPenyedia(nama, p[nama], lama);
    for (const [kolom, nilai] of Object.entries(kol) as [keyof Baris, Baris[keyof Baris]][]) {
      if (nilai === lama[kolom]) continue;
      const bagian = String(kolom).slice(nama.length + 1);
      diubah.push(bagian === "key" ? `${nama}: kunci ${nilai ? "diubah" : "dihapus"}` : `${nama}: ${bagian} -> ${String(nilai).slice(0, 80) || "(kosong)"}`);
    }
  }

  const { error } = await admin.from("ai_pengaturan").upsert({ id: 1, ...baru, updated_at: new Date().toISOString(), updated_by: adminId });
  if (error) {
    console.warn("[ai] gagal menyimpan pengaturan:", error.message);
    return { ok: false, error: "Gagal menyimpan. Pastikan SQL pengaturan AI sudah dijalankan di Supabase." };
  }
  holder.c = { b: baru, tabelSiap: true, at: Date.now() };
  return { ok: true, diubah };
}

/** Nilai akhir bila isian form satu penyedia diterapkan di atas yang tersimpan (untuk uji koneksi, tanpa menyimpan). */
export async function konfigDenganIsian<P extends Penyedia>(p: P, isian: AiSimpan[P]): Promise<KonfigAi> {
  const { b } = await muat(true);
  return resolve({ ...b, ...kolomPenyedia(p, isian, b) }, process.env);
}

