"use client";

import Link from "next/link";
import { useState } from "react";
import { WAKTU_DEFAULT } from "@/lib/data/mapel";
import { soalInputSchema, type SoalOutput } from "@/lib/schemas";
import { INITIAL_FORM, SoalForm, type FormState } from "./soal-form";
import { SoalPreview } from "./soal-preview";

/**
 * HP: dua langkah (form → pratinjau). Desktop (≥ lg): form dan pratinjau
 * berdampingan memenuhi lebar layar.
 */
export function SoalWizard() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [result, setResult] = useState<SoalOutput | null>(null);
  const [meta, setMeta] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const parsed = soalInputSchema.safeParse({
      ...form,
      waktu: Number(form.waktu) || WAKTU_DEFAULT,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Isian form belum lengkap.");
      return;
    }
    const input = parsed.data;

    setLoading(true);
    try {
      const res = await fetch("/api/soal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(60_000),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error ?? "Gagal membuat soal. Coba lagi.");
        return;
      }
      setResult(json.data as SoalOutput);
      setMeta(
        `${input.mapel} · ${input.jenjang} ${input.kelas} · ${input.jumlah} soal · HOTS ${input.hotsPersen}%`,
      );
      setStep(2);
    } catch {
      setError("Koneksi bermasalah atau terlalu lama. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col">
      {/* Header HP */}
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:hidden">
        {step === 1 ? (
          <Link
            href="/"
            aria-label="Kembali ke beranda"
            className="flex size-11 items-center justify-center text-xl text-ink hover:text-ink"
          >
            ←
          </Link>
        ) : (
          <button
            type="button"
            aria-label="Kembali ke form"
            onClick={() => setStep(1)}
            className="flex size-11 cursor-pointer items-center justify-center text-xl"
          >
            ←
          </button>
        )}
        <h1 className="flex-1 text-xl font-extrabold font-stretch-[75%] uppercase">
          {step === 1 ? "Buat soal ujian" : (result?.judul ?? "Pratinjau")}
        </h1>
        <span className="font-mono text-xs font-semibold text-muted">
          {step}/2
        </span>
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
            onChange={setForm}
            onSubmit={submit}
            loading={loading}
            error={error}
            hasResult={result !== null}
          />
        </section>

        <section
          aria-label="Pratinjau dokumen"
          aria-live="polite"
          className={`${step === 2 ? "flex" : "hidden"} min-w-0 flex-1 flex-col lg:flex lg:bg-desk`}
        >
          <SoalPreview result={result} meta={meta} />
        </section>
      </div>
    </main>
  );
}
