import { AccountMenu } from "@/components/account-menu";
import { BetaTag, Logo } from "@/components/logo";
import { Dashboard } from "@/components/dashboard/dashboard";

// Dashboard di dalam aplikasi (halaman depan untuk pengunjung baru ada di "/").
// Data pengguna (salam, kuota, riwayat) dimuat di browser oleh <Dashboard />.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Header HP; di desktop brand ada di sidebar. */}
      <header className="flex items-center gap-2 border-b-[1.5px] border-ink px-5 py-3.5 lg:hidden">
        <Logo size={28} />
        <BetaTag />
        <AccountMenu compact />
      </header>

      <Dashboard />
    </main>
  );
}
