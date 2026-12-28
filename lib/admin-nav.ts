/** Menu panel admin (sidebar desktop dan tab di HP). */
export const ADMIN_NAV = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/pengguna", label: "Pengguna" },
  { href: "/admin/referral", label: "Referral" },
  { href: "/admin/paket", label: "Paket" },
  { href: "/admin/pembayaran", label: "Pembayaran" },
  { href: "/admin/ai", label: "AI" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
  { href: "/admin/log", label: "Log" },
] as const;

/** "/admin" hanya aktif di halaman Ringkasan; yang lain cocok per awalan. */
export const navAktif = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
