import type { Metadata } from "next";
import { PengaturanHalaman } from "@/components/admin/pengaturan-halaman";

export const metadata: Metadata = { title: "Pengaturan" };

export default function AdminPengaturanPage() {
  return <PengaturanHalaman bagian="umum" />;
}
