"use client";

import { Langit } from "@/components/Langit";
import { ApiStreak } from "@/components/ApiStreak";
import Link from "next/link";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { MaskotBicara, type Ekspresi } from "@/components/Maskot";
import { tipsHariIni } from "@/lib/makan";
import { PROGRAMS, programTanggal } from "@/lib/program";
import { Memuat, PilihTema, Shell } from "@/components/ui";
import { useRiwayat } from "@/components/useRiwayat";
import { HARI_JADWAL, JAM_JADWAL, NAMA_HARI, STATUS_SAH, hitungStreak, sameDay } from "@/lib/data";
import { sb } from "@/lib/supabase";

type Pintasan = { href: string; judul: string; isi: string; ikon: React.ReactNode; angka?: number };

const IKON = {
  mulai: <path d="M8 5.5v13l10.5-6.5z" />,
  beat: <path d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5c.4 0 .7.1 1 .2V5.6l11-2.1v12.9a2.5 2.5 0 1 1-1.5-2.3V7.2l-8 1.5z" />,
  makan: (
    <>
      <circle cx="13" cy="13" r="7.5" />
      <circle cx="13" cy="13" r="3.5" />
      <path d="M3.5 3v5.5a1.5 1.5 0 0 0 3 0V3M5 9.5V21" />
    </>
  ),
  riwayat: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3 4v4h4M12 7.5V12l3 2" />
    </>
  ),
  cek: (
    <>
      <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  jadwal: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  kode: (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H21M17.5 12v3.5M20.5 12v2.5" />
    </>
  ),
  notif: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  foto: (
    <>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  saran: <path d="M4 5h16v11H9l-5 4z" />,
  progres: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="m7 15 4-4 3 3 5-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.5v.5" />
    </>
  ),
  atur: (
    <>
      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="8" cy="17" r="2" />
    </>
  ),
};

function Ikon({ children, className = "h-6 w-6" }: { children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function sapaan(jam: number) {
  if (jam < 4) return "Good evening";
  if (jam < 11) return "Good morning";
  if (jam < 18) return "Good afternoon";
  return "Good evening";
}

export default function Menu() {
  const a = useAkun();
  const boleh = useWajibMasuk();
  const { sesi } = useRiwayat(boleh);

  if (!boleh) return <Memuat />;

  const peran = a.demo ? "demo" : a.profil!.peran;
  const teman = peran === "teman" ? a.profil : a.rekan;
  const tersambung = a.demo || !!a.rekan;
  const jadwal = a.demo ? HARI_JADWAL : (teman?.jadwal_hari ?? HARI_JADWAL);
  const rencanaHariIni = programTanggal(jadwal, new Date()) ?? "D";
  const jam = a.demo ? JAM_JADWAL : (teman?.jadwal_jam?.slice(0, 5).replace(":", ".") ?? "");
  const hariIni = new Date();
  const nama = a.demo ? "Demo guest" : a.profil!.nama;

  const semua = sesi ?? [];
  const sah = semua.filter((s) => STATUS_SAH.includes(s.status));
  const senin = new Date(hariIni);
  senin.setHours(0, 0, 0, 0);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  const minggu = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(senin);
    d.setDate(d.getDate() + i);
    return d;
  });
  const mingguIni = sah.filter((s) => new Date(s.tanggal) >= senin).length;
  const streak = sesi ? hitungStreak(sesi, jadwal, hariIni).streak : null;
  const perluCek = semua.filter((s) => s.status === "menunggu").length;
  const berjalan = semua.find((s) => s.status === "berjalan" && sameDay(new Date(s.tanggal), hariIni));
  const sudahHariIni = sah.some((s) => sameDay(new Date(s.tanggal), hariIni));
  const jadwalHariIni = jadwal.includes(hariIni.getDay());

  // Berat: data terbaru dibanding data terlama dalam 30 hari terakhir.
  const berat = semua.filter((s) => s.berat !== null);
  const batas = new Date(hariIni.getTime() - 30 * 864e5);
  const beratBaru = berat[0]?.berat ?? null;
  const beratLama = [...berat].reverse().find((s) => new Date(s.tanggal) >= batas)?.berat ?? null;
  const selisih = beratBaru !== null && beratLama !== null ? beratBaru - beratLama : null;
  const menitBulanIni = Math.round(
    sah
      .filter((s) => {
        const d = new Date(s.tanggal);
        return d.getMonth() === hariIni.getMonth() && d.getFullYear() === hariIni.getFullYear();
      })
      .reduce((t, s) => t + s.durasi, 0) / 60,
  );

  // Kartu aksi utama: satu hal terpenting untuk dilakukan sekarang.
  const aksi =
    peran === "pemantau"
      ? !tersambung
        ? { href: "/atur#sambung", kecil: "Not connected", judul: "Enter code", isi: "Ask your partner for their 6-letter code.", terang: true }
        : berjalan
          ? { href: "/pemantau", kecil: `${a.rekan!.nama} is working out`, judul: "Watch live", isi: "Follow the workout live, move by move.", terang: true }
          : perluCek
            ? { href: "/pemantau", kecil: "Waiting for you", judul: `${perluCek} to review`, isi: "Check the photos and duration, then approve or ask for a redo.", terang: true }
            : { href: "/pemantau", kecil: "All clear", judul: "All reviewed", isi: "New sessions show up once your partner sends them.", terang: false }
      : berjalan
        ? { href: "/latihan", kecil: "Unfinished session", judul: "Resume workout", isi: "Finish and send it before 23.59.", terang: true }
        : sudahHariIni
          ? { href: "/riwayat", kecil: "Today", judul: "Workout done", isi: "Your session has been sent to your monitor.", terang: false }
          : jadwalHariIni
            ? {
                href: "/",
                kecil: `Scheduled today, ${jam}`,
                judul: "Start workout",
                isi: `Today's plan: Program ${rencanaHariIni}, ${PROGRAMS[rencanaHariIni].judul}.`,
                terang: true,
              }
            : { href: "/", kecil: "Rest day", judul: "Feel like training?", isi: "Rest days keep your streak. Training is still welcome.", terang: false };

  // Maskot Nyala: ekspresi dan kalimat ikut keadaan hari ini.
  const kenalan = "Aku Nyala, maskot Elevo. Ketuk aku kalau butuh semangat.";
  const maskot: { ekspresi: Ekspresi; kalimat: string[] } =
    peran === "pemantau"
      ? !tersambung
        ? { ekspresi: "sedih", kalimat: ["Belum ada teman yang dipantau. Masukkan kodenya, ya.", kenalan] }
        : berjalan
          ? { ekspresi: "semangat", kalimat: [`${a.rekan!.nama} sedang latihan sekarang!`, "Nanti ada notifikasi saat sesinya terkirim.", kenalan] }
          : perluCek
            ? { ekspresi: "kaget", kalimat: [`Ada ${perluCek} sesi menunggu dicek!`, "Cek foto dan durasinya, lalu setujui.", kenalan] }
            : { ekspresi: "senang", kalimat: ["Semua sesi sudah dicek. Santai dulu.", `Streak ${a.rekan!.nama} sekarang ${streak ?? 0} hari.`, kenalan] }
      : berjalan
        ? { ekspresi: "semangat", kalimat: ["Sesimu belum selesai. Ayo tuntaskan!", "Aku tunggu di garis akhir.", kenalan] }
        : sudahHariIni
          ? { ekspresi: "bangga", kalimat: ["Latihan hari ini beres. Keren!", `Streak ${streak ?? 0} hari. Pertahankan, ya.`, "Minum air putih yang banyak.", kenalan] }
          : jadwalHariIni
            ? { ekspresi: "semangat", kalimat: [`Jadwal latihan hari ini jam ${jam}. Siap?`, "Pilih program, aku temani sampai selesai.", "Pemanasan dulu biar tidak cedera.", kenalan] }
            : { ekspresi: "tidur", kalimat: ["Hari ini rest day. Aku tidur dulu, ya.", "Istirahat juga bagian dari latihan.", kenalan] };

  const pintasan: Pintasan[] = [
    ...(peran === "demo"
      ? [{ href: "/pemantau", judul: "Review sessions", isi: "Monitor view", ikon: IKON.cek, angka: perluCek }]
      : []),
    { href: "/progres", judul: "Progress", isi: "Weight, minutes, and photos", ikon: IKON.progres },
    { href: "/riwayat", judul: "History", isi: "Every session and its status", ikon: IKON.riwayat },
    { href: "/makan", judul: "Food", isi: "Your plate, swaps, and things to avoid", ikon: IKON.makan },
    { href: "/beat", judul: "Nyala Beat", isi: "Dance game with your camera (beta)", ikon: IKON.beat },
    ...(peran === "teman"
      ? [
          { href: "/atur#jadwal", judul: "Schedule", isi: jam ? `Starts at ${jam}` : "Days and time", ikon: IKON.jadwal },
          { href: "/atur#pemantau", judul: "Monitor", isi: a.rekan ? a.rekan.nama : "Share your code", ikon: IKON.kode },
        ]
      : []),
    ...(peran === "pemantau"
      ? [{ href: "/atur#sambung", judul: "Partner", isi: a.rekan ? a.rekan.nama : "Enter code", ikon: IKON.kode }]
      : []),
    ...(peran !== "demo"
      ? [{ href: "/atur#notif", judul: "Notifications", isi: "Reminders and session updates", ikon: IKON.notif }]
      : []),
    ...(peran === "teman"
      ? [{ href: "/atur#foto", judul: "Proof photos", isi: "Manage your photos", ikon: IKON.foto }]
      : []),
    ...(peran === "demo"
      ? [{ href: "/atur", judul: "Settings", isi: "Clear demo data", ikon: IKON.atur }]
      : []),
    { href: "/saran", judul: "Feedback", isi: "Send an idea or report", ikon: IKON.saran },
    { href: "/tentang", judul: "About Elevo", isi: "How it works and the rules", ikon: IKON.info },
  ];

  return (
    <Shell>
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-tinta-2" suppressHydrationWarning>{sapaan(hariIni.getHours())},</p>
          <h1 className="angka mt-1 truncate text-5xl font-extrabold lg:text-6xl">{nama}</h1>
          <p className="mt-2 text-sm text-tinta-2" suppressHydrationWarning>
            {hariIni.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
            {peran === "pemantau" && a.rekan && `. Monitoring ${a.rekan.nama}`}
          </p>
        </div>
        <MaskotBicara ekspresi={maskot.ekspresi} kalimat={maskot.kalimat} className="lg:w-[26rem]" />
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Aksi utama: satu hal terpenting sekarang */}
        <Link
          href={aksi.href}
          className={`group flex items-center gap-4 rounded-3xl p-6 lg:col-span-2 ${
            aksi.terang ? "tetap-terang bg-api text-tinta" : "bg-kertas"
          }`}
        >
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-bold ${aksi.terang ? "text-tinta/70" : "text-tinta-2"}`}>{aksi.kecil}</p>
            <p className="angka mt-1 text-4xl font-extrabold lg:text-5xl">{aksi.judul}</p>
            <p className={`mt-1 ${aksi.terang ? "text-tinta/80" : "text-tinta-2"}`}>{aksi.isi}</p>
          </div>
          <span
            aria-hidden="true"
            className={`grid h-14 w-14 shrink-0 place-items-center rounded-full transition-transform group-active:scale-90 ${
              aksi.terang ? "bg-tinta text-api" : "bg-tinta text-kertas"
            }`}
          >
            <Ikon className="h-6 w-6">{IKON.mulai}</Ikon>
          </span>
        </Link>

        {/* Streak dan minggu ini */}
        <section aria-label="Streak" className="matras-garis langit-kartu relative isolate overflow-hidden rounded-3xl p-6 text-kertas">
          <Langit cakrawala={4.2} bukit={3.4} hp={{ cakrawala: 3.6, bukit: 3.2 }} kecil />
          <ApiStreak streak={streak ?? 0} kecil className="absolute top-3 right-3 h-20 w-auto sm:h-24" />
          <p className="angka text-7xl font-extrabold">{streak ?? "–"}</p>
          <p className="mt-1 text-kertas/70">day streak</p>
          <div className="mt-5 flex items-center justify-between text-sm">
            <span className="text-kertas/70">This week</span>
            <span className="font-bold">
              {sesi ? mingguIni : "–"} of {jadwal.length} sessions
            </span>
          </div>
          <ol className="mt-2 grid grid-cols-7 gap-1.5" aria-label="This week">
            {minggu.map((d) => {
              const terjadwal = jadwal.includes(d.getDay());
              const ada = sah.some((s) => sameDay(new Date(s.tanggal), d));
              const ini = sameDay(d, hariIni);
              return (
                <li key={d.toISOString()} className="text-center">
                  <span
                    className={`block h-2.5 rounded-full ${
                      ada ? "bg-api" : ini ? "bg-white/40" : terjadwal ? "bg-white/15" : "bg-white/5"
                    }`}
                  />
                  <span className={`mt-1 block text-[11px] ${ini ? "font-bold text-api" : "text-kertas/50"}`}>
                    {NAMA_HARI[d.getDay()]}
                  </span>
                  <span className="sr-only">{ada ? "sah" : terjadwal ? "terjadwal" : "rest day"}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {/* Angka: langsung di halaman, dipisah garis */}
      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-3xl bg-sah-lembut p-5">
          <dt className="text-sm text-tinta-2">Latest weight</dt>
          <dd className="angka mt-1 text-5xl font-extrabold">
            {beratBaru !== null ? beratBaru.toFixed(1) : "–"}
            <span className="text-2xl text-anatomi"> kg</span>
          </dd>
          {selisih !== null && Math.abs(selisih) >= 0.05 && (
            <dd className={`mt-1 text-sm font-bold ${selisih < 0 ? "text-sah" : "text-bata"}`}>
              {selisih < 0 ? "Down" : "Up"} {Math.abs(selisih).toFixed(1)} kg in 30 days
            </dd>
          )}
        </div>
        <div className="rounded-3xl bg-kertas p-5">
          <dt className="text-sm text-tinta-2">Training this month</dt>
          <dd className="angka mt-1 text-5xl font-extrabold">
            {sesi ? menitBulanIni : "–"}
            <span className="text-2xl text-anatomi"> min</span>
          </dd>
        </div>
      </dl>

      {/* Tips makan hari ini */}
      <Link href="/makan" className="group mt-4 flex items-start gap-4 rounded-3xl bg-sah-lembut p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sah text-kertas" aria-hidden="true">
          <Ikon className="h-6 w-6">{IKON.makan}</Ikon>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-tinta-2">Food tip of the day</span>
          <span className="mt-0.5 block font-bold">{tipsHariIni()}</span>
          <span className="mt-2 block text-sm font-bold text-sah group-hover:underline">Open the food guide</span>
        </span>
      </Link>

      <div className="mt-4 rounded-3xl bg-kertas p-5">
        <p className="mb-3 font-bold">Appearance</p>
        <PilihTema />
      </div>

      {/* Halaman lain: daftar biasa, bukan kotak-kotak */}
      <nav aria-label="Halaman lain" className="mt-4 rounded-3xl bg-kertas px-5 py-1">
        <ul className="divide-y divide-garis">
          {pintasan.map((it) => (
            <li key={it.href}>
              <Link href={it.href} className="group flex items-center gap-4 py-4">
                <span className="text-tinta-2 transition-colors group-hover:text-tinta">
                  <Ikon>{it.ikon}</Ikon>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{it.judul}</span>
                  <span className="block truncate text-sm text-tinta-2">{it.isi}</span>
                </span>
                {!!it.angka && (
                  <span className="angka grid h-8 min-w-8 place-items-center rounded-full bg-api px-2 text-lg font-extrabold text-tinta">
                    {it.angka}
                    <span className="sr-only"> perlu dicek</span>
                  </span>
                )}
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-anatomi transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Akun (di laptop sudah ada di sidebar) */}
      {!a.demo && (
        <section aria-label="Akun" className="mt-4 flex items-center gap-4 rounded-3xl bg-kertas p-5 lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="font-bold">{nama}</p>
            <p className="truncate text-sm text-tinta-2">
              {peran === "teman" ? "Yang latihan" : "Pemantau"}, {a.sesi?.user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => sb().auth.signOut()}
            className="shrink-0 rounded-xl border-2 border-tinta/15 px-3 py-2 text-sm font-bold"
          >
            Keluar
          </button>
        </section>
      )}
    </Shell>
  );
}
