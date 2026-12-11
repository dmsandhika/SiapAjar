"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Footer di semua halaman. Di /soal (HP) ada bar tombol tetap di bawah, jadi diberi ruang ekstra. */
export function Footer() {
  const pathname = usePathname();
  const adaBarTetap = pathname.startsWith("/soal");

  return (
    <footer
      className={`border-t border-line px-5 pt-4 text-[13px] text-muted lg:px-8 lg:pb-4 ${
        adaBarTetap ? "pb-32" : "pb-4"
      }`}
    >
      © 2026 Dimas Andhika. Hak cipta dilindungi.{" "}
      <Link href="/privasi" className="whitespace-nowrap">
        Privasi
      </Link>
    </footer>
  );
}
