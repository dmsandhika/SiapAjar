/**
 * LaTeX → persamaan asli Word (OMML). KaTeX mengubah LaTeX menjadi MathML, lalu MathML itu
 * diterjemahkan ke OMML di sini. Semua yang belum didukung melempar galat, supaya pemanggil
 * memakai teks datar sebagai cadangan, bukan menghasilkan dokumen yang rusak.
 */

const NS_M = "http://schemas.openxmlformats.org/officeDocument/2006/math";
const NS_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FONT = '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr>';
const TEGAK = '<m:sty m:val="p"/>';

const NARY = new Set(["∑", "∏", "∐", "∫", "∬", "∭", "∮", "∯", "∰", "⋃", "⋂"]);
const RELASI = new Set(["=", "≠", "<", ">", "≤", "≥", "≈", "≡", "∼", "≃", "∝", "→", "⇒", "←", "⇐", "↔", "⇔", "⟶", "⇌"]);
const FUNGSI_LIMIT = new Set(["lim", "max", "min", "sup", "inf", "limsup", "liminf"]);
const TAK_TERLIHAT = /[⁡⁢⁣⁤​]/g;
const BAR_ATAS = new Set(["‾", "¯", "―"]);
const AKSEN: Record<string, string> = { "ˉ": "̅", "^": "̂", "ˆ": "̂", "~": "̃", "˜": "̃", "˙": "̇", "¨": "̈", "´": "́", "`": "̀", "→": "⃗", "⃗": "⃗" };

class TidakDidukung extends Error {}

const anak = (el: Element): Element[] => Array.from(el.children);
const nama = (el: Element) => el.localName.toLowerCase();
const isi = (el: Element) => (el.textContent ?? "").replace(TAK_TERLIHAT, "");

function lari(teks: string, sifat = ""): string {
  if (teks === "") return "";
  return `<m:r>${sifat ? `<m:rPr>${sifat}</m:rPr>` : ""}${FONT}<m:t xml:space="preserve">${esc(teks)}</m:t></m:r>`;
}

/** Kumpulan anak sebagai satu argumen (isi <m:e>, <m:num>, <m:sub>, ...). */
const arg = (el: Element | undefined) => (el ? urut([el]) : "");

const adalahFence = (el: Element | undefined) => !!el && nama(el) === "mo" && el.getAttribute("fence") === "true";
const adalahRelasi = (el: Element) => nama(el) === "mo" && RELASI.has(isi(el));

type Nary = { chr: string; sub?: Element; sup?: Element; tumpuk: boolean };

/** Sigma, produk, dan gabungan/irisan besar: batas ditaruh di atas dan bawah; integral di samping. */
const BATAS_ATAS_BAWAH = new Set(["∑", "∏", "∐", "⋃", "⋂"]);

function bacaNary(el: Element): Nary | null {
  const d = bacaNaryMentah(el);
  return d && BATAS_ATAS_BAWAH.has(d.chr) ? { ...d, tumpuk: true } : d;
}

function bacaNaryMentah(el: Element): Nary | null {
  const n = nama(el);
  if (n === "mo") return NARY.has(isi(el)) ? { chr: isi(el), tumpuk: false } : null;
  const a = anak(el);
  if (!a[0] || nama(a[0]) !== "mo" || !NARY.has(isi(a[0]))) return null;
  const chr = isi(a[0]);
  if (n === "msub") return { chr, sub: a[1], tumpuk: false };
  if (n === "msup") return { chr, sup: a[1], tumpuk: false };
  if (n === "msubsup") return { chr, sub: a[1], sup: a[2], tumpuk: false };
  if (n === "munder") return { chr, sub: a[1], tumpuk: true };
  if (n === "mover") return { chr, sup: a[1], tumpuk: true };
  if (n === "munderover") return { chr, sub: a[1], sup: a[2], tumpuk: true };
  return null;
}

function buatNary(d: Nary, badan: string): string {
  const sembunyi = (ada: boolean, tag: string) => (ada ? "" : `<m:${tag} m:val="1"/>`);
  return (
    `<m:nary><m:naryPr><m:chr m:val="${esc(d.chr)}"/><m:limLoc m:val="${d.tumpuk ? "undOvr" : "subSup"}"/><m:grow m:val="1"/>` +
    `${sembunyi(!!d.sub, "subHide")}${sembunyi(!!d.sup, "supHide")}</m:naryPr>` +
    `<m:sub>${arg(d.sub)}</m:sub><m:sup>${arg(d.sup)}</m:sup><m:e>${badan}</m:e></m:nary>`
  );
}

/** Nama fungsi pembatas (lim, max, ...) di dasar msub/munder? */
function fungsiLimit(base: Element | undefined): string | null {
  if (!base) return null;
  const t = isi(base).trim();
  return FUNGSI_LIMIT.has(t) ? t : null;
}

function kurung(el: Element): string {
  const a = anak(el);
  const buka = isi(a[0]);
  const adaTutup = a.length >= 3 && adalahFence(a[a.length - 1]);
  const tutup = adaTutup ? isi(a[a.length - 1]) : "";
  const tengah = a.slice(1, adaTutup ? -1 : undefined);
  return `<m:d><m:dPr><m:begChr m:val="${esc(buka)}"/><m:endChr m:val="${esc(tutup)}"/></m:dPr><m:e>${urut(tengah)}</m:e></m:d>`;
}

function tabel(el: Element): string {
  const baris = anak(el).filter((r) => nama(r) === "mtr");
  if (baris.length === 0) throw new TidakDidukung("mtable kosong");
  const kolom = Math.max(...baris.map((r) => anak(r).length));
  const rata = (el.getAttribute("columnalign") ?? "center").split(/\s+/)[0] === "left" ? "left" : "center";
  const mr = baris
    .map((r) => {
      const sel = anak(r).map((c) => `<m:e>${urut(anak(c))}</m:e>`);
      while (sel.length < kolom) sel.push("<m:e/>");
      return `<m:mr>${sel.join("")}</m:mr>`;
    })
    .join("");
  return (
    `<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${kolom}"/><m:mcJc m:val="${rata}"/></m:mcPr></m:mc></m:mcs></m:mPr>${mr}</m:m>`
  );
}

function satu(el: Element): string {
  const a = anak(el);
  switch (nama(el)) {
    case "math":
      return urut(a);
    case "mrow":
      return adalahFence(a[0]) ? kurung(el) : urut(a);
    case "mstyle":
    case "mpadded":
    case "semantics":
      return urut(nama(el) === "semantics" ? a.slice(0, 1) : a);
    case "annotation":
    case "mphantom":
      return "";
    case "mi": {
      const t = isi(el);
      return lari(t, t.length > 1 || el.getAttribute("mathvariant") === "normal" ? TEGAK : "");
    }
    case "mn":
      return lari(isi(el));
    case "mo":
      return lari(isi(el));
    case "mtext":
      return lari(isi(el).replace(/ /g, " "), "<m:nor/>");
    case "mspace": {
      const lebar = parseFloat(el.getAttribute("width") ?? "0");
      return lebar >= 1 ? lari(" ", "<m:nor/>") : "";
    }
    case "mfrac": {
      const tanpaGaris = /^0(\.0+)?(px|em)?$/.test(el.getAttribute("linethickness") ?? "");
      return `<m:f><m:fPr><m:type m:val="${tanpaGaris ? "noBar" : "bar"}"/></m:fPr><m:num>${arg(a[0])}</m:num><m:den>${arg(a[1])}</m:den></m:f>`;
    }
    case "msqrt":
      return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${urut(a)}</m:e></m:rad>`;
    case "mroot":
      return `<m:rad><m:radPr/><m:deg>${arg(a[1])}</m:deg><m:e>${arg(a[0])}</m:e></m:rad>`;
    case "msup":
      return `<m:sSup><m:sSupPr/><m:e>${arg(a[0])}</m:e><m:sup>${arg(a[1])}</m:sup></m:sSup>`;
    case "msub": {
      const f = fungsiLimit(a[0]);
      if (f) return `<m:limLow><m:limLowPr/><m:e>${lari(f, TEGAK)}</m:e><m:lim>${arg(a[1])}</m:lim></m:limLow>`;
      return `<m:sSub><m:sSubPr/><m:e>${arg(a[0])}</m:e><m:sub>${arg(a[1])}</m:sub></m:sSub>`;
    }
    case "msubsup":
      return `<m:sSubSup><m:sSubSupPr/><m:e>${arg(a[0])}</m:e><m:sub>${arg(a[1])}</m:sub><m:sup>${arg(a[2])}</m:sup></m:sSubSup>`;
    case "munder": {
      const f = fungsiLimit(a[0]);
      const dasar = f ? lari(f, TEGAK) : arg(a[0]);
      return `<m:limLow><m:limLowPr/><m:e>${dasar}</m:e><m:lim>${arg(a[1])}</m:lim></m:limLow>`;
    }
    case "mover": {
      const tanda = a[1] && nama(a[1]) === "mo" ? isi(a[1]) : "";
      if (BAR_ATAS.has(tanda)) return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr><m:e>${arg(a[0])}</m:e></m:bar>`;
      if (el.getAttribute("accent") === "true" && tanda) {
        return `<m:acc><m:accPr><m:chr m:val="${esc(AKSEN[tanda] ?? tanda)}"/></m:accPr><m:e>${arg(a[0])}</m:e></m:acc>`;
      }
      return `<m:limUpp><m:limUppPr/><m:e>${arg(a[0])}</m:e><m:lim>${arg(a[1])}</m:lim></m:limUpp>`;
    }
    case "munderover":
      return (
        `<m:limUpp><m:limUppPr/><m:e><m:limLow><m:limLowPr/><m:e>${arg(a[0])}</m:e><m:lim>${arg(a[1])}</m:lim></m:limLow></m:e>` +
        `<m:lim>${arg(a[2])}</m:lim></m:limUpp>`
      );
    case "mtable":
      return tabel(el);
    default:
      throw new TidakDidukung(`elemen ${nama(el)} belum didukung`);
  }
}

/** Urutan elemen sejajar: operator besar (∑ ∫ ∏) menelan elemen sesudahnya sampai tanda relasi sebagai badannya. */
function urut(nodes: Element[]): string {
  let out = "";
  for (let i = 0; i < nodes.length; i++) {
    const nary = bacaNary(nodes[i]);
    if (nary) {
      let j = i + 1;
      while (j < nodes.length && !adalahRelasi(nodes[j])) j++;
      out += buatNary(nary, urut(nodes.slice(i + 1, j)));
      i = j - 1;
      continue;
    }
    out += satu(nodes[i]);
  }
  return out;
}

/** MathML (hasil KaTeX) → isi <m:oMath>. Melempar galat bila ada elemen yang belum didukung. */
export function mathmlKeOmml(mathml: string): string {
  const dok = new DOMParser().parseFromString(mathml, "application/xml");
  const galat = dok.getElementsByTagName("parsererror")[0];
  if (galat || !dok.documentElement) throw new TidakDidukung("MathML tidak terbaca");
  const hasil = satu(dok.documentElement);
  if (hasil.trim() === "") throw new TidakDidukung("rumus kosong");
  return hasil;
}

/** Rumus LaTeX → string `<m:oMath>` siap disisipkan di paragraf Word; null bila gagal. */
export async function latexKeOmml(latex: string): Promise<string | null> {
  try {
    const katex = (await import("katex")).default;
    const html = katex.renderToString(latex, { output: "mathml", throwOnError: true, strict: "ignore", trust: false });
    const m = /<math[\s\S]*<\/math>/.exec(html);
    if (!m) return null;
    const mathml = m[0].replace(/ xmlns="[^"]*"/, "");
    return `<m:oMath xmlns:m="${NS_M}" xmlns:w="${NS_W}">${mathmlKeOmml(mathml)}</m:oMath>`;
  } catch {
    return null;
  }
}

/** Siapkan OMML untuk banyak rumus sekaligus. Rumus yang gagal tidak ada di peta (pemakai memakai teks datar). */
export async function petaOmml(daftar: string[]): Promise<Map<string, string>> {
  const peta = new Map<string, string>();
  await Promise.all(
    daftar.map(async (latex) => {
      const x = await latexKeOmml(latex);
      if (x) peta.set(latex, x);
    }),
  );
  return peta;
}
