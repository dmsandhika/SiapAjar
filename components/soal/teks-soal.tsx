"use client";

import "katex/dist/katex.min.css";
import { useEffect, useState } from "react";
import { notasiKeUnicode } from "@/lib/notasi";
import { adaRumus, pecahRumus } from "@/lib/rumus";

type Katex = typeof import("katex").default;

// KaTeX (±280 KB) dimuat sekali, dan hanya bila ada soal yang memuat rumus bertingkat.
let katexPromise: Promise<Katex> | null = null;
const muatKatex = () => (katexPromise ??= import("katex").then((m) => m.default));

/** Satu blok rumus. Selama KaTeX dimuat (atau bila rumus tidak bisa dibaca) tampil teks datar. */
function Rumus({ latex, kiri }: { latex: string; kiri: boolean }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    muatKatex()
      .then((k) => {
        if (batal) return;
        try {
          // Opsi (rata kiri): rumus sebaris bergaya "display" supaya sejajar dengan huruf opsinya.
          // Soal dan pembahasan: blok di tengah baris sendiri.
          setHtml(
            kiri
              ? k.renderToString(`\\displaystyle ${latex}`, { displayMode: false, throwOnError: true, strict: "ignore", trust: false })
              : k.renderToString(latex, { displayMode: true, throwOnError: true, strict: "ignore", trust: false }),
          );
        } catch {
          setHtml(null); // LaTeX tidak terbaca: tetap tampil sebagai teks datar
        }
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [latex, kiri]);

  if (html && kiri) return <span className="inline-block max-w-full overflow-x-auto overflow-y-hidden align-middle" dangerouslySetInnerHTML={{ __html: html }} />;
  return html ? (
    <span className="block overflow-x-auto overflow-y-hidden py-1 text-center [&_.katex-display]:m-0" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span className={`block py-1 ${kiri ? "text-left" : "text-center"}`}>{notasiKeUnicode(latex)}</span>
  );
}

/**
 * Teks soal, dengan blok rumus ($$…$$) digambar sebagai rumus sungguhan. Teks tanpa rumus
 * ditampilkan apa adanya. `kiri`: rumus rata kiri (untuk opsi pilihan ganda).
 */
export function TeksSoal({ teks, kiri = false }: { teks: string; kiri?: boolean }) {
  if (!adaRumus(teks)) return <>{teks}</>;
  return (
    <>
      {pecahRumus(teks).map((b, i) =>
        b.jenis === "teks" ? <span key={i}>{b.isi}</span> : <Rumus key={`${i}:${b.latex}`} latex={b.latex} kiri={kiri} />,
      )}
    </>
  );
}
