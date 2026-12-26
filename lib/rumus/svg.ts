/**
 * LaTeX → gambar vektor (SVG) untuk PDF. pdfmake tidak punya mesin rumus, jadi tiap rumus digambar
 * MathJax menjadi SVG dan ditempel sebagai gambar. MathJax (±2 MB, berkas siap-pakai di
 * public/mathjax/tex-svg.js) dimuat hanya bila dokumen berisi rumus.
 */

export type GambarRumus = {
  svg: string;
  /** Lebar dan tinggi dalam satuan em (kali ukuran huruf = ukuran di halaman). */
  lebarEm: number;
  tinggiEm: number;
};

type MathJaxBrowser = {
  tex2svg: (latex: string, opsi: { display: boolean }) => Element;
  startup: { promise: Promise<unknown> };
};
declare global {
  interface Window {
    MathJax?: unknown;
  }
}

type Konversi = (latex: string) => string;
let siap: Promise<Konversi> | null = null;

function muat(): Promise<Konversi> {
  return (async () => {
    const sudah = (window.MathJax as MathJaxBrowser | undefined)?.tex2svg;
    if (!sudah) {
      // Dikonfigurasi sebelum berkas dimuat; autoload/require dimatikan karena memuat paket lain dari jaringan.
      window.MathJax = {
        options: { enableMenu: false },
        tex: { packages: { "[-]": ["autoload", "require"] } },
        svg: { fontCache: "none" },
        startup: { typeset: false },
      };
      await new Promise<void>((selesai, gagal) => {
        const s = document.createElement("script");
        s.src = "/mathjax/tex-svg.js";
        s.async = true;
        s.onload = () => selesai();
        s.onerror = () => gagal(new Error("MathJax gagal dimuat"));
        document.head.appendChild(s);
      });
    }
    const mj = window.MathJax as MathJaxBrowser;
    await mj.startup.promise;
    return (latex) => {
      const node = mj.tex2svg(latex, { display: true });
      if (node.querySelector('[data-mml-node="merror"], [data-mjx-error]')) throw new Error("LaTeX tidak terbaca");
      const svg = node.querySelector("svg");
      if (!svg) throw new Error("MathJax tidak menghasilkan SVG");
      return svg.outerHTML;
    };
  })();
}

/** Rumus LaTeX → SVG hitam siap pasang di pdfmake; null bila gagal (pemanggil memakai teks datar). */
export async function latexKeSvg(latex: string): Promise<GambarRumus | null> {
  try {
    siap ??= muat();
    const mentah = (await siap)(latex);
    const vb = /viewBox="\s*(-?[\d.]+)\s+(-?[\d.]+)\s+([\d.]+)\s+([\d.]+)\s*"/.exec(mentah);
    if (!vb) return null;
    const [x, y, w, h] = [vb[1], vb[2], vb[3], vb[4]];
    const svg = mentah
      .replace(/currentColor/g, "#000000")
      .replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">`);
    return { svg, lebarEm: parseFloat(w) / 1000, tinggiEm: parseFloat(h) / 1000 };
  } catch (e) {
    // LaTeX yang tidak terbaca hanya berarti rumus itu jatuh ke teks datar; selain itu (MathJax gagal dimuat) dilaporkan.
    if (!(e instanceof Error && e.message === "LaTeX tidak terbaca")) {
      console.warn("Rumus gagal digambar untuk PDF; dipakai teks datar.", e);
      siap = null; // coba muat ulang pada rumus berikutnya
    }
    return null;
  }
}

export async function petaSvg(daftar: string[]): Promise<Map<string, GambarRumus>> {
  const peta = new Map<string, GambarRumus>();
  await Promise.all(
    daftar.map(async (latex) => {
      const g = await latexKeSvg(latex);
      if (g) peta.set(latex, g);
    }),
  );
  return peta;
}
