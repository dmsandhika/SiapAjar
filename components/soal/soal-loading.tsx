"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Animasi "Bu guru sedang menulis" selama AI menyusun soal.
 * Sumber: artifact "SiapAjar animasi memuat" (SVG + satu loop rAF, tanpa library).
 *
 * Kemajuan di sini PERKIRAAN berdasarkan waktu, bukan hitungan sungguhan:
 * respons /api/soal belum di-stream. Angka berhenti di (total − 1) sampai hasil
 * datang. Setelah ada streaming, isi kotak dari soal yang selesai diparse.
 */
export function SoalLoading({
  judul,
  meta,
  topik,
  total,
  etaSec,
}: {
  judul: string;
  meta: string;
  topik: string;
  /** Jumlah soal yang diminta. */
  total: number;
  /** Perkiraan lama pembuatan (detik). */
  etaSec: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const clipId = `clip-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const NS = "http://www.w3.org/2000/svg";
    const q = <T extends Element = SVGElement>(k: string) =>
      root.querySelector(`[data-k="${k}"]`) as unknown as T;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const LOOP = 12;
    const N = Math.max(2, total);
    const TOTAL = Math.max(14, etaSec);

    const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

    // Warna dari design tokens (app/globals.css).
    const PEN = "var(--color-pen)";
    const RED = "var(--color-redpen)";
    const INK = "var(--color-ink)";

    const L = [
      { x0: 134, x1: 268, y: 222 },
      { x0: 134, x1: 256, y: 256 },
      { x0: 134, x1: 230, y: 290 },
    ];
    const OY = [236, 270];
    const OX = [142, 174, 206, 238];
    const KEY = [1, 2];
    const MARKS = [
      { x: 272, y: 225, t: "C1" },
      { x: 262, y: 259, t: "C4" },
    ];
    type Seg =
      | { a: number; b: number; k: "line" | "opts"; i: number }
      | { a: number; b: number; k: "mark" | "key"; i?: undefined };
    const SEG: Seg[] = [
      { a: 3.0, b: 4.2, k: "line", i: 0 },
      { a: 4.2, b: 4.9, k: "opts", i: 0 },
      { a: 4.9, b: 6.1, k: "line", i: 1 },
      { a: 6.1, b: 6.8, k: "opts", i: 1 },
      { a: 6.8, b: 7.8, k: "line", i: 2 },
      { a: 7.8, b: 8.6, k: "mark" },
      { a: 8.6, b: 9.2, k: "key" },
    ];
    const CHIN = { x: 216, y: 132 };

    const linesG = q("lines");
    const optsG = q("opts");
    const marksG = q("marks");

    const lines = L.map((l) => {
      const el = document.createElementNS(NS, "line");
      const len = l.x1 - l.x0;
      el.setAttribute("x1", String(l.x0));
      el.setAttribute("x2", String(l.x1));
      el.setAttribute("y1", String(l.y));
      el.setAttribute("y2", String(l.y));
      el.setAttribute("stroke-dasharray", String(len));
      el.setAttribute("stroke-dashoffset", String(len));
      linesG.appendChild(el);
      return { el, len };
    });
    const opts = OY.map((y) =>
      OX.map((x) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", String(x));
        c.setAttribute("cy", String(y));
        c.setAttribute("r", "4.2");
        c.setAttribute("fill", "none");
        c.setAttribute("stroke", PEN);
        c.setAttribute("stroke-width", "1.4");
        c.setAttribute("opacity", "0");
        optsG.appendChild(c);
        return c;
      }),
    );
    const marks = MARKS.map((m) => {
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", String(m.x));
      t.setAttribute("y", String(m.y));
      t.setAttribute("transform", `rotate(-6 ${m.x} ${m.y})`);
      t.textContent = m.t;
      t.setAttribute("opacity", "0");
      marksG.appendChild(t);
      return t;
    });
    const boxes = [...q<HTMLElement>("boxes").children] as HTMLElement[];

    function target(t: number) {
      if (t < 2.6 || t >= 11.4) return { x: CHIN.x, y: CHIN.y, red: false };
      for (const s of SEG) {
        if (t < s.a || t >= s.b) continue;
        const p = prog(t, s.a, s.b);
        if (s.k === "line") {
          const l = L[s.i];
          return { x: l.x0 + (l.x1 - l.x0) * p, y: l.y + Math.sin(p * 40) * 1.6, red: false };
        }
        if (s.k === "opts") {
          const k = Math.min(3, Math.floor(p * 4));
          return { x: OX[k] + 4, y: OY[s.i] - 1, red: false };
        }
        if (s.k === "mark") {
          const m = MARKS[p < 0.5 ? 0 : 1];
          return { x: m.x + 10 * ((p * 2) % 1), y: m.y - 3, red: true };
        }
        const r = p < 0.5 ? 0 : 1;
        return { x: OX[KEY[r]], y: OY[r], red: false };
      }
      if (t >= 2.6 && t < 3.0) return { x: L[0].x0, y: L[0].y, red: false };
      return { x: 300, y: 232, red: false };
    }

    function drawPaper(t: number) {
      lines.forEach((l, i) => {
        const s = SEG.find((g) => g.k === "line" && g.i === i)!;
        l.el.setAttribute("stroke-dashoffset", String(l.len * (1 - prog(t, s.a, s.b))));
      });
      opts.forEach((row, r) => {
        const s = SEG.find((g) => g.k === "opts" && g.i === r)!;
        row.forEach((c, k) => {
          c.setAttribute("opacity", t >= s.a + ((s.b - s.a) * k) / 4 ? "1" : "0");
          const filled = t >= 8.6 + 0.3 * r + 0.15 && k === KEY[r];
          c.setAttribute("fill", filled ? INK : "none");
          c.setAttribute("stroke", filled ? INK : PEN);
        });
      });
      marks.forEach((m, i) => m.setAttribute("opacity", t >= 7.8 + i * 0.4 + 0.3 ? "1" : "0"));
      const flip = prog(t, 10.6, 11.3);
      const back = prog(t, 11.5, 12);
      q("paper").setAttribute("transform", `translate(${flip < 1 ? -24 * flip : 0} 0)`);
      q("paper").setAttribute("opacity", String(flip < 1 ? 1 - flip : back));
    }

    const pos = { x: CHIN.x, y: CHIN.y };
    function drawPerson(t: number, tg: { red: boolean }) {
      const sh = { x: 252, y: 178 };
      const hx = pos.x + 13;
      const hy = pos.y - 17;
      const d = `M${sh.x} ${sh.y} C${sh.x + 30} ${sh.y + 32} ${hx + 32} ${hy + 12} ${hx} ${hy}`;
      q("armOut").setAttribute("d", d);
      q("armIn").setAttribute("d", d);
      q("hand").setAttribute("cx", String(hx));
      q("hand").setAttribute("cy", String(hy));
      const pen = q("pen");
      pen.setAttribute("x1", String(pos.x));
      pen.setAttribute("y1", String(pos.y));
      pen.setAttribute("x2", String(pos.x + 16));
      pen.setAttribute("y2", String(pos.y - 26));
      pen.setAttribute("stroke", tg.red ? RED : PEN);
      const thinking = t < 2.6 || t >= 11.4;
      const ex = thinking ? 2.5 : clamp((pos.x - 200) / 30, -2.5, 2.5);
      const ey = thinking ? -3 : 2;
      q("eyes").setAttribute("transform", `translate(${ex} ${ey})`);
      q("head").setAttribute("transform", `rotate(${thinking ? -5 : 4} 200 130)`);
      q("mouth").setAttribute("d", thinking ? "M195 119 Q200 117 205 119" : "M194 118 Q200 122 206 118");
      const bo =
        t < 2.6
          ? Math.min(prog(t, 0.1, 0.4), 1 - prog(t, 2.3, 2.6))
          : Math.min(prog(t, 11.5, 11.8), 1);
      q("bubble").setAttribute("opacity", String(bo));
      const bulbOn = t >= 1.8 && t < 2.6;
      q("bulb").setAttribute("opacity", bulbOn ? "1" : "0");
      q("dots").setAttribute("opacity", bulbOn ? "0" : "1");
      [...q("dots").children].forEach((c, i) =>
        c.setAttribute("r", String(2.4 + 1.2 * Math.max(0, Math.sin(t * 6 - i * 0.9)))),
      );
    }

    // Perkiraan: berhenti di N−1 sampai respons datang (komponen dilepas).
    const count = (E: number) =>
      E >= TOTAL
        ? N - 1
        : Math.min(N - 1, Math.floor(N * (1 - Math.pow(1 - clamp((E - 2.6) / (TOTAL - 4)), 1.6))));

    function status(E: number, t: number): [string, string] {
      const n = count(E);
      if (E >= TOTAL) {
        return ["Memeriksa kunci dan kisi-kisi", `Soal ${n} dari ${N} · masih disusun, mohon tunggu`];
      }
      let m: string;
      if (E > TOTAL - 4.5) m = "Menyusun kisi-kisi";
      else if (t < 2.6 || t >= 11.4) m = E < 3 ? `Membaca topik: ${topik}` : "Memikirkan soal berikutnya";
      else if (t >= 7.8 && t < 8.6) m = "Menandai level kognitif";
      else if (t >= 8.6 && t < 10.6) m = "Menyusun kunci jawaban";
      else m = `Menulis soal ${Math.min(N, n + 1)}`;
      return [m, `Soal ${n} dari ${N} · sekitar ${Math.max(1, Math.ceil(TOTAL - E))} detik lagi`];
    }

    const msgEl = q<HTMLElement>("msg");
    const subEl = q<HTMLElement>("sub");
    const start = performance.now();
    let last = start;
    let lastMsg = "";
    let lastSub = "";
    let raf = 0;

    function frame(now: number) {
      const E = (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = reduce ? 9.4 : E % LOOP;
      const tg = target(t);
      const k = reduce ? 1 : Math.min(1, dt * 16);
      pos.x += (tg.x - pos.x) * k;
      pos.y += (tg.y - pos.y) * k;
      drawPaper(t);
      drawPerson(t, tg);
      const [m, s] = status(E, t);
      if (m !== lastMsg) {
        msgEl.textContent = m;
        lastMsg = m;
      }
      if (s !== lastSub) {
        subEl.textContent = s;
        lastSub = s;
      }
      const lit = Math.round((count(E) / N) * boxes.length);
      boxes.forEach((b, i) => b.classList.toggle("is-on", i < lit));
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      linesG.replaceChildren();
      optsG.replaceChildren();
      marksG.replaceChildren();
    };
  }, [total, etaSec, topik]);

  return (
    <div className="flex flex-1 items-start justify-center px-0 lg:px-8 lg:py-10">
      <div
        ref={rootRef}
        className="w-full border-[1.5px] border-ink bg-paper lg:max-w-[460px]"
      >
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-ink px-4 py-3">
          <b className="truncate text-lg font-extrabold font-stretch-[75%] uppercase">{judul}</b>
          <span className="shrink-0 font-mono text-xs text-muted uppercase">{meta}</span>
        </div>

        <svg
          viewBox="0 0 400 320"
          className="block h-auto w-full bg-desk"
          role="img"
          aria-label="Ilustrasi guru berhijab menulis soal di kertas"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width="400" height="190" />
            </clipPath>
          </defs>
          <rect x="0" y="0" width="400" height="190" fill="var(--color-paper)" />
          <g stroke="var(--color-line)" strokeWidth="1">
            <line x1="0" y1="40" x2="400" y2="40" />
            <line x1="0" y1="80" x2="400" y2="80" />
            <line x1="0" y1="120" x2="400" y2="120" />
            <line x1="0" y1="160" x2="400" y2="160" />
          </g>
          <line x1="58" y1="0" x2="58" y2="190" stroke="var(--color-margin)" strokeWidth="1.5" />

          <g clipPath={`url(#${clipId})`}>
            <path d="M128 196 C134 160 160 146 200 144 C240 146 266 160 272 196 Z" fill="#fff" stroke="var(--color-ink)" strokeWidth="2.2" />
            <path d="M200 150 L200 190" stroke="var(--color-line)" strokeWidth="1.5" />
            <path d="M160 98 C158 58 242 58 240 98 C244 124 252 150 262 166 C236 176 164 176 138 166 C148 150 156 124 160 98 Z" fill="var(--color-pen)" stroke="var(--color-ink)" strokeWidth="2.2" />
            <g data-k="head">
              <ellipse cx="200" cy="104" rx="24" ry="27" fill="#E9BE98" stroke="var(--color-ink)" strokeWidth="2" />
              <path d="M176 96 C178 74 222 74 224 96" fill="var(--color-pen)" />
              <g data-k="eyes" fill="var(--color-ink)">
                <circle cx="191" cy="105" r="2.3" />
                <circle cx="209" cy="105" r="2.3" />
              </g>
              <g fill="none" stroke="var(--color-ink)" strokeWidth="1.6">
                <circle cx="191" cy="105" r="7" />
                <circle cx="209" cy="105" r="7" />
                <line x1="198" y1="105" x2="202" y2="105" />
              </g>
              <path data-k="mouth" d="M194 118 Q200 122 206 118" fill="none" stroke="var(--color-ink)" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </g>

          <rect x="0" y="190" width="400" height="130" fill="var(--color-desk)" />
          <line x1="0" y1="190" x2="400" y2="190" stroke="var(--color-ink)" strokeWidth="2.2" />
          <path d="M96 214 C118 204 132 204 150 210" fill="none" stroke="var(--color-ink)" strokeWidth="12" strokeLinecap="round" />
          <path d="M96 214 C118 204 132 204 150 210" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />

          <g data-k="paper">
            <rect x="118" y="204" width="172" height="106" fill="#fff" stroke="var(--color-bubble)" strokeWidth="1.2" />
            <text x="124" y="224" fontFamily="var(--font-plex-mono), monospace" fontSize="8" fill="var(--color-muted)">1</text>
            <text x="124" y="258" fontFamily="var(--font-plex-mono), monospace" fontSize="8" fill="var(--color-muted)">2</text>
            <text x="124" y="292" fontFamily="var(--font-plex-mono), monospace" fontSize="8" fill="var(--color-muted)">3</text>
            <g data-k="lines" stroke="var(--color-pen)" strokeWidth="2" strokeLinecap="round" fill="none" />
            <g data-k="opts" />
            <g data-k="marks" fontFamily="var(--font-plex-mono), monospace" fontSize="9" fontWeight="600" fill="var(--color-redpen)" />
          </g>

          <path data-k="armOut" fill="none" stroke="var(--color-ink)" strokeWidth="14" strokeLinecap="round" />
          <path data-k="armIn" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
          <line data-k="pen" stroke="var(--color-pen)" strokeWidth="4" strokeLinecap="round" />
          <circle data-k="hand" r="7.5" fill="#E9BE98" stroke="var(--color-ink)" strokeWidth="2" />

          <g data-k="bubble" opacity="0">
            <circle cx="236" cy="76" r="3" fill="#fff" stroke="var(--color-ink)" strokeWidth="1.6" />
            <circle cx="248" cy="64" r="5" fill="#fff" stroke="var(--color-ink)" strokeWidth="1.6" />
            <ellipse cx="282" cy="42" rx="32" ry="22" fill="#fff" stroke="var(--color-ink)" strokeWidth="1.8" />
            <g data-k="dots" fill="var(--color-ink)">
              <circle cx="270" cy="43" r="3" />
              <circle cx="282" cy="43" r="3" />
              <circle cx="294" cy="43" r="3" />
            </g>
            <g data-k="bulb" opacity="0" transform="translate(282 42)">
              <path d="M-7 4 C-13 -2 -10 -13 0 -13 C10 -13 13 -2 7 4 L5 8 L-5 8 Z" fill="none" stroke="var(--color-pen)" strokeWidth="2" />
              <line x1="-4" y1="11" x2="4" y2="11" stroke="var(--color-pen)" strokeWidth="2" />
              <g stroke="var(--color-redpen)" strokeWidth="1.8" strokeLinecap="round">
                <line x1="-16" y1="-8" x2="-20" y2="-10" />
                <line x1="16" y1="-8" x2="20" y2="-10" />
                <line x1="0" y1="-17" x2="0" y2="-20" />
              </g>
            </g>
          </g>
        </svg>

        <div className="border-t-[1.5px] border-ink px-[18px] pt-4 pb-5">
          <div data-k="msg" role="status" aria-live="polite" className="min-h-7 text-xl font-extrabold font-stretch-[75%] uppercase">
            Membaca topik: {topik}
          </div>
          <div data-k="sub" className="mt-0.5 font-mono text-[12.5px] text-muted">
            Soal 0 dari {total}
          </div>
          <div data-k="boxes" aria-hidden="true" className="mt-3.5 grid grid-cols-20 gap-[3px]">
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} className="h-3.5 border-[1.2px] border-muted [&.is-on]:border-ink [&.is-on]:bg-ink" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
