import type { Metadata } from "next";
import { RpmWizard } from "@/components/rpm/rpm-wizard";
import { GerbangMasuk } from "@/components/soal/gerbang-masuk";

export const metadata: Metadata = {
  title: "Buat RPM — SiapAjar",
};

export default function RpmPage() {
  return (
    <GerbangMasuk kembaliKe="/rpm" apa="RPM">
      <RpmWizard />
    </GerbangMasuk>
  );
}
