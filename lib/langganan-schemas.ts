import { z } from "zod";
import { DURASI } from "@/lib/langganan-hitung";
import type { Langganan } from "@/lib/langganan-hitung";
import type { Paket } from "@/lib/paket-schemas";

export const beriPaketSchema = z.object({
  paketId: z.string().trim().min(1, "Pilih paketnya."),
  durasi: z.enum(DURASI.map((d) => d.id) as [string, ...string[]], { error: "Pilih durasinya." }),
  catatan: z.string().trim().max(200, "Catatan maksimal 200 karakter.").default(""),
});
export type BeriPaketInput = z.input<typeof beriPaketSchema>;

/** dipakai = menentukan paket pengguna; berlaku = masih berlaku tetapi kalah tingkat; berakhir/dicabut = tidak berlaku lagi. */
export type StatusLangganan = "dipakai" | "berlaku" | "berakhir" | "dicabut";
export type LanggananAdmin = Langganan & { paketNama: string; status: StatusLangganan };

/** Respons GET /api/admin/users/[id]/langganan. */
export type LanggananPengguna = {
  tabelSiap: boolean;
  riwayat: LanggananAdmin[];
  /** Paket yang bisa diberikan (selain paket bawaan). */
  paket: Pick<Paket, "id" | "nama" | "aktif">[];
  /** Paket bawaan yang dipakai bila tidak ada langganan aktif. */
  bawaan: string;
};
