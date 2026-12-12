"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV, navAktif } from "@/lib/admin-nav";
import { useIsAdmin } from "@/lib/supabase/admin-flag";
import { AccountMenu } from "./account-menu";
import { BetaTag, Logo } from "./logo";

// Menu MVP. Profil menyusul di fase berikutnya.
const NAV = [
  { href: "/beranda", label: "Dashboard" },
  { href: "/soal", label: "Buat soal" },
  { href: "/rpm", label: "Buat RPM" },
  { href: "/riwayat", label: "Riwayat" },
  { href: "/paket", label: "Paket" },
] as const;

/** Sidebar desktop (≥ lg). Di HP navigasi lewat header tiap halaman. */
export function Sidebar() {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  // Di area /admin menunya khusus admin; selain itu menu guru (admin punya jalan pintas kembali ke panel).
  const modeAdmin = pathname.startsWith("/admin");
  const menu = modeAdmin
    ? ADMIN_NAV.map(({ href, label }) => ({ href, label, active: navAktif(pathname, href) }))
    : [
        ...(isAdmin ? [{ href: "/admin", label: "← Panel admin", active: false }] : []),
        ...NAV.map(({ href, label }) => ({ href, label, active: pathname.startsWith(href) })),
      ];

  return (
    <aside className="hidden shrink-0 flex-col border-r-[1.5px] border-ink lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-62">
      <div className="flex items-center gap-2 border-b-[1.5px] border-ink px-6 py-[22px]">
        <Link href={modeAdmin ? "/admin" : "/beranda"} aria-label="SiapAjar, ke beranda" className="inline-flex text-ink hover:text-ink">
          <Logo size={32} />
        </Link>
        <BetaTag />
      </div>
      <nav
        aria-label="Navigasi utama"
        className="flex flex-col py-3 text-[15px] font-semibold"
      >
        {menu.map(({ href, label, active }) => {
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
      {modeAdmin && (
        <Link href="/soal" className="px-6 pt-1 pb-3 text-[13px] font-semibold text-muted underline hover:text-ink">
          Coba sebagai guru →
        </Link>
      )}
      <div className="mt-auto border-t-[1.5px] border-ink px-6 py-4">
        <AccountMenu />
      </div>
    </aside>
  );
}
