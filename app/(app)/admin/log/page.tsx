import type { Metadata } from "next";
import { LogTab } from "@/components/admin/log-tab";

export const metadata: Metadata = { title: "Log" };

export default function AdminLogPage() {
  return <LogTab />;
}
