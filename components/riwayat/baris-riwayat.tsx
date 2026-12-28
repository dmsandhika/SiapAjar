"use client";

import Link from "next/link";
import { konfirmasi, notif } from "@/lib/notif";
import { formatWaktu, type RingkasanRiwayat } from "@/lib/riwayat-client";

/** Satu baris riwayat: judul, keterangan, waktu, dan tombol Buka / Hapus. */
export function BarisRiwayat({
  item,
  onHapus,
}: {
  item: RingkasanRiwayat;
  onHapus?: (item: RingkasanRiwayat) => Promise<boolean>;
}) {
  const rpm = item.jenis === "rpm";
  async function hapus() {
    if (!onHapus) return;
    const ya = await konfirmasi({
      judul: rpm ? "Hapus RPM ini?" : "Hapus soal ini?",
      isi: `"${item.judul}" akan dihapus dari Riwayat dan tidak bisa dikembalikan. File Word yang sudah Anda unduh tidak terpengaruh.`,
      ya: "Ya, hapus",
      bahaya: true,
    });
    if (!ya) return;
    if (await onHapus(item)) notif.sukses(rpm ? "RPM dihapus dari Riwayat." : "Soal dihapus dari Riwayat.");
    else notif.galat("Gagal menghapus. Coba lagi.");
  }

  return (
    <li className="flex items-stretch border-b border-line">
      <Link
        href={`/riwayat/buka?id=${item.id}${rpm ? "&jenis=rpm" : ""}`}
        className="flex min-w-0 flex-1 flex-col gap-1 px-5 py-3.5 text-ink hover:bg-pen-tint hover:text-ink lg:px-10 lg:py-4"
      >
        <span className="flex min-w-0 items-center gap-2">
          {rpm && <span className="shrink-0 border-[1.5px] border-ink px-1.5 py-px font-mono text-[11px] font-semibold uppercase">RPM</span>}
          <span className="truncate text-[17px] font-bold">{item.judul}</span>
        </span>
        <span className="truncate text-[13.5px] text-ink-soft">
          {item.mapel} · {item.jenjang} {item.kelas} · {item.jumlah} {rpm ? "pertemuan" : "soal"}
        </span>
        <span className="font-mono text-xs text-muted">{formatWaktu(item.created_at)}</span>
      </Link>
      {onHapus && (
        <button
          type="button"
          onClick={() => void hapus()}
          aria-label={`Hapus ${item.judul}`}
          className="shrink-0 cursor-pointer px-5 text-sm font-semibold text-redpen-text underline hover:bg-desk lg:px-8"
        >
          Hapus
        </button>
      )}
    </li>
  );
}
