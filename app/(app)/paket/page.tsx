import type { Metadata } from "next";
import Link from "next/link";
import { PaketBeli } from "@/components/paket/paket-beli";

export const metadata: Metadata = { title: "Paket — SiapAjar" };

export default function PaketPage() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="flex items-center border-b-[1.5px] border-ink py-1.5 pr-3 pl-1.5 lg:px-10 lg:py-5">
        <Link
          href="/beranda"
          aria-label="Kembali ke beranda"
          className="flex size-11 items-center justify-center text-xl text-ink hover:text-ink lg:hidden"
        >
          ←
        </Link>
        <h1 className="flex-1 text-xl font-extrabold font-stretch-[75%] uppercase lg:text-[28px] lg:font-black lg:font-stretch-[70%]">
          Paket
        </h1>
      </header>
      <PaketBeli />
    </main>
  );
}
