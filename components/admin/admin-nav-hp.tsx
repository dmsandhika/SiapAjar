"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV, navAktif } from "@/lib/admin-nav";

/** Menu panel admin di HP (di desktop menunya ada di sidebar). */
export function AdminNavHp() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu admin" className="-mx-5 flex overflow-x-auto border-b-[1.5px] border-ink px-5 lg:hidden">
      {ADMIN_NAV.map(({ href, label }) => {
        const aktif = navAktif(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktif ? "page" : undefined}
            className={`shrink-0 px-3.5 py-3 text-[15px] font-bold ${
              aktif ? "border-b-[3px] border-pen text-ink" : "text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
