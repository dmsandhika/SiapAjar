"use client";

import { useState } from "react";
import { buildKisiKisi, isHots, NAMA_LEVEL } from "@/lib/kisi-kisi";
import { SoalLoading } from "./soal-loading";
import type { SoalItem, SoalOutput } from "@/lib/schemas";

const TABS = [
  { id: "soal", label: "Soal" },
  { id: "kunci", label: "Kunci" },
  { id: "kisi", label: "Kisi-kisi" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const LETTERS = ["A", "B", "C", "D"];

function LevelBadge({ level }: { level: SoalItem["level"] }) {
  return isHots(level) ? (
    <span className="bg-redpen px-1.5 py-[3px] font-mono text-[11px] font-semibold text-white">
      {level} HOTS
    </span>
  ) : (
    <span className="border border-bubble px-1.5 py-0.5 font-mono text-[11px] font-semibold text-muted uppercase">
      {level} {NAMA_LEVEL[level]}
    </span>
  );
}

function SoalCard({ s }: { s: SoalItem }) {
  return (
    <article className="border-b border-line pt-4 pb-[18px]">
      <div className="mb-2 flex items-center gap-2.5">
        <span className="text-[26px] leading-none font-black font-stretch-[70%]">
          {String(s.nomor).padStart(2, "0")}
        </span>
        <LevelBadge level={s.level} />
      </div>
      <p className="mb-3 text-base leading-normal whitespace-pre-line">
        {s.pertanyaan}
      </p>
      {s.jenis === "pilihan_ganda" && s.opsi ? (
        <ol className="grid list-none gap-2.5 p-0 text-[15px] sm:grid-cols-2">
          {s.opsi.map((teks, i) => {
            const kunci = LETTERS[i] === s.jawaban;
            return (
              <li
                key={i}
                className={`flex items-start gap-[9px] ${kunci ? "font-bold" : ""}`}
              >
                <span
                  aria-label={kunci ? `Kunci jawaban ${LETTERS[i]}` : undefined}
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                    kunci
                      ? "bg-ink text-white"
                      : "border-[1.5px] border-bubble text-muted"
                  }`}
                >
                  {LETTERS[i]}
                </span>
                <span className="pt-px">{teks}</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="font-mono text-xs text-muted uppercase">
          {s.jenis === "isian" ? "Isian singkat" : "Esai"}
        </p>
      )}
    </article>
  );
}

function KunciList({ soal }: { soal: SoalItem[] }) {
  return (
    <ol className="list-none p-0">
      {soal.map((s) => (
        <li
          key={s.nomor}
          className="grid grid-cols-[44px_1fr] gap-x-3 border-b border-line py-3.5"
        >
          <span className="text-[26px] leading-none font-black font-stretch-[70%]">
            {String(s.nomor).padStart(2, "0")}
          </span>
          <div className="flex flex-col gap-1.5">
            <p className="text-[15px] font-bold">
              {s.jenis === "pilihan_ganda" ? `Jawaban: ${s.jawaban}` : s.jawaban}
            </p>
            <p className="text-sm leading-normal text-ink-soft">{s.pembahasan}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function KisiKisiTable({ soal }: { soal: SoalItem[] }) {
  const rows = buildKisiKisi(soal);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-sm">
        <thead>
          <tr className="border-y-[1.5px] border-ink text-left font-mono text-[11.5px] tracking-[0.5px] text-muted uppercase">
            <th className="py-2.5 pr-3 font-semibold">Indikator</th>
            <th className="w-20 py-2.5 pr-3 font-semibold">Level</th>
            <th className="w-28 py-2.5 font-semibold">Nomor soal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.indikator}|${r.level}`} className="border-b border-line align-top">
              <td className="py-3 pr-3">{r.indikator}</td>
              <td
                className={`py-3 pr-3 font-mono text-xs font-semibold ${
                  isHots(r.level) ? "text-redpen-text" : "text-muted"
                }`}
              >
                {r.level}
              </td>
              <td className="py-3 font-mono text-xs">{r.nomor.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type LoadingInfo = {
  judul: string;
  meta: string;
  topik: string;
  total: number;
  etaSec: number;
};

export function SoalPreview({
  result,
  meta,
  loading,
  onNext,
}: {
  result: SoalOutput | null;
  meta: string;
  /** Lanjut ke langkah kop dan unduh. */
  onNext: () => void;
  /** Diisi selama soal dibuat: menggantikan pratinjau dengan animasi memuat. */
  loading: LoadingInfo | null;
}) {
  const [tab, setTab] = useState<TabId>("soal");

  if (loading) return <SoalLoading {...loading} />;

  if (!result) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 py-16 text-center lg:min-h-[480px]">
        <span aria-hidden="true" className="font-mono text-sm text-bubble">
          — — —
        </span>
        <p className="max-w-[280px] text-[15px] leading-normal text-muted">
          Pratinjau soal akan muncul di sini setelah form diisi dan dibuat.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-line bg-paper px-5 py-2.5 font-mono text-[11.5px] text-muted uppercase lg:px-7">
        {result.judul} · {meta}
      </div>

      <div
        role="tablist"
        aria-label="Bagian dokumen"
        className="grid grid-cols-3 border-b-[1.5px] border-ink bg-paper lg:flex lg:w-fit lg:border-[1.5px] lg:m-4 lg:ml-7"
      >
        {TABS.map((t, i) => {
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`h-[46px] cursor-pointer text-[15px] font-stretch-[75%] tracking-[0.4px] uppercase lg:h-10 lg:px-4 lg:text-sm ${
                i ? "border-l border-line lg:border-l-[1.5px] lg:border-ink" : ""
              } ${on ? "bg-ink font-extrabold text-white" : "font-bold text-ink"}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="flex-1 bg-paper px-5 pb-40 lg:mx-7 lg:mb-8 lg:max-w-[760px] lg:bg-white lg:px-10 lg:pt-4 lg:pb-8 lg:ring-1 lg:ring-line"
      >
        {tab === "soal" && result.soal.map((s) => <SoalCard key={s.nomor} s={s} />)}
        {tab === "kunci" && <KunciList soal={result.soal} />}
        {tab === "kisi" && <KisiKisiTable soal={result.soal} />}

        <p className="mt-5 flex gap-2 text-[13px] text-redpen-text">
          <span className="font-mono font-semibold">!</span>
          Periksa kembali sebelum dipakai di kelas.
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t-[1.5px] border-ink bg-paper px-5 pt-3 pb-5 lg:static lg:mx-7 lg:mb-8 lg:max-w-[760px] lg:border-0 lg:bg-transparent lg:p-0">
        <button
          type="button"
          onClick={onNext}
          className="flex h-[54px] w-full cursor-pointer items-center justify-between bg-pen px-[18px] text-[19px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark lg:h-[52px] lg:text-lg"
        >
          Lanjut ke unduh
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
