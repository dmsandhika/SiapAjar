import type { Metadata } from "next";
import { ReferralHalaman } from "@/components/admin/referral-halaman";

export const metadata: Metadata = { title: "Referral" };

export default function AdminReferralPage() {
  return <ReferralHalaman />;
}
