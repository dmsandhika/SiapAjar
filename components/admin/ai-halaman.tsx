"use client";

import { useState } from "react";
import { Field, inputCls, labelCls, primaryBtn } from "@/components/auth/field";
import { konfirmasi, notif } from "@/lib/notif";
import {
  aiSimpanSchema,
  aiUjiSchema,
  BERPIKIR_GEMINI,
  MODE_JSON_COMPAT,
  MODEL_CLAUDE,
  NAMA_PENYEDIA,
  USAHA_CLAUDE,
  type HasilUjiAi,
  type Penyedia,
  type StatusAi,
} from "@/lib/ai-pengaturan-schemas";
import { adminFetch } from "./admin-api";
import { Galat, JudulHalaman } from "./halaman";
import { useMuat } from "./use-muat";

const PENGANTAR =
  "Koneksi ke layanan AI yang membuat soal dan RPM: nyalakan atau matikan, isi kunci, pilih model, dan atur urutan percobaan. Kunci hanya disimpan di server dan tidak pernah ditampilkan lagi (hanya 4 karakter terakhir). Kolom yang dikosongkan memakai env server atau bawaan aplikasi.";

type Dasar = { aktif: boolean; kunci: string; hapusKunci: boolean };
type Isian = {
  claude: Dasar & { model: string; usaha: string };
  gemini: Dasar & { model: string; modelCadangan: string; berpikir: string };
  openai: Dasar & { model: string };
  compat: Dasar & { nama: string; url: string; model: string; modeJson: string; temperature: string; detikPerSoal: string };
};

const dariStatus = (s: StatusAi): Isian => ({
  claude: { aktif: s.claude.aktif, model: s.claude.model, usaha: s.claude.usaha, kunci: "", hapusKunci: false },
  gemini: { aktif: s.gemini.aktif, model: s.gemini.model, modelCadangan: s.gemini.modelCadangan, berpikir: s.gemini.berpikir, kunci: "", hapusKunci: false },
  openai: { aktif: s.openai.aktif, model: s.openai.model, kunci: "", hapusKunci: false },
  compat: {
    aktif: s.compat.aktif,
    nama: s.compat.nama,
    url: s.compat.url,
    model: s.compat.model,
    modeJson: s.compat.modeJson,
    temperature: s.compat.temperature,
    detikPerSoal: s.compat.detikPerSoal ? String(s.compat.detikPerSoal) : "",
    kunci: "",
    hapusKunci: false,
  },
});

/** Bentuk isian untuk divalidasi dan dikirim (angka dikonversi). */
const isianKirim = <P extends Penyedia>(p: P, i: Isian): unknown =>
  p === "compat" ? { ...i.compat, detikPerSoal: i.compat.detikPerSoal.trim() === "" ? 0 : Number(i.compat.detikPerSoal) } : i[p];

const selectCls = `${inputCls} cursor-pointer`;

export function AiHalaman() {
  const r = useMuat<StatusAi>("/api/admin/ai");
  return (
    <>
      <JudulHalaman judul="AI" pengantar={PENGANTAR} />
      {!r ? (
        <p className="text-sm text-muted">Memuat…</p>
      ) : !r.ok ? (
        <Galat>{r.error}</Galat>
      ) : (
        <FormAi awal={r.data} />
      )}
    </>
  );
}

/** Isian siap pakai untuk router gratis OpenRouter (https://openrouter.ai/openrouter/free). */
const PRESET_OPENROUTER_GRATIS = {
  nama: "OpenRouter gratis",
  url: "https://openrouter.ai/api/v1",
  model: "openrouter/free",
  modeJson: "object",
  detikPerSoal: "4",
  aktif: true,
};

function FormAi({ awal }: { awal: StatusAi }) {
  const [status, setStatus] = useState(awal);
  const [urutan, setUrutan] = useState<Penyedia[]>(awal.urutan);
  const [isian, setIsian] = useState<Isian>(() => dariStatus(awal));
  const [terbuka, setTerbuka] = useState<Partial<Record<Penyedia, boolean>>>({});
  const [busy, setBusy] = useState(false);
  const [uji, setUji] = useState<Penyedia | null>(null);
  const [hasilUji, setHasilUji] = useState<Partial<Record<Penyedia, HasilUjiAi>>>({});
  const [error, setError] = useState<string | null>(null);

  const ubah = <P extends Penyedia>(p: P, patch: Partial<Isian[P]>) => {
    setIsian((x) => ({ ...x, [p]: { ...x[p], ...patch } }));
    setHasilUji((h) => ({ ...h, [p]: undefined }));
    setError(null);
  };

  const geser = (p: Penyedia, arah: -1 | 1) => {
    setUrutan((u) => {
      const a = u.indexOf(p);
      const b = a + arah;
      if (b < 0 || b >= u.length) return u;
      const n = [...u];
      [n[a], n[b]] = [n[b], n[a]];
      return n;
    });
    setError(null);
  };

  /** Perkiraan: aktif, ada kunci, dan isian wajib terisi (isian sendiri atau nilai cadangan dari env/bawaan). */
  const lengkap = (p: Penyedia): boolean => {
    const i = isian[p];
    const s = status[p];
    const adaKunci = i.kunci !== "" || (s.kunci !== "kosong" && !i.hapusKunci);
    const model = i.model.trim() || s.bawaan.model;
    if (!i.aktif) return false;
    if (p === "gemini") return adaKunci;
    if (p === "compat") return Boolean((isian.compat.url.trim() || s.bawaan.url) && model);
    return adaKunci && Boolean(model);
  };

  async function simpan() {
    setError(null);
    const detik = isian.compat.detikPerSoal.trim();
    if (detik !== "" && !Number.isFinite(Number(detik))) return setError("Batas waktu per soal harus berupa angka.");
    const cek = aiSimpanSchema.safeParse({
      urutan,
      claude: isianKirim("claude", isian),
      gemini: isianKirim("gemini", isian),
      openai: isianKirim("openai", isian),
      compat: isianKirim("compat", isian),
    });
    if (!cek.success) return setError(cek.error.issues[0]?.message ?? "Isian tidak valid.");
    if (!urutan.some(lengkap)) {
      const ya = await konfirmasi({
        judul: "Tidak ada penyedia AI yang siap?",
        isi: "Dengan pengaturan ini tidak ada penyedia yang aktif dan lengkap. Guru tidak akan bisa membuat soal atau RPM sampai ada yang siap.",
        ya: "Tetap simpan",
        bahaya: true,
      });
      if (!ya) return;
    }
    setBusy(true);
    const res = await adminFetch<StatusAi>("/api/admin/ai", { method: "PUT", body: JSON.stringify(cek.data) });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setStatus(res.data);
    setUrutan(res.data.urutan);
    setIsian(dariStatus(res.data));
    setHasilUji({});
    notif.sukses("Pengaturan AI tersimpan.");
  }

  async function ujiKoneksi(p: Penyedia) {
    const bahan = { penyedia: p, isian: isianKirim(p, isian) };
    const cek = aiUjiSchema.safeParse(bahan);
    if (!cek.success) return setHasilUji((h) => ({ ...h, [p]: { ok: false, pesan: cek.error.issues[0]?.message ?? "Isian tidak valid.", detik: 0 } }));
    setUji(p);
    const res = await adminFetch<HasilUjiAi>("/api/admin/ai/uji", { method: "POST", body: JSON.stringify(cek.data) });
    setUji(null);
    setHasilUji((h) => ({ ...h, [p]: res.ok ? res.data : { ok: false, pesan: res.error, detik: 0 } }));
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void simpan();
      }}
      className="flex max-w-[720px] flex-col"
    >
      {!status.tabelSiap && (
        <p role="alert" className="mb-4 border-[1.5px] border-ink bg-white p-3 text-sm text-redpen-text">
          Pengaturan AI tidak bisa dibaca dari Supabase (tabelnya belum dibuat, atau sedang gangguan), jadi perubahan tidak bisa disimpan. Jalankan SQL pengaturan AI di Supabase bila belum. Sampai itu, aplikasi memakai env server seperti biasa.
        </p>
      )}
      <h3 className="text-2xl font-black font-stretch-[70%] uppercase">Urutan percobaan</h3>
      <p className="mt-1 mb-3 text-sm text-muted">
        Penyedia paling atas dicoba dulu. Bila gagal atau terlalu lama, aplikasi lanjut ke yang di bawahnya. Penyedia yang mati atau belum lengkap dilewati.
      </p>

      <ol className="flex flex-col gap-3">
        {urutan.map((p, n) => {
          const i = isian[p];
          const s = status[p];
          const siap = lengkap(p);
          const buka = terbuka[p] === true;
          const hasil = hasilUji[p];
          const kunciTeks = i.kunci !== ""
            ? "kunci baru, belum disimpan"
            : i.hapusKunci
            ? "akan dihapus saat disimpan"
            : s.kunci === "panel"
              ? `tersimpan di panel, berakhiran ${s.kunciAkhir}`
              : s.kunci === "env"
                ? `dari env server, berakhiran ${s.kunciAkhir}`
                : p === "compat"
                  ? "belum diisi (boleh kosong untuk server tanpa kunci)"
                  : "belum diisi";
          return (
            <li key={p} className="border-[1.5px] border-ink bg-white" aria-label={NAMA_PENYEDIA[p]}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3">
                <div className="flex flex-col">
                  <button
                    type="button"
                    disabled={n === 0}
                    onClick={() => geser(p, -1)}
                    aria-label={`Naikkan ${NAMA_PENYEDIA[p]}`}
                    className="h-5 w-7 cursor-pointer text-xs leading-none hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    disabled={n === urutan.length - 1}
                    onClick={() => geser(p, 1)}
                    aria-label={`Turunkan ${NAMA_PENYEDIA[p]}`}
                    className="h-5 w-7 cursor-pointer text-xs leading-none hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    ▼
                  </button>
                </div>
                <span className="font-mono text-sm font-semibold">{n + 1}</span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-xl font-black font-stretch-[70%] uppercase">{NAMA_PENYEDIA[p]}</span>
                  <span className="text-[12.5px] text-muted">
                    {!i.aktif ? "Mati" : siap ? "Siap dipakai" : "Belum lengkap"} · kunci {kunciTeks}
                  </span>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={i.aktif} onChange={(e) => ubah(p, { aktif: e.target.checked } as Partial<Isian[typeof p]>)} className="size-4 accent-ink" />
                  Aktif
                </label>
                <button
                  type="button"
                  aria-expanded={buka}
                  onClick={() => setTerbuka((t) => ({ ...t, [p]: !buka }))}
                  className="h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint"
                >
                  {buka ? "Tutup" : "Atur"}
                </button>
              </div>

              {buka && (
                <div className="border-t border-ink/20 px-3 pb-4">
                  {p === "claude" && (
                    <>
                      <Field id="ai-claude-model" label="Model" hint={`kosong = ${s.bawaan.model}`}>
                        <input id="ai-claude-model" list="ai-model-claude" value={isian.claude.model} onChange={(e) => ubah("claude", { model: e.target.value })} placeholder={s.bawaan.model} autoComplete="off" spellCheck={false} className={inputCls} />
                        <datalist id="ai-model-claude">
                          {MODEL_CLAUDE.map((m) => (
                            <option key={m} value={m} />
                          ))}
                        </datalist>
                      </Field>
                      <Field id="ai-claude-usaha" label="Tingkat usaha berpikir" hint="makin rendah makin cepat dan murah">
                        <select id="ai-claude-usaha" value={isian.claude.usaha} onChange={(e) => ubah("claude", { usaha: e.target.value })} className={selectCls}>
                          <option value="">Bawaan ({s.bawaan.usaha})</option>
                          {USAHA_CLAUDE.map((u) => (
                            <option key={u} value={u}>
                              {{ low: "Rendah (cepat)", medium: "Sedang", high: "Tinggi (lambat)" }[u]}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </>
                  )}
                  {p === "gemini" && (
                    <>
                      <Field id="ai-gemini-model" label="Model utama" hint={`kosong = ${s.bawaan.model}`}>
                        <input id="ai-gemini-model" value={isian.gemini.model} onChange={(e) => ubah("gemini", { model: e.target.value })} placeholder={s.bawaan.model} autoComplete="off" spellCheck={false} className={inputCls} />
                      </Field>
                      <Field id="ai-gemini-cadangan" label="Model cadangan" hint={`kosong = ${s.bawaan.modelCadangan}`}>
                        <input id="ai-gemini-cadangan" value={isian.gemini.modelCadangan} onChange={(e) => ubah("gemini", { modelCadangan: e.target.value })} placeholder={s.bawaan.modelCadangan} autoComplete="off" spellCheck={false} className={inputCls} />
                      </Field>
                      <Field id="ai-gemini-berpikir" label="Tingkat berpikir" hint="rendah = lebih cepat">
                        <select id="ai-gemini-berpikir" value={isian.gemini.berpikir} onChange={(e) => ubah("gemini", { berpikir: e.target.value })} className={selectCls}>
                          <option value="">Bawaan ({s.bawaan.berpikir || "none"})</option>
                          {BERPIKIR_GEMINI.map((b) => (
                            <option key={b} value={b}>
                              {{ none: "Tanpa pengaturan", low: "Rendah", medium: "Sedang", high: "Tinggi" }[b]}
                            </option>
                          ))}
                        </select>
                      </Field>
                    </>
                  )}
                  {p === "openai" && (
                    <Field id="ai-openai-model" label="Model" hint={s.bawaan.model ? `kosong = ${s.bawaan.model}` : "wajib diisi"}>
                      <input id="ai-openai-model" value={isian.openai.model} onChange={(e) => ubah("openai", { model: e.target.value })} placeholder="nama model dari platform.openai.com" autoComplete="off" spellCheck={false} className={inputCls} />
                      <span className="mt-1 block text-[12.5px] text-muted">Alamat tetap api.openai.com. Nama model yang salah akan ketahuan di Uji koneksi.</span>
                    </Field>
                  )}
                  {p === "compat" && (
                    <>
                      <div className="mt-3 flex flex-col gap-1.5 border-[1.5px] border-ink/30 bg-paper p-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => ubah("compat", PRESET_OPENROUTER_GRATIS)}
                            className="h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint"
                          >
                            Isi untuk OpenRouter (model gratis)
                          </button>
                          <span className="text-[12.5px] text-muted">Mengisi nama, alamat, model, mode JSON, dan batas waktu. API key tetap diisi sendiri dari openrouter.ai.</span>
                        </div>
                        <p className="text-[12.5px] leading-snug text-muted">
                          openrouter/free memilih satu model gratis secara acak di setiap permintaan, jadi mutu dan kecepatannya tidak tetap. Batas gratisnya kecil (sekitar 50 permintaan per hari bila saldo di bawah 10 kredit), dan satu dokumen bisa memakai beberapa permintaan. Paling cocok ditaruh paling bawah di urutan sebagai cadangan.
                        </p>
                      </div>
                      <Field id="ai-compat-nama" label="Nama tampilan" hint={`kosong = ${s.bawaan.nama}`}>
                        <input id="ai-compat-nama" value={isian.compat.nama} onChange={(e) => ubah("compat", { nama: e.target.value })} placeholder={s.bawaan.nama} autoComplete="off" className={inputCls} />
                      </Field>
                      <Field id="ai-compat-url" label="Alamat dasar (base URL)" hint={s.bawaan.url ? "kosong = dari env" : "wajib https"}>
                        <input id="ai-compat-url" value={isian.compat.url} onChange={(e) => ubah("compat", { url: e.target.value })} placeholder="https://router.contoh.com/v1" autoComplete="off" spellCheck={false} className={inputCls} />
                        <span className="mt-1 block text-[12.5px] text-muted">Harus https dan bisa dijangkau dari internet. Alamat komputer sendiri (localhost) tidak bisa dipakai dari server.</span>
                      </Field>
                      <Field id="ai-compat-model" label="Model" hint={s.bawaan.model ? `kosong = ${s.bawaan.model}` : "wajib diisi"}>
                        <input id="ai-compat-model" value={isian.compat.model} onChange={(e) => ubah("compat", { model: e.target.value })} placeholder={s.bawaan.model || "nama model"} autoComplete="off" spellCheck={false} className={inputCls} />
                      </Field>
                      <Field id="ai-compat-json" label="Mode JSON" hint="ubah bila server menolak response_format">
                        <select id="ai-compat-json" value={isian.compat.modeJson} onChange={(e) => ubah("compat", { modeJson: e.target.value })} className={selectCls}>
                          <option value="">Bawaan ({s.bawaan.modeJson})</option>
                          {MODE_JSON_COMPAT.map((m) => (
                            <option key={m} value={m}>
                              {m === "object" ? "json_object" : "Tanpa response_format"}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field id="ai-compat-suhu" label="Temperature" hint={`0 sampai 2, atau none. Kosong = ${s.bawaan.temperature}`}>
                        <input id="ai-compat-suhu" value={isian.compat.temperature} onChange={(e) => ubah("compat", { temperature: e.target.value })} placeholder={s.bawaan.temperature} autoComplete="off" className={inputCls} />
                      </Field>
                      <Field id="ai-compat-detik" label="Batas waktu per soal (detik)" hint={`kosong = ${s.bawaan.detikPerSoal}`}>
                        <input id="ai-compat-detik" inputMode="decimal" value={isian.compat.detikPerSoal} onChange={(e) => ubah("compat", { detikPerSoal: e.target.value })} placeholder={s.bawaan.detikPerSoal} autoComplete="off" className={inputCls} />
                      </Field>
                    </>
                  )}

                  <Field id={`ai-${p}-kunci`} label="API key" hint={kunciTeks}>
                    <input
                      id={`ai-${p}-kunci`}
                      type="password"
                      value={i.kunci}
                      onChange={(e) => ubah(p, { kunci: e.target.value, hapusKunci: false } as Partial<Isian[typeof p]>)}
                      placeholder={s.kunci === "kosong" ? "Tempel kunci di sini" : "Kosongkan bila tidak diubah"}
                      autoComplete="new-password"
                      spellCheck={false}
                      className={inputCls}
                    />
                  </Field>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2">
                    <button
                      type="button"
                      disabled={uji !== null}
                      onClick={() => void ujiKoneksi(p)}
                      className="h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 text-sm font-bold text-ink hover:bg-pen-tint disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {uji === p ? "Menguji…" : "Uji koneksi"}
                    </button>
                    {s.kunci === "panel" && (
                      <button
                        type="button"
                        onClick={() => ubah(p, { hapusKunci: !i.hapusKunci, kunci: "" } as Partial<Isian[typeof p]>)}
                        className="cursor-pointer text-[13px] font-semibold text-redpen-text underline"
                      >
                        {i.hapusKunci ? "Batal hapus" : "Hapus kunci dari panel"}
                      </button>
                    )}
                    <span className="text-[12.5px] text-muted">Uji memakai isian di atas, tanpa perlu menyimpan dulu.</span>
                  </div>
                  {hasil && (
                    <p role="status" className={`mt-2 flex gap-2 text-sm whitespace-pre-line ${hasil.ok ? "text-ink" : "text-redpen-text"}`}>
                      <span className="font-mono font-semibold">{hasil.ok ? "✓" : "!"}</span>
                      <span>{hasil.pesan}</span>
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="mt-5 flex gap-2 text-sm text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !status.tabelSiap} aria-busy={busy} className={`${primaryBtn} mt-6 max-w-[320px]`}>
        {busy ? "Menyimpan…" : "Simpan"}
        <span aria-hidden="true">→</span>
      </button>
      <p className={`${labelCls} mt-3 font-normal text-muted normal-case`}>
        Perubahan berlaku seketika di server ini dan dalam sekitar 30 detik di server lain.
      </p>
    </form>
  );
}
