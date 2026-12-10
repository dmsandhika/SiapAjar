import Link from "next/link";

// Placeholder Beranda: memverifikasi token dan font. Rujukan: design/screens/Main.dc.html
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[640px] flex-1 border-x-[1.5px] border-ink">
      <header className="flex items-center justify-between border-b-[1.5px] border-ink px-5 py-3.5">
        <span className="text-[22px] font-black font-stretch-[75%] uppercase tracking-[-0.3px]">
          Siap<span className="text-pen">Ajar</span>
        </span>
      </header>

      <section
        className="relative py-5 pr-5 pl-14"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0, transparent 35px, var(--color-rule) 35px, var(--color-rule) 36px)",
          backgroundPosition: "0 14px",
        }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-10 w-[1.5px] bg-margin"
        />
        <h1 className="text-[40px] leading-none font-black font-stretch-[68%] uppercase tracking-[-0.5px]">
          Ulangan besok pagi?
          <br />
          <span className="text-pen">Beres malam ini.</span>
        </h1>
        <p className="mt-4 max-w-[290px] text-[14.5px] leading-[1.45] text-ink-soft">
          Isi topiknya, periksa hasilnya, unduh dokumen Word lengkap dengan kop
          sekolah.
        </p>
      </section>

      <nav aria-label="Buat dokumen" className="border-t-[1.5px] border-ink">
        <Link
          href="/soal"
          className="grid grid-cols-[40px_1fr_24px] items-center bg-pen px-5 py-3.5 text-white hover:text-white"
        >
          <span className="font-mono text-[13px] font-semibold text-[#b9c6f5]">
            01
          </span>
          <span className="flex flex-col gap-[3px]">
            <span className="text-[22px] font-extrabold font-stretch-[75%] uppercase">
              Buat soal ujian
            </span>
            <span className="text-[13.5px] text-[#d9e0fa]">
              PG, isian, esai · kunci · kisi-kisi
            </span>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
        <Link
          href="/rpm"
          className="grid grid-cols-[40px_1fr_24px] items-center border-b-[1.5px] border-ink px-5 py-3.5 text-ink hover:text-ink"
        >
          <span className="font-mono text-[13px] font-semibold text-muted">
            02
          </span>
          <span className="flex flex-col gap-[3px]">
            <span className="text-[22px] font-extrabold font-stretch-[75%] uppercase">
              Buat RPM
            </span>
            <span className="text-[13.5px] text-muted">
              Rancangan Pembelajaran Mendalam
            </span>
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      </nav>
    </main>
  );
}
