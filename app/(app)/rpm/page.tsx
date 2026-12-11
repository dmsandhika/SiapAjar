import Link from "next/link";

// Placeholder: desain RPM belum ada (lihat docs/PLANNING.md, minggu 4).
export default function RpmPage() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:px-10 lg:py-5">
        <Link
          href="/beranda"
          aria-label="Kembali"
          className="flex size-11 items-center justify-center text-ink hover:text-ink lg:hidden"
        >
          ←
        </Link>
        <h1 className="flex-1 text-xl font-extrabold font-stretch-[75%] uppercase lg:text-[28px] lg:font-black lg:font-stretch-[70%]">
          Buat RPM
        </h1>
      </header>
      <p className="px-5 py-8 text-[15px] text-ink-soft lg:px-10">
        Generator RPM sedang disiapkan. Untuk sekarang, mulai dari{" "}
        <Link href="/soal" className="font-semibold">
          Buat soal ujian
        </Link>
        .
      </p>
    </main>
  );
}
