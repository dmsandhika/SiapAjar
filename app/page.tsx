import Link from "next/link";
import { BetaTag, Logo } from "@/components/logo";

// Beranda. Rujukan: design/screens/Main.dc.html (HP) dan DesktopBeranda.dc.html (desktop).
// Bagian "Terakhir dibuat" menyusul bersama penyimpanan dokumen.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Header HP; di desktop brand ada di sidebar. */}
      <header className="flex items-center gap-2 border-b-[1.5px] border-ink px-5 py-3.5 lg:hidden">
        <Logo size={28} />
        <BetaTag />
      </header>

      <section className="ruled relative py-5 pr-5 pl-14 lg:border-b-[1.5px] lg:border-ink lg:pt-11 lg:pr-10 lg:pb-10 lg:pl-24">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-10 w-[1.5px] bg-margin lg:left-[72px]"
        />
        <h1 className="max-w-[900px] text-[40px] leading-none font-black font-stretch-[68%] uppercase tracking-[-0.5px] lg:text-[76px] lg:leading-[0.98] lg:font-stretch-[66%]">
          Ulangan besok pagi?
          <br />
          <span className="text-pen">Beres malam ini.</span>
        </h1>
        <p className="mt-4 max-w-[290px] text-[14.5px] leading-[1.45] text-ink-soft lg:mt-7 lg:max-w-[560px] lg:text-lg lg:leading-normal">
          Isi topiknya, periksa hasilnya, unduh dokumen Word lengkap dengan kop
          sekolah dan kolom tanda tangan.
        </p>
      </section>

      <nav
        aria-label="Buat dokumen"
        className="grid border-t-[1.5px] border-ink lg:grid-cols-2 lg:border-t-0 lg:border-b-[1.5px]"
      >
        <Link
          href="/soal"
          className="grid grid-cols-[40px_1fr_24px] items-center bg-pen px-5 py-3.5 text-white hover:text-white lg:grid-cols-[48px_1fr_28px] lg:px-10 lg:py-7"
        >
          <span className="font-mono text-[13px] font-semibold text-[#b9c6f5] lg:text-sm">
            01
          </span>
          <span className="flex flex-col gap-[3px] lg:gap-1">
            <span className="text-[22px] font-extrabold font-stretch-[75%] uppercase lg:text-[32px] lg:font-stretch-[72%]">
              Buat soal ujian
            </span>
            <span className="text-[13.5px] text-[#d9e0fa] lg:text-[15px]">
              Pilihan ganda, isian, esai · kunci jawaban · kisi-kisi
            </span>
          </span>
          <span aria-hidden="true" className="text-xl lg:text-2xl">
            →
          </span>
        </Link>
        <Link
          href="/rpm"
          className="grid grid-cols-[40px_1fr_24px] items-center border-b-[1.5px] border-ink px-5 py-3.5 text-ink hover:text-ink lg:grid-cols-[48px_1fr_28px] lg:border-b-0 lg:border-l-[1.5px] lg:px-10 lg:py-7"
        >
          <span className="font-mono text-[13px] font-semibold text-muted lg:text-sm">
            02
          </span>
          <span className="flex flex-col gap-[3px] lg:gap-1">
            <span className="text-[22px] font-extrabold font-stretch-[75%] uppercase lg:text-[32px] lg:font-stretch-[72%]">
              Buat RPM
            </span>
            <span className="text-[13.5px] text-muted lg:text-[15px]">
              Rancangan Pembelajaran Mendalam, siap diserahkan
            </span>
          </span>
          <span aria-hidden="true" className="text-xl lg:text-2xl">
            →
          </span>
        </Link>
      </nav>

      <p className="px-5 py-5 text-[13px] leading-snug text-muted lg:px-10 lg:py-6 lg:text-sm">
        SiapAjar masih dalam tahap pengembangan, jadi sesekali mungkin ada yang
        belum berjalan semestinya. Periksa kembali hasilnya sebelum dipakai di kelas.
      </p>
    </main>
  );
}
