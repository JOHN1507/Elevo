import { createClient } from "@supabase/supabase-js";
import { buatTokenWidget } from "@/lib/widgetToken";

export const dynamic = "force-dynamic";

/** Membuat token pribadi bertanda tangan untuk menyambungkan widget Android. */
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || (!anon && !service)) {
    return Response.json({ ok: false, alasan: "Supabase belum dikonfigurasi di server." }, { status: 503 });
  }

  const header = req.headers.get("authorization") ?? "";
  const auth = header.replace(/^Bearer\s+/i, "").trim();
  if (!auth) {
    return Response.json({ ok: false, alasan: "Sesi login tidak terbawa. Coba muat ulang halaman." }, { status: 401 });
  }

  const sbServer = createClient(url, service || anon!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: u, error } = await sbServer.auth.getUser(auth);
  if (error || !u.user) {
    return Response.json(
      { ok: false, alasan: "Sesi login kedaluwarsa. Coba muat ulang atau keluar lalu masuk lagi." },
      { status: 401 },
    );
  }

  const token = buatTokenWidget(u.user.id);
  if (!token) {
    return Response.json({ ok: false, alasan: "Kunci widget server belum tersedia." }, { status: 503 });
  }

  return Response.json({ ok: true, token }, { headers: { "Cache-Control": "no-store" } });
}
