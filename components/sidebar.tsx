"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountMenu } from "./account-menu";
import { BetaTag, Logo } from "./logo";

// Menu MVP (P1). Bank soal, Profil, dan Paket menyusul di P2/fase 3.
const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/soal", label: "Buat soal" },
  { href: "/rpm", label: "Buat RPM" },
] as const;

/** Sidebar desktop (≥ lg). Di HP navigasi lewat header tiap halaman. */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden shrink-0 flex-col border-r-[1.5px] border-ink lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-62">
      <div className="flex items-center gap-2 border-b-[1.5px] border-ink px-6 py-[22px]">
        <Link href="/" aria-label="SiapAjar, ke beranda" className="inline-flex text-ink hover:text-ink">
          <Logo size={32} />
        </Link>
        <BetaTag />
      </div>
      <nav
        aria-label="Navigasi utama"
        className="flex flex-col py-3 text-[15px] font-semibold"
      >
        {NAV.map(({ href, label }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "flex items-center gap-2.5 bg-desk px-6 py-3 text-ink hover:text-ink"
                  : "py-3 pr-6 pl-[42px] text-ink hover:bg-desk/60 hover:text-ink"
              }
            >
              {active && (
                <span aria-hidden="true" className="size-2 bg-pen" />
              )}
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t-[1.5px] border-ink px-6 py-4">
        <AccountMenu />
      </div>
    </aside>
  );
}
