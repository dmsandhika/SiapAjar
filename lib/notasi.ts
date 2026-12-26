/**
 * Jaring pengaman notasi. Prompt meminta AI menulis rumus sebagai teks Unicode, tetapi model
 * sesekali tetap memakai LaTeX ($x^2$, \frac{a}{b}, \sqrt{x}, \times ...). Dokumen Word dan PDF
 * hanya menampilkan teks biasa, jadi sisa LaTeX itu diubah ke padanan Unicode di sini, sebelum
 * soal disimpan. Teks yang tidak mengandung LaTeX tidak diubah sama sekali.
 */

const SIMBOL: Record<string, string> = {
  times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", ast: "∗", circ: "°", degree: "°",
  leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡", sim: "∼", propto: "∝",
  infty: "∞", partial: "∂", nabla: "∇", sum: "∑", prod: "∏", int: "∫", therefore: "∴", angle: "∠",
  perp: "⊥", parallel: "∥", in: "∈", notin: "∉", subset: "⊂", supset: "⊃", cup: "∪", cap: "∩", emptyset: "∅",
  forall: "∀", exists: "∃", ldots: "…", dots: "…", cdots: "…",
  to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒", Leftarrow: "⇐", leftrightarrow: "↔",
  Leftrightarrow: "⇔", rightleftharpoons: "⇌", uparrow: "↑", downarrow: "↓",
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η",
  theta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ",
  sigma: "σ", tau: "τ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  quad: " ", qquad: " ", space: " ", newline: " ",
};

// Fungsi matematika: cukup dibuang garis miringnya (\sin → sin).
const NAMA_FUNGSI = new Set(["sin", "cos", "tan", "cot", "sec", "csc", "log", "ln", "lim", "exp", "min", "max", "arcsin", "arccos", "arctan", "sinh", "cosh", "tanh"]);

// Perintah yang hanya membungkus teks: ambil isinya.
const PEMBUNGKUS = new Set(["text", "mathrm", "mathbf", "mathit", "textbf", "textit", "operatorname", "boldsymbol", "mathcal", "mathbb", "bar", "hat", "tilde", "overline", "underline", "mbox", "textrm"]);

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "−": "⁻", n: "ⁿ", x: "ˣ" };
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", "−": "₋", n: "ₙ", x: "ₓ" };

const sebagian = (t: string, peta: Record<string, string>): string | null => {
  let out = "";
  for (const c of t) {
    const m = peta[c];
    if (!m) return null;
    out += m;
  }
  return out;
};

/** Baca satu argumen mulai dari `i`: grup {…} (bersarang) atau satu token. */
function bacaArgumen(s: string, i: number): [string, number] {
  while (s[i] === " ") i++;
  if (s[i] === "{") {
    let dalam = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === "\\") { j++; continue; }
      if (s[j] === "{") dalam++;
      else if (s[j] === "}" && --dalam === 0) return [s.slice(i + 1, j), j + 1];
    }
    return [s.slice(i + 1), s.length]; // kurung tidak tertutup: ambil sisanya
  }
  if (s[i] === "\\") {
    const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i));
    return m ? [m[0], i + m[0].length] : ["", i];
  }
  return i < s.length ? [s[i], i + 1] : ["", i];
}

/** Isi teks dengan semua yang ada di dalam tanda kurung dibuang. */
function luarKurung(t: string): string {
  let dalam = 0;
  let out = "";
  for (const c of t) {
    if (c === "(") dalam++;
    else if (c === ")") dalam = Math.max(0, dalam - 1);
    else if (dalam === 0) out += c;
  }
  return out;
}

/** Satu suku (tanpa operator di luar kurung): tidak perlu dikurung saat jadi pembilang/penyebut. */
const sederhana = (t: string) => /^[-−]?[\p{L}\p{N}.,²³¹⁰⁴-⁹πº°√ⁿˣ]*$/u.test(luarKurung(t));
const bungkus = (t: string) => (sederhana(t) ? t : `(${t})`);

function ubah(s: string): string {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const c = s[i];

    if (c === "\\") {
      const m = /^\\([A-Za-z]+|[\s\S])/.exec(s.slice(i));
      if (!m) { i++; continue; }
      const nama = m[1];
      i += m[0].length;

      if (nama === "frac" || nama === "dfrac" || nama === "tfrac") {
        const [a, j] = bacaArgumen(s, i);
        const [b, k] = bacaArgumen(s, j);
        out += `${bungkus(ubah(a).trim())}/${bungkus(ubah(b).trim())}`;
        i = k;
      } else if (nama === "sqrt") {
        let akar = "";
        if (s[i] === "[") {
          const tutup = s.indexOf("]", i);
          if (tutup > i) { akar = s.slice(i + 1, tutup).trim(); i = tutup + 1; }
        }
        const [a, j] = bacaArgumen(s, i);
        const isi = ubah(a).trim();
        const tanda = akar === "" || akar === "2" ? "√" : akar === "3" ? "∛" : akar === "4" ? "∜" : `${sebagian(akar, SUP) ?? `^${akar}`}√`;
        out += `${tanda}${bungkus(isi)}`;
        i = j;
      } else if (nama === "vec" || nama === "overrightarrow") {
        const [a, j] = bacaArgumen(s, i);
        out += `${/[^\s(]$/.test(out) ? " " : ""}vektor ${ubah(a).trim()}`;
        i = j;
      } else if (PEMBUNGKUS.has(nama)) {
        const [a, j] = bacaArgumen(s, i);
        out += ubah(a);
        i = j;
      } else if (nama === "left" || nama === "right") {
        if (s[i] === ".") i++; // \left. / \right. = pembatas kosong
      } else if (nama in SIMBOL) {
        out += SIMBOL[nama];
      } else if (NAMA_FUNGSI.has(nama)) {
        out += nama;
      } else if (nama === "\\" || nama === "," || nama === ";" || nama === ":" || nama === " ") {
        out += " ";
      } else if (nama === "!") {
        // spasi negatif: dibuang
      } else if (/^[A-Za-z]+$/.test(nama)) {
        out += nama; // perintah tak dikenal: tampilkan namanya saja, tanpa garis miring
      } else {
        out += nama; // \% \& \# \_ \$ \{ \} → karakternya
      }
      continue;
    }

    // Pangkat: x^2, x^{-3}, 10^{-3}, x^\circ
    if (c === "^" && i > 0 && !/\s/.test(s[i - 1])) {
      const sisa = s.slice(i + 1);
      const polos = /^[+-]?\d+|^[A-Za-z]/.exec(sisa);
      if (sisa[0] === "{" || sisa[0] === "\\" || polos) {
        let t: string;
        let j: number;
        if (sisa[0] === "{" || sisa[0] === "\\") {
          const [a, k] = bacaArgumen(s, i + 1);
          t = ubah(a).trim();
          j = k;
        } else {
          t = polos![0];
          j = i + 1 + t.length;
        }
        if (t === "°") out += "°";
        else out += sebagian(t, SUP) ?? (t.length > 1 ? `^(${t})` : `^${t}`);
        i = j;
        continue;
      }
    }

    // Indeks bawah: H_2O, x_{max}, v_0. Garis bawah isian (____) dan kata bergaris bawah dibiarkan.
    if (c === "_" && i > 0 && /[\p{L}\p{N})\]]/u.test(s[i - 1]) && s[i + 1] !== "_") {
      const sisa = s.slice(i + 1);
      const polos = /^\d+/.exec(sisa) ?? /^[A-Za-z](?![A-Za-z])/.exec(sisa);
      if (sisa[0] === "{" || polos) {
        let t: string;
        let j: number;
        if (sisa[0] === "{") {
          const [a, k] = bacaArgumen(s, i + 1);
          t = ubah(a).trim();
          j = k;
        } else {
          t = polos![0];
          j = i + 1 + t.length;
        }
        out += sebagian(t, SUB) ?? t; // indeks selain angka ditulis datar (Ek, Ep, v0)
        i = j;
        continue;
      }
    }

    out += c;
    i++;
  }
  return out;
}

const KURUNG_MATRIKS: Record<string, [string, string]> = {
  pmatrix: ["(", ")"], bmatrix: ["[", "]"], Bmatrix: ["{", "}"], vmatrix: ["|", "|"], Vmatrix: ["‖", "‖"], matrix: ["", ""],
};

/** \begin{pmatrix}…\end{pmatrix}, cases, align: ditulis datar, baris dipisah ";" (cadangan bila rumus sungguhan gagal). */
function ratakanLingkungan(teks: string): string {
  return teks.replace(/\\begin\{(\w+)\*?\}([\s\S]*?)\\end\{\1\*?\}/g, (_, env: string, isi: string) => {
    const baris = isi
      .split("\\\\")
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) => r.split("&").map((c) => c.trim()));
    if (env === "cases") return `{ ${baris.map((r) => r.join(", ")).join("; ")} }`;
    const [buka, tutup] = KURUNG_MATRIKS[env] ?? ["", ""];
    return `${buka}${baris.map((r) => r.join(" ")).join("; ")}${tutup}`;
  });
}

/** Ubah sisa LaTeX di teks soal menjadi teks Unicode biasa. Teks tanpa LaTeX dikembalikan apa adanya. */
export function notasiKeUnicode(teks: string): string {
  if (!/[\\$^_]/.test(teks)) return teks;
  const tanpaPenanda = teks
    .replace(/\$\$([\s\S]+?)\$\$/g, "$1")
    .replace(/\$(?=\S)([^$\n]*?\S)\$/g, "$1")
    .replace(/\\[()[\]]/g, "");
  return ubah(ratakanLingkungan(tanpaPenanda));
}
