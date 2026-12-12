import type { Metadata } from "next";
import { PembayaranHalaman } from "@/components/admin/pembayaran-halaman";

export const metadata: Metadata = { title: "Pembayaran" };

export default function AdminPembayaranPage() {
  return <PembayaranHalaman />;
}
