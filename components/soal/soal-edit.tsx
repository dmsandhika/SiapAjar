"use client";

import { useState } from "react";
import { notasiKeUnicode } from "@/lib/notasi";
import { bersihkanTeksAi } from "@/lib/rumus";
import type { SoalItem } from "@/lib/schemas";

const LETTERS = ["A", "B", "C", "D"];
const fieldCls =
  "w-full border-[1.5px] border-ink bg-white px-2.5 py-2 text-[15px] leading-normal outline-none focus:border-pen";
const labelCls = "font-mono text-xs font-semibold uppercase";
const aksiCls =
  "h-9 cursor-pointer border-[1.5px] border-ink bg-paper px-3 font-mono text-xs font-semibold uppercase hover:bg-pen-tint";

/** Edit manual satu soal. Level, indikator, dan jenis tidak diubah di sini. */
export function SoalEdit({
  s,
  onSimpan,
  onBatal,
}: {
  s: SoalItem;
  onSimpan: (baru: SoalItem) => void;
  onBatal: () => void;
}) {
  const pg = s.jenis === "pilihan_ganda";
  const [pertanyaan, setPertanyaan] = useState(s.pertanyaan);
  const [opsi, setOpsi] = useState<string[]>(() => (pg ? [0, 1, 2, 3].map((i) => s.opsi?.[i] ?? "") : []));
  const [jawaban, setJawaban] = useState(s.jawaban);
  const [pembahasan, setPembahasan] = useState(s.pembahasan);
  const [galat, setGalat] = useState<string | null>(null);

  function simpan() {
    const p = pertanyaan.trim();
    const j = jawaban.trim();
    const b = pembahasan.trim();
    if (p.length < 5) return setGalat("Pertanyaan minimal 5 huruf.");
    if (pg) {
      if (opsi.some((o) => !o.trim())) return setGalat("Keempat pilihan jawaban harus diisi.");
      if (!LETTERS.includes(j)) return setGalat("Pilih kunci jawaban A, B, C, atau D.");
    } else if (!j) {
      return setGalat(s.jenis === "isian" ? "Kunci jawaban wajib diisi." : "Poin jawaban wajib diisi.");
    }
    if (!b) return setGalat("Pembahasan wajib diisi.");
    // Sama seperti hasil AI: blok rumus $$…$$ dipertahankan, LaTeX di luar blok diratakan ke teks biasa.
    onSimpan({
      ...s,
      pertanyaan: bersihkanTeksAi(p).trim(),
      opsi: pg ? opsi.map((o) => bersihkanTeksAi(o).trim()) : s.opsi,
      jawaban: pg ? j : notasiKeUnicode(j).trim(),
      pembahasan: bersihkanTeksAi(b).trim(),
    });
  }

  const id = `edit-${s.nomor}`;
  return (
    <article className="flex flex-col gap-3 border-b border-line bg-pen-tint/40 py-4">
      <h3 className="text-[26px] leading-none font-black font-stretch-[70%]">
        {String(s.nomor).padStart(2, "0")} <span className="font-mono text-xs font-semibold text-muted uppercase">Edit soal</span>
      </h3>

      <label htmlFor={`${id}-p`} className={labelCls}>Pertanyaan</label>
      <textarea id={`${id}-p`} rows={4} maxLength={2000} value={pertanyaan} onChange={(e) => setPertanyaan(e.target.value)} className={fieldCls} />
      <p className="-mt-1.5 text-xs leading-snug text-muted">
        Rumus bertingkat (pecahan bersusun, integral, matriks) ditulis dengan LaTeX di antara <code className="font-mono">$$</code> dan <code className="font-mono">$$</code>, di baris sendiri, mis. <code className="font-mono">$$\frac{"{a}{b}"}$$</code>. Rumus sederhana cukup ditulis biasa, mis. x².
      </p>

      {pg && (
        <fieldset className="flex flex-col gap-2">
          <legend className={`${labelCls} mb-1`}>Pilihan jawaban (pilih bulatan untuk kunci)</legend>
          {opsi.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name={`${id}-kunci`}
                checked={jawaban === LETTERS[i]}
                onChange={() => setJawaban(LETTERS[i])}
                aria-label={`Jadikan ${LETTERS[i]} kunci jawaban`}
                className="size-5 shrink-0 accent-[#14161a]"
              />
              <span className="w-4 font-mono text-xs font-semibold">{LETTERS[i]}</span>
              <input
                value={o}
                maxLength={400}
                onChange={(e) => setOpsi(opsi.map((x, k) => (k === i ? e.target.value : x)))}
                aria-label={`Pilihan ${LETTERS[i]}`}
                className="h-10 min-w-0 flex-1 border-[1.5px] border-ink bg-white px-2.5 text-[15px] outline-none focus:border-pen"
              />
            </div>
          ))}
        </fieldset>
      )}

      {!pg && (
        <>
          <label htmlFor={`${id}-j`} className={labelCls}>
            {s.jenis === "isian" ? "Kunci jawaban" : "Poin jawaban"}
          </label>
          <textarea id={`${id}-j`} rows={s.jenis === "esai" ? 4 : 2} maxLength={2000} value={jawaban} onChange={(e) => setJawaban(e.target.value)} className={fieldCls} />
        </>
      )}

      <label htmlFor={`${id}-b`} className={labelCls}>Pembahasan</label>
      <textarea id={`${id}-b`} rows={3} maxLength={2000} value={pembahasan} onChange={(e) => setPembahasan(e.target.value)} className={fieldCls} />

      {galat && (
        <p role="alert" className="text-sm font-semibold text-redpen-text">
          {galat}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={simpan} className={`${aksiCls} bg-pen text-white hover:bg-pen-dark`}>
          Simpan
        </button>
        <button type="button" onClick={onBatal} className={aksiCls}>
          Batal
        </button>
      </div>
    </article>
  );
}
