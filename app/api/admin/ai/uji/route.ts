import { wajibAdmin } from "@/lib/admin";
import { aiUjiSchema } from "@/lib/ai-pengaturan-schemas";
import { ujiPenyedia } from "@/lib/ai/uji";

// Satu permintaan uji bisa menunggu sampai 25 dtk per model.
export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await wajibAdmin(request);
  if ("response" in auth) return auth.response;
  const body = await request.json().catch(() => null);
  const parsed = aiUjiSchema.safeParse(body);
  if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Isian tidak valid." }, { status: 400 });
  return Response.json({ ok: true, data: await ujiPenyedia(parsed.data) });
}
