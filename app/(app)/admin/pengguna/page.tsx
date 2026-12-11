import type { Metadata } from "next";
import { PenggunaTab } from "@/components/admin/pengguna-tab";

export const metadata: Metadata = { title: "Pengguna" };

export default function AdminPenggunaPage() {
  return <PenggunaTab />;
}
