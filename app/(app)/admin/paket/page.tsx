import type { Metadata } from "next";
import { PaketHalaman } from "@/components/admin/paket-halaman";

export const metadata: Metadata = { title: "Paket" };

export default function AdminPaketPage() {
  return <PaketHalaman />;
}
