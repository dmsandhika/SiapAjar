/** Penanda tempat sementara saat data dimuat: ukurannya mengikuti isi aslinya agar halaman tidak melompat. */
export function Kerangka({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse bg-desk motion-reduce:animate-none ${className}`} />;
}
