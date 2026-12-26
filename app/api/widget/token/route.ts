import { createClient } from "@supabase/supabase-js";
import { buatTokenWidget } from "@/lib/widgetToken";

export const dynamic = "force-dynamic";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Membuat token pribadi bertanda tangan untuk menyambungkan widget Android. */
export async function POST(req: Request) {
  if (!URL_SB || !ANON) {
    return Response.json({ ok: false, alasan: "Supabase belum dikonfigurasi." }, { status: 503 });
  }
  const auth = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!auth) return Response.json({ ok: false }, { status: 401 });

  const { data: u } = await createClient(URL_SB, ANON).auth.getUser(auth);
  if (!u.user) return Response.json({ ok: false }, { status: 401 });

  const token = buatTokenWidget(u.user.id);
  if (!token) return Response.json({ ok: false, alasan: "Kunci server belum tersedia." }, { status: 503 });

  return Response.json({ ok: true, token }, { headers: { "Cache-Control": "no-store" } });
}
