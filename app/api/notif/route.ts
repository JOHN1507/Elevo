import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { artiMood } from "@/lib/data";

// Notifikasi antar pasangan (docs/03 Reminder.md):
// teman mulai -> pemantau, teman kirim -> pemantau, pemantau cek -> teman.

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const VAPID_PUB = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const VAPID_PRIV = process.env.VAPID_PRIVATE_KEY;

export async function POST(req: Request) {
  if (!URL_SB || !ANON || !SERVICE || !VAPID_PUB || !VAPID_PRIV) {
    return Response.json({ ok: false, alasan: "Notifikasi belum dikonfigurasi." }, { status: 503 });
  }
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const { jenis, sesiId } = (await req.json().catch(() => ({}))) as { jenis?: string; sesiId?: string };
  if (!token || !sesiId || !["mulai", "selesai", "dicek"].includes(jenis ?? "")) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const { data: u } = await createClient(URL_SB, ANON).auth.getUser(token);
  if (!u.user) return Response.json({ ok: false }, { status: 401 });

  const admin = createClient(URL_SB, SERVICE);
  const { data: sesi } = await admin.from("sesi").select("teman_id, status, mood_awal, mood_akhir").eq("id", sesiId).single();
  if (!sesi) return Response.json({ ok: false }, { status: 404 });
  const { data: pas } = await admin.from("pasangan").select("pemantau_id").eq("teman_id", sesi.teman_id).single();
  const { data: teman } = await admin.from("profiles").select("nama").eq("id", sesi.teman_id).single();

  let tujuan: string | null = null;
  let pesan = { judul: "", isi: "", url: "/" };
  if (jenis === "mulai" || jenis === "selesai") {
    if (u.user.id !== sesi.teman_id) return Response.json({ ok: false }, { status: 403 });
    tujuan = pas?.pemantau_id ?? null;
    pesan =
      jenis === "mulai"
        ? { judul: `${teman?.nama} baru mulai WO`, isi: `Mood awal: ${artiMood(sesi.mood_awal)}`, url: "/pemantau" }
        : { judul: `${teman?.nama} selesai WO`, isi: `Cek fotonya. Mood: ${artiMood(sesi.mood_awal)} jadi ${artiMood(sesi.mood_akhir)}`, url: "/pemantau" };
  } else {
    if (u.user.id !== pas?.pemantau_id) return Response.json({ ok: false }, { status: 403 });
    tujuan = sesi.teman_id;
    pesan =
      sesi.status === "disetujui"
        ? { judul: "Sesimu disetujui", isi: "Streak tetap jalan.", url: "/" }
        : { judul: "Pemantau minta ulang", isi: "Sesi ini tidak dihitung di streak.", url: "/" };
  }
  if (!tujuan) return Response.json({ ok: true, terkirim: 0 });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:admin@example.com", VAPID_PUB, VAPID_PRIV);
  const { data: subs } = await admin.from("push_sub").select("*").eq("user_id", tujuan);
  let terkirim = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(pesan));
      terkirim++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_sub").delete().eq("endpoint", s.endpoint);
    }
  }
  return Response.json({ ok: true, terkirim });
}
