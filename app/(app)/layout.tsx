import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";

// Area aplikasi (alat, riwayat, paket) bukan untuk hasil pencarian.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Semua halaman aplikasi (dengan sidebar). Landing page di "/" tidak memakai kerangka ini.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
