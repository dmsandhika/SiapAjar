import { Sidebar } from "@/components/sidebar";

/**
 * Kerangka halaman. Desktop: sidebar 248 px + konten yang mengisi seluruh
 * sisa lebar layar (tanpa kolom sempit di tengah). HP: satu kolom penuh.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-1 flex-col lg:flex-row">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
