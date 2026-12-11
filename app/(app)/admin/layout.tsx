import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/admin-gate";
import { AdminNavHp } from "@/components/admin/admin-nav-hp";

export const metadata: Metadata = {
  title: { default: "Panel admin — SiapAjar", template: "%s — Panel admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col gap-6 px-5 py-6 lg:px-10 lg:py-9">
      <p className="font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase">Panel admin</p>
      <AdminNavHp />
      <AdminGate>{children}</AdminGate>
    </main>
  );
}
