// Logo SiapAjar: mata pena + wordmark huruf kecil.
// Sumber desain: canvas "SiapAjar UI", artboard "Modern 2" (B. Mata pena).

/** Ikon mata pena saja. Warna mengikuti `currentColor` untuk badan, `hole` untuk lubang dan garis. */
export function LogoMark({
  size = 32,
  className,
  body = "var(--color-pen)",
  hole = "#fff",
}: {
  size?: number;
  className?: string;
  body?: string;
  hole?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M50 94 L20 52 C20 30 33 10 50 10 C67 10 80 30 80 52 Z"
        fill={body}
        stroke={body}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="46" r="8" fill={hole} />
      <path d="M50 56 L50 86" stroke={hole} strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

/** Ikon + wordmark. `size` = tinggi ikon dalam px; teks mengikuti. */
export function Logo({ size = 30, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.32em] ${className}`}>
      <LogoMark size={size} />
      <span
        className="font-logo leading-none font-extrabold tracking-[-0.045em] text-ink"
        style={{ fontSize: size * 0.95 }}
      >
        siap<span className="text-pen">ajar</span>
      </span>
    </span>
  );
}

/** Penanda kecil bahwa aplikasi masih tahap pengembangan. */
export function BetaTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`border border-ink-soft px-1.5 py-px font-mono text-[10px] font-semibold tracking-[0.5px] text-ink-soft uppercase ${className}`}
    >
      Beta
    </span>
  );
}
