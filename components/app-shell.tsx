import { Footer } from "@/components/footer";
import { Pengumuman } from "@/components/pengumuman";
import { Sidebar } from "@/components/sidebar";

/**
 * Kerangka halaman. Desktop: sidebar 248 px + konten yang mengisi seluruh
 * sisa lebar layar (tanpa kolom sempit di tengah). HP: satu kolom penuh.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-1 flex-col lg:flex-row">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Pengumuman />
        {/* Pengingat tahap pengembangan: tipis, tapi tampil di semua halaman. */}
        <div
          role="note"
          className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b-[1.5px] border-ink bg-pen-tint px-5 py-2 text-[13px] leading-snug text-ink lg:px-8 lg:text-sm"
        >
          <span className="font-mono text-xs font-bold tracking-[0.5px] text-redpen-text uppercase">
            Tahap pengembangan
          </span>
          <span>
            Aplikasi ini masih diuji, jadi mungkin masih ada bug. Periksa hasilnya
            sebelum dipakai di kelas.
          </span>
        </div>
        {children}
        <Footer />
      </div>
    </div>
  );
}
