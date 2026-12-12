import { ambilPenanda, identifikasi } from "@/lib/admin";
import { hakKlien } from "@/lib/hak";

/** Fitur dan jatah yang berlaku untuk yang sedang melihat (tamu atau akun). Dipakai untuk mengunci fitur di tampilan. */
export async function GET() {
  const user = await identifikasi();
  const penanda = user ? await ambilPenanda(user.id) : null;
  return Response.json({ ok: true, data: await hakKlien(user, penanda) }, { headers: { "Cache-Control": "no-store" } });
}
