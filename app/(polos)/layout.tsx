import Link from "next/link";
import { Footer } from "@/components/footer";
import { BetaTag, Logo } from "@/components/logo";
import { Pengumuman } from "@/components/pengumuman";

/**
 * Halaman publik tanpa sidebar aplikasi: masuk, atur password, dan privasi.
 * Hanya header dengan logo (ke halaman depan), isi halaman, dan footer.
 */
export default function PolosLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <Pengumuman />
      <header className="flex items-center gap-2 border-b-[1.5px] border-ink px-5 py-3.5 lg:px-10">
        <Link href="/" aria-label="SiapAjar, ke halaman depan" className="inline-flex text-ink hover:text-ink">
          <Logo size={30} />
        </Link>
        <BetaTag />
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
    </div>
  );
}
