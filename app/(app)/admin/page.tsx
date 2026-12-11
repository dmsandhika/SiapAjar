import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/admin-panel";

export const metadata: Metadata = { title: "Panel admin — SiapAjar", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <main className="flex flex-1 flex-col gap-6 px-5 py-8 lg:px-10 lg:py-10">
      <h1 className="text-[34px] leading-none font-black font-stretch-[70%] uppercase lg:text-5xl">Panel admin</h1>
      <AdminPanel />
    </main>
  );
}
