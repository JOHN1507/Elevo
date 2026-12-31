import { createClient } from "@supabase/supabase-js";
import { PROGRAMS, programHari, type ProgramId } from "@/lib/program";
import { cekTokenWidget } from "@/lib/widgetToken";

export const dynamic = "force-dynamic";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STATUS_SAH = new Set(["menunggu", "disetujui"]);
const HURUF_HARI = ["M", "S", "S", "R", "K", "J", "S"]; // 0=Min..6=Sab
const URUT_MINGGU = [1, 2, 3, 4, 5, 6, 0]; // Sen..Min

type ProfilRow = {
  id: string;
  nama: string;
  peran: "teman" | "pemantau";
  jadwal_hari: number[];
  jadwal_jam: string;
  zona: string;
};

type SesiRow = {
  tanggal: string; // YYYY-MM-DD
  program: ProgramId;
  status: string;
};

function waktuLokal(zona: string) {
  let tz = zona || "Asia/Jakarta";
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  } catch {
    tz = "Asia/Jakarta";
  }
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const tahun = Number(get("year"));
  const bulan = Number(get("month"));
  const tgl = Number(get("day"));
  return {
    tanggal: `${get("year")}-${get("month")}-${get("day")}`,
    tahun,
    bulan,
    tgl,
    menit: Number(get("hour")) * 60 + Number(get("minute")),
    hari: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday")),
  };
}

function isoUtc(d: Date) {
  return d.toISOString().slice(0, 10);
}

/** Hitung streak & strip 7 hari (Sen–Min) memakai tanggal lokal YYYY-MM-DD. */
function hitungDariTanggal(sesi: SesiRow[], jadwal: number[], now: ReturnType<typeof waktuLokal>) {
  const sah = new Set(sesi.filter((s) => STATUS_SAH.has(s.status)).map((s) => s.tanggal.slice(0, 10)));
  const hariIniDate = new Date(Date.UTC(now.tahun, now.bulan - 1, now.tgl));
  const bulanIni = hariIniDate.getUTCMonth();

  let streak = 0;
  let kartuDipakai = 0;
  const cursor = new Date(hariIniDate);
  if (!sah.has(isoUtc(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  for (let i = 0; i < 400; i++) {
    const dow = cursor.getUTCDay();
    if (jadwal.includes(dow)) {
      if (sah.has(isoUtc(cursor))) streak++;
      else if (kartuDipakai < 2 && cursor.getUTCMonth() === bulanIni) kartuDipakai++;
      else break;
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Strip 7 hari minggu berjalan (Senin sampai Minggu).
  const offsetSenin = (now.hari + 6) % 7;
  const senin = new Date(hariIniDate);
  senin.setUTCDate(senin.getUTCDate() - offsetSenin);
  const minggu = URUT_MINGGU.map((dow, i) => {
    const d = new Date(senin);
    d.setUTCDate(senin.getUTCDate() + i);
    const iso = isoUtc(d);
    const dijadwal = jadwal.includes(dow);
    let s: "sah" | "hari-ini" | "bolos" | "libur" | "nanti";
    if (sah.has(iso)) s = "sah";
    else if (iso === now.tanggal) s = dijadwal ? "hari-ini" : "libur";
    else if (iso < now.tanggal) s = dijadwal ? "bolos" : "libur";
    else s = dijadwal ? "nanti" : "libur";
    return { h: HURUF_HARI[dow], s };
  });

  return { streak, kartuSisa: 2 - kartuDipakai, minggu, sudahHariIni: sah.has(now.tanggal) };
}

/** Endpoint ringkas untuk Home Screen Widget Android (tanpa data sensitif). */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  const userId = cekTokenWidget(token);
  if (!userId) {
    return Response.json({ ok: false, alasan: "Token widget tidak valid." }, { status: 401 });
  }
  if (!URL_SB || !SERVICE) {
    return Response.json({ ok: false, alasan: "Server belum dikonfigurasi." }, { status: 503 });
  }

  const admin = createClient(URL_SB, SERVICE);
  const { data: saya } = await admin
    .from("profiles")
    .select("id, nama, peran, jadwal_hari, jadwal_jam, zona")
    .eq("id", userId)
    .maybeSingle();

  if (!saya) {
    return Response.json({ ok: false, alasan: "Profil tidak ditemukan." }, { status: 404 });
  }

  const profilSaya = saya as ProfilRow;
  let target: ProfilRow | null = profilSaya;
  const sebagaiPemantau = profilSaya.peran === "pemantau";

  if (sebagaiPemantau) {
    const { data: pas } = await admin.from("pasangan").select("teman_id").eq("pemantau_id", userId).maybeSingle();
    if (!pas?.teman_id) {
      return Response.json(
        {
          ok: true,
          peran: "pemantau",
          nama: profilSaya.nama,
          streak: 0,
          suasana: "libur",
          ekspresi: "senang",
          judul: "Belum terhubung",
          sub: "Masukkan kode pasangan di Pengaturan Elevo.",
          url: "/atur",
          minggu: URUT_MINGGU.map((d) => ({ h: HURUF_HARI[d], s: "libur" })),
          diperbarui: new Date().toISOString(),
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const { data: teman } = await admin
      .from("profiles")
      .select("id, nama, peran, jadwal_hari, jadwal_jam, zona")
      .eq("id", pas.teman_id)
      .maybeSingle();
    target = (teman as ProfilRow | null) ?? null;
  }

  if (!target) {
    return Response.json({ ok: false, alasan: "Data pasangan tidak ditemukan." }, { status: 404 });
  }

  const now = waktuLokal(target.zona);
  const batas = new Date(Date.UTC(now.tahun, now.bulan - 1, now.tgl - 180));
  const { data: rows } = await admin
    .from("sesi")
    .select("tanggal, program, status")
    .eq("teman_id", target.id)
    .gte("tanggal", isoUtc(batas))
    .order("tanggal", { ascending: false });

  const sesi = (rows ?? []) as SesiRow[];
  const jadwal = target.jadwal_hari?.length ? target.jadwal_hari : [1, 2, 3, 5, 6];
  const { streak, minggu, sudahHariIni } = hitungDariTanggal(sesi, jadwal, now);

  const hariIniRows = sesi.filter((s) => s.tanggal.slice(0, 10) === now.tanggal);
  const sedangLatihan = hariIniRows.some((s) => s.status === "berjalan");
  const sesiSahHariIni = hariIniRows.find((s) => STATUS_SAH.has(s.status));
  const hariJadwal = jadwal.includes(now.hari);
  const jamTeks = (target.jadwal_jam || "07:00").slice(0, 5).replace(":", ".");
  const [jj, mm] = (target.jadwal_jam || "07:00").split(":").map(Number);
  const menitJadwal = (jj || 7) * 60 + (mm || 0);
  const progId = sesiSahHariIni?.program ?? programHari(jadwal, now.tahun, now.bulan - 1, now.tgl);
  const progLabel = progId ? `Program ${progId}: ${PROGRAMS[progId].judul}` : "Latihan hari ini";

  let suasana: "aman" | "waktunya" | "darurat" | "libur";
  let ekspresi: "bangga" | "semangat" | "sedih" | "tidur";
  let judul: string;
  let sub: string;

  if (sudahHariIni) {
    suasana = "aman";
    ekspresi = "bangga";
    judul = sebagaiPemantau ? `${target.nama} sudah WO!` : "Aman hari ini!";
    sub = sebagaiPemantau
      ? sesiSahHariIni?.status === "menunggu"
        ? `${progLabel} · Menunggu dicek`
        : `${progLabel} · Streak terjaga`
      : `${progLabel} selesai`;
  } else if (sedangLatihan) {
    suasana = "waktunya";
    ekspresi = "semangat";
    judul = sebagaiPemantau ? `${target.nama} lagi WO!` : "Lanjutkan latihan!";
    sub = sebagaiPemantau ? "Ketuk untuk pantau live sekarang" : "Sesi hari ini masih berjalan";
  } else if (!hariJadwal) {
    suasana = "libur";
    ekspresi = "tidur";
    judul = "Rest day";
    sub = sebagaiPemantau ? `${target.nama} libur · Streak aman` : "Istirahat dulu, streak tetap aman";
  } else if (now.menit >= 18 * 60 || now.menit >= menitJadwal + 120) {
    suasana = "darurat";
    ekspresi = "sedih";
    judul = sebagaiPemantau ? `${target.nama} belum WO` : "Api hampir padam!";
    sub = sebagaiPemantau ? `Jadwal ${jamTeks} · Ingatkan yuk` : `Yuk WO sebelum 23.59 · ${progLabel}`;
  } else {
    suasana = "waktunya";
    ekspresi = "semangat";
    judul = sebagaiPemantau ? `Jadwal ${target.nama} ${jamTeks}` : `Waktunya WO ${jamTeks}`;
    sub = `${progLabel}`;
  }

  return Response.json(
    {
      ok: true,
      peran: profilSaya.peran,
      nama: target.nama,
      streak,
      suasana,
      ekspresi,
      judul,
      sub,
      url: sebagaiPemantau ? "/pemantau" : "/",
      minggu,
      diperbarui: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
