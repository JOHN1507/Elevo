import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import { artiMood } from "@/lib/data";

// Notifikasi antar pasangan (docs/03 Reminder.md):
// teman mulai -> pemantau, teman kirim -> pemantau, pemantau cek -> teman.
// Kotak saran: saran baru -> pembuat Elevo, status saran berubah -> pengirimnya.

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
  const { jenis, sesiId, saranId, lagu, bpm } = (await req.json().catch(() => ({}))) as {
    jenis?: string;
    sesiId?: string;
    saranId?: string;
    lagu?: string;
    bpm?: number;
  };
  const jenisSaran = jenis === "saran" || jenis === "status-saran";
  const jenisBeat = jenis === "beat";
  if (!token || (jenisSaran ? !saranId : jenisBeat ? !lagu : !sesiId || !["mulai", "selesai", "dicek"].includes(jenis ?? ""))) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const { data: u } = await createClient(URL_SB, ANON).auth.getUser(token);
  if (!u.user) return Response.json({ ok: false }, { status: 401 });

  const admin = createClient(URL_SB, SERVICE);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:admin@example.com", VAPID_PUB, VAPID_PRIV);

  if (jenisSaran) {
    const { data: saran } = await admin.from("saran").select("user_id, jenis, isi, status").eq("id", saranId).single();
    if (!saran) return Response.json({ ok: false }, { status: 404 });
    const { data: dev } = await admin.from("pengembang").select("user_id");
    const pengembang = (dev ?? []).map((d) => d.user_id as string);
    if (jenis === "saran") {
      if (u.user.id !== saran.user_id) return Response.json({ ok: false }, { status: 403 });
      const { data: p } = await admin.from("profiles").select("nama").eq("id", saran.user_id).maybeSingle();
      const label = saran.jenis === "masalah" ? "Laporan masalah" : saran.jenis === "ide" ? "Ide fitur" : "Saran";
      const isi = saran.isi.length > 120 ? `${saran.isi.slice(0, 117)}…` : saran.isi;
      const pesan = { judul: `${label} dari ${p?.nama ?? "pengguna"}`, isi, url: "/saran#kotak-masuk" };
      return Response.json({ ok: true, terkirim: await kirimKe(admin, pengembang, pesan) });
    }
    if (!pengembang.includes(u.user.id)) return Response.json({ ok: false }, { status: 403 });
    const teks: Record<string, string> = {
      dibaca: "Saranmu sudah dibaca pembuat Elevo.",
      dikerjakan: "Saranmu sedang dikerjakan.",
      selesai: "Saranmu sudah ada di Elevo. Coba buka lagi aplikasinya.",
    };
    if (!teks[saran.status]) return Response.json({ ok: true, terkirim: 0 });
    const pesan = { judul: "Kabar dari kotak saran", isi: teks[saran.status], url: "/saran" };
    return Response.json({ ok: true, terkirim: await kirimKe(admin, [saran.user_id], pesan) });
  }
  if (jenisBeat) {
    const { data: pas } = await admin.from("pasangan").select("pemantau_id").eq("teman_id", u.user.id).maybeSingle();
    if (!pas?.pemantau_id) return Response.json({ ok: true, terkirim: 0 });
    const { data: teman } = await admin.from("profiles").select("nama").eq("id", u.user.id).maybeSingle();
    const judulLagu = String(lagu).slice(0, 60);
    const infoBpm = typeof bpm === "number" && Number.isFinite(bpm) ? ` (${Math.round(bpm)} BPM)` : "";
    const pesan = {
      judul: `${teman?.nama ?? "Temanmu"} lagi main Nyala Beat`,
      isi: `Lagu: ${judulLagu}${infoBpm}. Buka untuk lihat skor live.`,
      url: "/pemantau",
    };
    return Response.json({ ok: true, terkirim: await kirimKe(admin, [pas.pemantau_id], pesan) });
  }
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
  return Response.json({ ok: true, terkirim: await kirimKe(admin, [tujuan], pesan) });
}

async function kirimKe(admin: SupabaseClient, tujuan: string[], pesan: { judul: string; isi: string; url: string }) {
  if (tujuan.length === 0) return 0;
  const { data: subs } = await admin.from("push_sub").select("*").in("user_id", tujuan);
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
  return terkirim;
}
