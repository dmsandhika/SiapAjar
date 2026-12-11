import { AppShell } from "@/components/app-shell";

// Semua halaman aplikasi (dengan sidebar). Landing page di "/" tidak memakai kerangka ini.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
