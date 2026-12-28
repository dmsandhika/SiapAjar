import Link from "next/link";

/** Tampil di halaman RPM bila paket pengguna belum menyertakan pembuatan RPM. Jatah tetap ditegakkan server di /api/rpm. */
export function RpmTerkunci({ paketNama, naikKe }: { paketNama: string | null; naikKe: string | null }) {
  return (
    <main className="flex flex-1 items-start justify-center px-5 py-10 lg:items-center lg:py-16">
      <div className="flex w-full max-w-[520px] flex-col gap-4 border-[1.5px] border-ink bg-paper p-6 lg:p-8">
        <p className="font-mono text-xs font-semibold tracking-[0.5px] text-muted uppercase">Buat RPM</p>
        <h1 className="text-[28px] leading-none font-black font-stretch-[70%] uppercase">Belum termasuk paket Anda</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          {paketNama ? `Paket ${paketNama}` : "Akun Anda"} belum menyertakan pembuatan RPM.{" "}
          {naikKe ? `Naik ke paket ${naikKe} atau yang lebih tinggi untuk membuka fitur ini.` : "Pilih paket yang menyertakan RPM untuk membuka fitur ini."} Pembuatan soal tetap bisa dipakai seperti biasa.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/paket" className="flex h-12 items-center bg-pen px-6 text-[17px] font-extrabold font-stretch-[75%] tracking-[0.3px] text-white uppercase hover:bg-pen-dark hover:text-white">
            Lihat paket →
          </Link>
          <Link href="/soal" className="flex h-12 items-center border-[1.5px] border-ink px-5 text-[15px] font-bold text-ink hover:bg-desk hover:text-ink">
            Buat soal
          </Link>
        </div>
      </div>
    </main>
  );
}
