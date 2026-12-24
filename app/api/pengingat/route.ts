import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { isiPengingatMakan, makanJatuhTempo } from "@/lib/makan";
import { PROGRAMS, programHari } from "@/lib/program";

// Pengingat terjadwal (docs/03 Reminder.md) dan hapus foto lama (docs/08 Kamera dan Upload.md).
// Dipanggil Supabase Cron tiap 5 menit dengan header Authorization: Bearer CRON_SECRET.

export const dynamic = "force-dynamic";

type Profil = {
  id: string;
  nama: string;
  jadwal_hari: number[];
  jadwal_jam: string;
  zona: string;
  makan_pagi: string | null;
  makan_siang: string | null;
  makan_malam: string | null;
};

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
  return {
    tanggal: `${get("year")}-${get("month")}-${get("day")}`,
    menit: Number(get("hour")) * 60 + Number(get("minute")),
    hari: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
  };
}

async function kirim(db: SupabaseClient, userId: string, jenis: string, tanggal: string, judul: string, isi: string, url: string) {
  // Catat dulu; kalau sudah tercatat, pengingat ini sudah terkirim hari ini.
  const { error } = await db.from("notif_log").insert({ user_id: userId, jenis, tanggal });
  if (error) return 0;
  const { data: subs } = await db.from("push_sub").select("*").eq("user_id", userId);
  let n = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ judul, isi, url }));
      n++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_sub").delete().eq("endpoint", s.endpoint);
    }
  }
  return n;
}

async function pengingat(db: SupabaseClient) {
  let terkirim = 0;
  const { data: teman } = await db.from("profiles").select("*").eq("peran", "teman");
  for (const p of (teman ?? []) as Profil[]) {
    const now = waktuLokal(p.zona);
    const [j, m] = p.jadwal_jam.split(":").map(Number);
    const jadwal = j * 60 + m;
    if (!p.jadwal_hari.includes(now.hari)) continue;

    const { data: hariIni } = await db.from("sesi").select("status").eq("teman_id", p.id).eq("tanggal", now.tanggal);
    const sudahMulai = (hariIni ?? []).length > 0;
    const sudahKirim = (hariIni ?? []).some((s) => s.status === "menunggu" || s.status === "disetujui");
    const jam = p.jadwal_jam.slice(0, 5).replace(":", ".");

    if (!sudahMulai && now.menit >= jadwal - 30 && now.menit < jadwal) {
      const [th, bl, tg] = now.tanggal.split("-").map(Number);
      const id = programHari(p.jadwal_hari, th, bl - 1, tg);
      const rencana = id ? ` Hari ini Program ${id}: ${PROGRAMS[id].judul}.` : "";
      terkirim += await kirim(db, p.id, "jadwal", now.tanggal, "Waktunya WO", `Jadwalmu jam ${jam}.${rencana}`, "/");
    }
    if (!sudahMulai && now.menit >= jadwal + 60 && now.menit < 22 * 60) {
      terkirim += await kirim(db, p.id, "telat", now.tanggal, "Belum mulai WO", `Sudah lewat 1 jam dari jadwal ${jam}.`, "/");
    }
    if (!sudahKirim && now.menit >= 22 * 60) {
      terkirim += await kirim(db, p.id, "malam", now.tanggal, "Hari ini belum WO", "Sesi harus terkirim sebelum 23.59.", "/");
      const { data: pas } = await db.from("pasangan").select("pemantau_id").eq("teman_id", p.id).maybeSingle();
      if (pas?.pemantau_id) {
        terkirim += await kirim(db, pas.pemantau_id, `malam-${p.id}`, now.tanggal, "Hari ini belum WO", `${p.nama} belum latihan hari ini.`, "/pemantau");
      }
    }
  }
  return terkirim;
}

// Pengingat makan untuk semua orang yang menyalakannya, termasuk pemantau.
// Dikirim dalam 20 menit pertama setelah jam yang dipilih; notif_log menjaga supaya hanya sekali sehari.
async function pengingatMakan(db: SupabaseClient) {
  let terkirim = 0;
  const { data } = await db
    .from("profiles")
    .select("id, zona, makan_pagi, makan_siang, makan_malam")
    .or("makan_pagi.not.is.null,makan_siang.not.is.null,makan_malam.not.is.null");
  for (const p of (data ?? []) as Profil[]) {
    const now = waktuLokal(p.zona);
    const jatuhTempo = makanJatuhTempo({ pagi: p.makan_pagi, siang: p.makan_siang, malam: p.makan_malam }, now.menit);
    for (const id of jatuhTempo) {
      const { judul, isi } = isiPengingatMakan(id, new Date(`${now.tanggal}T12:00:00`));
      terkirim += await kirim(db, p.id, `makan-${id}`, now.tanggal, judul, isi, "/makan");
    }
  }
  return terkirim;
}

async function hapusFotoLama(db: SupabaseClient) {
  const batas = new Date();
  batas.setMonth(batas.getMonth() - 6);
  const { data } = await db.from("foto").select("id, path").lt("created_at", batas.toISOString()).limit(500);
  if (!data?.length) return 0;
  await db.storage.from("foto").remove(data.map((f) => f.path));
  await db.from("foto").delete().in("id", data.map((f) => f.id));
  return data.length;
}

export async function POST(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!url || !service || !pub || !priv) {
    return Response.json({ ok: false, alasan: "Variabel Supabase atau VAPID belum diisi." }, { status: 503 });
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://elevo.app", pub, priv);
  const db = createClient(url, service);
  const terkirim = (await pengingat(db)) + (await pengingatMakan(db));
  const dihapus = await hapusFotoLama(db);
  return Response.json({ ok: true, terkirim, dihapus });
}
