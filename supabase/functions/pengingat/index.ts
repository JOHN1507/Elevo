// Pengingat terjadwal (docs/03 Reminder.md) dan hapus foto lama (docs/08 Kamera dan Upload.md).
// Dipanggil Supabase Cron tiap 5 menit. Deploy: supabase functions deploy pengingat
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

type Profil = { id: string; nama: string; jadwal_hari: number[]; jadwal_jam: string; zona: string };

function waktuLokal(zona: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const hari = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return {
    tanggal: `${get("year")}-${get("month")}-${get("day")}`,
    menit: Number(get("hour")) * 60 + Number(get("minute")),
    hari,
  };
}

async function kirim(userId: string, jenis: string, tanggal: string, judul: string, isi: string, url: string) {
  // Catat dulu; kalau sudah ada, pengingat ini sudah terkirim hari ini.
  const { error } = await db.from("notif_log").insert({ user_id: userId, jenis, tanggal });
  if (error) return;
  const { data: subs } = await db.from("push_sub").select("*").eq("user_id", userId);
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ judul, isi, url }),
      );
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_sub").delete().eq("endpoint", s.endpoint);
    }
  }
}

async function pengingat() {
  const { data: teman } = await db.from("profiles").select("*").eq("peran", "teman");
  for (const p of (teman ?? []) as Profil[]) {
    const now = waktuLokal(p.zona);
    const [j, m] = p.jadwal_jam.split(":").map(Number);
    const jadwal = j * 60 + m;
    const hariJadwal = p.jadwal_hari.includes(now.hari);

    const { data: sesiHariIni } = await db
      .from("sesi")
      .select("status")
      .eq("teman_id", p.id)
      .eq("tanggal", now.tanggal);
    const sudahMulai = (sesiHariIni ?? []).length > 0;
    const sudahKirim = (sesiHariIni ?? []).some((s) => ["menunggu", "disetujui"].includes(s.status));

    if (hariJadwal && !sudahMulai && now.menit >= jadwal - 30 && now.menit < jadwal) {
      await kirim(p.id, "jadwal", now.tanggal, "Waktunya WO", `Jadwalmu jam ${p.jadwal_jam.slice(0, 5)}.`, "/");
    }
    if (hariJadwal && !sudahMulai && now.menit >= jadwal + 60 && now.menit < 22 * 60) {
      await kirim(p.id, "telat", now.tanggal, "Belum mulai WO", "Sudah lewat 1 jam dari jadwal.", "/");
    }
    if (hariJadwal && !sudahKirim && now.menit >= 22 * 60) {
      await kirim(p.id, "malam", now.tanggal, "Hari ini belum WO", "Sesi harus terkirim sebelum 23.59.", "/");
      const { data: pas } = await db.from("pasangan").select("pemantau_id").eq("teman_id", p.id).maybeSingle();
      if (pas?.pemantau_id) {
        await kirim(pas.pemantau_id, `malam-${p.id}`, now.tanggal, "Hari ini belum WO", `${p.nama} belum latihan hari ini.`, "/pemantau");
      }
    }
  }
}

async function hapusFotoLama() {
  const batas = new Date();
  batas.setMonth(batas.getMonth() - 6);
  const { data } = await db.from("foto").select("id, path").lt("created_at", batas.toISOString()).limit(500);
  if (!data?.length) return 0;
  await db.storage.from("foto").remove(data.map((f) => f.path));
  await db.from("foto").delete().in("id", data.map((f) => f.id));
  return data.length;
}

Deno.serve(async () => {
  await pengingat();
  const dihapus = await hapusFotoLama();
  return Response.json({ ok: true, dihapus });
});
