"use client";

import Link from "next/link";
import { useState } from "react";
import { MAPEL_LAIN, MAPEL_PER_JENJANG, WAKTU_DEFAULT } from "@/lib/data/mapel";
import { notif } from "@/lib/notif";
import { soalInputSchema, type SoalInput, type SoalOutput } from "@/lib/schemas";
import { simpanMapel } from "./mapel-tersimpan";
import { INITIAL_FORM, SoalForm, type FormState } from "./soal-form";
import { SoalPreview, type LoadingInfo } from "./soal-preview";
import { SoalUnduh } from "./soal-unduh";

type Step = 1 | 2 | 3;

/** Soal yang dibuka dari riwayat: langsung tampil di pratinjau, form terisi seperti saat dibuat. */
export type SoalAwal = { input: SoalInput; hasil: SoalOutput };

function formDariInput(i: SoalInput): FormState {
  const mapelDaftar = MAPEL_PER_JENJANG[i.jenjang].includes(i.mapel);
  return {
    jenjang: i.jenjang,
    kelas: i.kelas,
    mapel: mapelDaftar ? i.mapel : MAPEL_LAIN,
    mapelLain: mapelDaftar ? "" : i.mapel,
    topik: i.topik,
    catatan: i.catatan,
    komposisi: { ...i.komposisi },
    hotsPersen: i.hotsPersen,
    waktu: String(i.waktu),
  };
}

/**
 * HP: tiga langkah (form → pratinjau → kop dan unduh). Desktop (≥ lg): form di
 * kiri, panel kanan berganti antara pratinjau dan kop/unduh, memenuhi layar.
 */
export function SoalWizard({ awal }: { awal?: SoalAwal }) {
  const [form, setForm] = useState<FormState>(() => (awal ? formDariInput(awal.input) : INITIAL_FORM));
  const [result, setResult] = useState<SoalOutput | null>(awal?.hasil ?? null);
  // Input yang dipakai untuk `result` (form bisa berubah setelah hasil keluar).
  const [usedInput, setUsedInput] = useState<SoalInput | null>(awal?.input ?? null);
  const [step, setStep] = useState<Step>(awal ? 2 : 1);
  const [loading, setLoading] = useState(false);
  const [loadingInfo, setLoadingInfo] = useState<LoadingInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const parsed = soalInputSchema.safeParse({
      ...form,
      mapel: form.mapel === MAPEL_LAIN ? form.mapelLain : form.mapel,
      waktu: Number(form.waktu) || WAKTU_DEFAULT,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Isian form belum lengkap.");
      return;
    }
    const input = parsed.data;

    setLoading(true);
    setLoadingInfo({
      judul: input.topik,
      meta: `${input.mapel} · ${input.jenjang} ${input.kelas} · ${input.jumlah} soal`,
      topik: input.topik,
      total: input.jumlah,
      // Perkiraan kasar untuk animasi (±0,9 dtk per soal di Gemini Flash).
      etaSec: Math.round(8 + input.jumlah * 0.9),
    });
    setStep(2); // HP: langsung tampilkan animasi memuat
    try {
      const res = await fetch("/api/soal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(60_000),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const pesan = json?.error ?? "Gagal membuat soal. Coba lagi.";
        setError(pesan);
        notif.galat(pesan);
        setStep(1);
        return;
      }
      setResult(json.data as SoalOutput);
      setUsedInput(input);
      if (form.mapel === MAPEL_LAIN) simpanMapel(input.mapel);
      notif.sukses(
        json.tersimpan
          ? `${input.jumlah} soal siap dan tersimpan di Riwayat. Periksa dulu sebelum dipakai di kelas.`
          : `${input.jumlah} soal siap. Periksa dulu sebelum dipakai di kelas.`,
      );
    } catch {
      setError("Koneksi bermasalah atau terlalu lama. Coba lagi.");
      notif.galat("Koneksi bermasalah atau terlalu lama. Coba lagi.");
      setStep(1);
    } finally {
      setLoading(false);
      setLoadingInfo(null);
    }
  }

  const meta = usedInput
    ? `${usedInput.mapel} · ${usedInput.jenjang} ${usedInput.kelas} · ${usedInput.jumlah} soal · HOTS ${usedInput.hotsPersen}%`
    : "";

  const judulHp =
    step === 1
      ? "Buat soal ujian"
      : loading
        ? "Membuat soal…"
        : step === 3
          ? "Kop dan unduh"
          : (result?.judul ?? "Pratinjau");

  const back = () => setStep((s) => (s === 3 ? 2 : 1));

  return (
    <main className="flex flex-1 flex-col">
      {/* Header HP */}
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:hidden">
        {step === 1 ? (
          <Link
            href="/beranda"
            aria-label="Kembali ke beranda"
            className="flex size-11 items-center justify-center text-xl text-ink hover:text-ink"
          >
            ←
          </Link>
        ) : (
          <button
            type="button"
            aria-label={step === 3 ? "Kembali ke pratinjau" : "Kembali ke form"}
            onClick={back}
            className="flex size-11 cursor-pointer items-center justify-center text-xl"
          >
            ←
          </button>
        )}
        <h1 className="flex-1 truncate text-xl font-extrabold font-stretch-[75%] uppercase">
          {judulHp}
        </h1>
        <span className="font-mono text-xs font-semibold text-muted">{step}/3</span>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <section
          aria-label="Form soal"
          className={`${step === 1 ? "block" : "hidden"} lg:block lg:w-[420px] lg:shrink-0 lg:border-r-[1.5px] lg:border-ink`}
        >
          <h1 className="hidden border-b-[1.5px] border-ink px-7 pt-[22px] pb-[18px] text-[28px] font-black font-stretch-[70%] uppercase lg:block">
            Buat soal ujian
          </h1>
          <SoalForm
            value={form}
            onChange={(f) => {
              setForm(f);
              setError(null); // pesan lama tidak relevan lagi setelah guru mengubah isian
            }}
            onSubmit={submit}
            loading={loading}
            error={error}
            hasResult={result !== null}
          />
        </section>

        <section
          aria-label={step === 3 ? "Kop dan unduh" : "Pratinjau dokumen"}
          className={`${step >= 2 ? "flex" : "hidden"} min-w-0 flex-1 flex-col lg:flex lg:bg-desk`}
        >
          {step === 3 && result && usedInput && !loading ? (
            <SoalUnduh input={usedInput} hasil={result} onBack={() => setStep(2)} />
          ) : (
            <SoalPreview
              result={result}
              meta={meta}
              loading={loadingInfo}
              onNext={() => setStep(3)}
            />
          )}
        </section>
      </div>
    </main>
  );
}
