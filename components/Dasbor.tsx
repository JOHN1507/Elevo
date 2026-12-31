"use client";

import { useState } from "react";
import { STATUS, jam, tgl } from "./DaftarRiwayat";
import { Figur, Pil } from "./ui";
import { artiMood, formatDurasi, type Sesi } from "@/lib/data";
import { WajahMood } from "@/components/Maskot";
import { PROGRAMS, type ProgramId } from "@/lib/program";

/* ---------- Langkah sesi hari ini ---------- */

const LANGKAH = ["Mood", "First photo", "Workout", "Proof photos", "Sent", "Reviewed"];

/**
 * Posisi sesi hari ini dalam alurnya. `sesi` adalah sesi hari ini (kalau ada).
 * Hasil: indeks langkah yang sedang berjalan; LANGKAH.length berarti semua beres.
 */
function posisi(sesi?: Sesi) {
  if (!sesi) return 0;
  if (sesi.status === "berjalan") return sesi.selesaiGerak ? 3 : 2;
  if (sesi.status === "menunggu") return 5;
  return LANGKAH.length;
}

export function LangkahSesi({ sesi, terjadwal }: { sesi?: Sesi; terjadwal: boolean }) {
  const kini = posisi(sesi);
  const diulang = sesi?.status === "diulang" || sesi?.status === "tidak_sah";
  const keterangan = (i: number) => {
    if (!sesi) return i === 0 ? (terjadwal ? "Today" : "Rest day") : "";
    if (i === 1) return `Jam ${jam(sesi.tanggal)}`;
    if (i === 2 && kini > 2) return formatDurasi(sesi.durasi);
    if (i === 4 && kini > 4) return "Received";
    if (i === 5) return diulang ? STATUS[sesi.status].teks : kini === 5 ? "Waiting" : kini > 5 ? "Approved" : "";
    if (i === kini) return "In progress";
    return "";
  };
  return (
    <ol className="grid grid-cols-3 gap-y-5 sm:grid-cols-6">
      {LANGKAH.map((l, i) => {
        const beres = i < kini && !(diulang && i === 5);
        const aktif = i === kini && !!sesi;
        const gagal = diulang && i === 5;
        return (
          <li key={l} className="relative flex flex-col items-center text-center">
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-4 hidden h-0.5 sm:block ${i <= kini ? "bg-sah" : "bg-garis"}`}
                style={{ left: "calc(-50% + 1.5rem)", right: "calc(50% + 1.5rem)" }}
              />
            )}
            <span
              className={`relative grid h-8 w-8 place-items-center rounded-full ${
                gagal
                  ? "bg-bata-lembut text-bata"
                  : beres
                    ? "bg-sah-lembut text-sah"
                    : aktif
                      ? "bg-tinta text-kertas ring-4 ring-api-lembut"
                      : "border-2 border-dashed border-garis text-tinta-2"
              }`}
            >
              {beres ? (
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
              ) : gagal ? (
                <span className="font-bold">!</span>
              ) : (
                <span className="text-xs font-bold">{i + 1}</span>
              )}
            </span>
            <span className={`mt-2 text-sm font-bold ${beres || aktif || gagal ? "" : "text-tinta-2"}`}>{l}</span>
            <span className="text-xs text-tinta-2">{keterangan(i) || " "}</span>
            <span className="sr-only">{beres ? "selesai" : aktif ? "sedang berjalan" : gagal ? "bermasalah" : "belum"}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Tabel sesi ---------- */

const WARNA_STATUS: Record<Sesi["status"], "api" | "sah" | "bata" | "abu"> = {
  menunggu: "api",
  disetujui: "sah",
  diulang: "bata",
  tidak_sah: "bata",
  berjalan: "abu",
};

const WARNA_PROGRAM: Record<ProgramId, string> = {
  A: "bg-api-lembut text-api-teks",
  B: "bg-sah-lembut text-sah",
  C: "bg-bata-lembut text-bata",
  D: "bg-tinta text-kertas",
  E: "bg-api text-tinta",
};

export function TabelSesi({ list }: { list: Sesi[] }) {
  if (!list.length) return <p className="text-tinta-2">Belum ada sesi.</p>;
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-tinta-2">
          <tr className="border-b border-garis">
            <th scope="col" className="py-2 pr-3 font-bold">Tanggal</th>
            <th scope="col" className="py-2 pr-3 font-bold">Program</th>
            <th scope="col" className="hidden py-2 pr-3 font-bold sm:table-cell">Durasi</th>
            <th scope="col" className="hidden py-2 pr-3 font-bold sm:table-cell">Berat</th>
            <th scope="col" className="hidden py-2 pr-3 font-bold md:table-cell">Mood</th>
            <th scope="col" className="py-2 font-bold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-garis">
          {list.map((s) => {
            const jalan = s.status === "berjalan" || s.status === "tidak_sah";
            return (
              <tr key={s.id}>
                <td className="py-3 pr-3 whitespace-nowrap">
                  <span className="block font-bold">{tgl(s.tanggal)}</span>
                  <span className="text-xs text-tinta-2">{jam(s.tanggal)}</span>
                </td>
                <td className="py-3 pr-3">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`angka grid h-7 w-7 shrink-0 place-items-center rounded-lg text-base font-extrabold ${WARNA_PROGRAM[s.program]}`}
                    >
                      {s.program}
                    </span>
                    <span className="min-w-0">
                      <span className="block leading-tight font-bold">{PROGRAMS[s.program]?.judul ?? `Program ${s.program}`}</span>
                      <span className="block text-xs text-tinta-2 sm:hidden">{jalan ? "–" : `${Math.round(s.durasi / 60)} mnt`}</span>
                    </span>
                  </span>
                </td>
                <td className="hidden py-3 pr-3 tabular-nums sm:table-cell">{jalan ? "–" : formatDurasi(s.durasi)}</td>
                <td className="hidden py-3 pr-3 tabular-nums sm:table-cell">{s.berat !== null ? (
                    <span title={s.beratKira ? "Perkiraan, tanpa timbangan" : undefined}>
                      {s.beratKira ? "≈ " : ""}
                      {s.berat.toFixed(1)} kg
                    </span>
                  ) : (
                    "–"
                  )}
                </td>
                <td className="hidden py-3 pr-3 text-base md:table-cell" aria-label={`Mood ${artiMood(s.moodAwal)} jadi ${artiMood(s.moodAkhir)}`}>
                  <span className="flex items-center gap-1">
                    <WajahMood mood={s.moodAwal} className="h-7 w-7" />
                    {!jalan && (
                      <>
                        <span className="text-tinta-2" aria-hidden="true">→</span>
                        <WajahMood mood={s.moodAkhir} className="h-7 w-7" />
                      </>
                    )}
                  </span>
                </td>
                <td className="py-3">
                  <Pil warna={WARNA_STATUS[s.status]}>{STATUS[s.status].teks}</Pil>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Foto sebelum dan sesudah ---------- */

export function SebelumSesudah({
  awal,
  akhir,
}: {
  awal?: { src?: string; tanggal: string };
  akhir?: { src?: string; tanggal: string };
}) {
  const [geser, setGeser] = useState(50);
  const [terbuka, setTerbuka] = useState(false);
  const ada = Boolean(awal?.src && akhir?.src);
  return (
    <div>
      <div className={`relative overflow-hidden rounded-2xl bg-matras select-none ${ada ? "aspect-[4/5]" : "aspect-[16/10] lg:aspect-[4/5]"}`}>
        {ada ? (
          terbuka ? (
            <>
              <img src={akhir!.src} alt={`Foto depan ${tgl(akhir!.tanggal)}`} className="absolute inset-0 h-full w-full object-cover" />
              <img
                src={awal!.src}
                alt={`Foto depan ${tgl(awal!.tanggal)}`}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ clipPath: `inset(0 ${100 - geser}% 0 0)` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-white"
                style={{ left: `${geser}%` }}
              >
                <span className="absolute top-1/2 left-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#172a3a] shadow-md">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
                  </svg>
                </span>
              </span>
              <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-[#101920]/85 px-2.5 py-1 text-xs font-bold text-white">
                Sebelum, {tgl(awal!.tanggal)}
              </span>
              <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-api px-2.5 py-1 text-xs font-bold text-[#172a3a]">
                Sesudah, {tgl(akhir!.tanggal)}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={geser}
                onChange={(e) => setGeser(Number(e.target.value))}
                aria-label="Geser untuk membandingkan foto sebelum dan sesudah"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
              <button
                type="button"
                onClick={() => setTerbuka(false)}
                className="absolute right-3 bottom-3 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#101920]/85 px-3 py-1.5 text-xs font-bold text-white backdrop-blur transition hover:bg-[#101920]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C7 20 2.73 16.89 1 12c.73-2.06 2.02-3.85 3.68-5.17M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a11.7 11.7 0 0 1-2.16 3.19M1 1l22 22" />
                </svg>
                Sembunyikan
              </button>
            </>
          ) : (
            <div className="matras-garis absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-kertas">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-api ring-1 ring-white/15">
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="9" rx="2.5" />
                  <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
                </svg>
              </div>
              <p className="mt-4 text-base font-extrabold">Foto progres disembunyikan</p>
              <p className="mt-1 text-xs text-kertas/70">
                {tgl(awal!.tanggal)} → {tgl(akhir!.tanggal)}
              </p>
              <button
                type="button"
                onClick={() => setTerbuka(true)}
                className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-api px-5 py-2.5 text-sm font-extrabold text-[#172a3a] transition active:scale-95"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                Lihat perbandingan
              </button>
            </div>
          )
        ) : (
          <>
            <div className="absolute inset-0 grid grid-cols-2">
              <Figur className="h-full w-full p-6 opacity-70" />
              <Figur className="h-full w-full border-l-2 border-kertas p-6 opacity-70" />
            </div>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 bg-kertas"
            >
              <span className="absolute top-1/2 left-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-kertas text-tinta shadow-md">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
                </svg>
              </span>
            </span>
          </>
        )}
      </div>
      {!ada && (
        <p className="mt-3 text-sm text-tinta-2">
          Foto depan dari sesi pertama dan terakhir muncul di sini, lalu bisa digeser untuk dibandingkan.
        </p>
      )}
    </div>
  );
}

/* ---------- Jadwal berikutnya ---------- */

/** Tanggal latihan terjadwal berikutnya. Hari ini dihitung kalau belum ada sesi dan jamnya belum lewat lama. */
export function jadwalBerikutnya(jadwal: number[], sudahHariIni: boolean) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    if (jadwal.includes(d.getDay()) && !(i === 0 && sudahHariIni)) return d;
    d.setDate(d.getDate() + 1);
  }
  return null;
}

/* ---------- Streak terpanjang ---------- */

/** Rangkaian hari jadwal berturut-turut terpanjang yang semuanya punya sesi sah. */
export function streakTerpanjang(list: Sesi[], jadwal: number[]) {
  const sah = new Set(
    list.filter((s) => s.status === "disetujui" || s.status === "menunggu").map((s) => new Date(s.tanggal).toDateString()),
  );
  if (!sah.size) return 0;
  const tanggal = list.map((s) => new Date(s.tanggal).getTime());
  const d = new Date(Math.min(...tanggal));
  d.setHours(0, 0, 0, 0);
  const akhir = new Date();
  let kini = 0;
  let terbaik = 0;
  while (d <= akhir) {
    if (jadwal.includes(d.getDay())) {
      if (sah.has(d.toDateString())) terbaik = Math.max(terbaik, ++kini);
      else if (d.toDateString() !== akhir.toDateString()) kini = 0;
    }
    d.setDate(d.getDate() + 1);
  }
  return terbaik;
}

/* ---------- Grafik batang kecil: menit per minggu ---------- */

export function menitMingguan(list: Sesi[], jumlah = 6) {
  const senin = new Date();
  senin.setHours(0, 0, 0, 0);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  return Array.from({ length: jumlah }, (_, i) => {
    const mulai = new Date(senin);
    mulai.setDate(mulai.getDate() - (jumlah - 1 - i) * 7);
    const akhir = new Date(mulai);
    akhir.setDate(akhir.getDate() + 7);
    const menit = list
      .filter((s) => (s.status === "disetujui" || s.status === "menunggu") && new Date(s.tanggal) >= mulai && new Date(s.tanggal) < akhir)
      .reduce((t, s) => t + s.durasi / 60, 0);
    return { mulai, menit: Math.round(menit) };
  });
}

/** Grafik batang menit per minggu dengan label, untuk halaman Progres. */
export function GrafikMenit({ data }: { data: { mulai: Date; menit: number }[] }) {
  const maks = Math.max(1, ...data.map((d) => d.menit));
  return (
    <figure>
      <div className="flex h-44 items-end gap-2" role="img" aria-label={`Menit latihan per minggu: ${data.map((d) => d.menit).join(", ")}`}>
        {data.map((d, i) => {
          const ini = i === data.length - 1;
          return (
            <div key={d.mulai.toISOString()} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className={`text-xs font-bold tabular-nums ${ini ? "text-tinta" : "text-tinta-2"}`}>{d.menit}</span>
              <span
                className={`w-full max-w-10 rounded-lg ${ini ? "bg-api" : "bg-api-lembut"}`}
                style={{ height: `${Math.max(4, (d.menit / maks) * 100)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((d) => (
          <span key={d.mulai.toISOString()} className="flex-1 text-center text-[10px] text-tinta-2">
            {d.mulai.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function BatangKecil({ data }: { data: { mulai: Date; menit: number }[] }) {
  const maks = Math.max(1, ...data.map((d) => d.menit));
  return (
    <div className="flex h-10 items-end gap-1" role="img" aria-label={`Menit per minggu: ${data.map((d) => d.menit).join(", ")}`}>
      {data.map((d, i) => (
        <span
          key={d.mulai.toISOString()}
          className={`w-2.5 rounded-sm ${i === data.length - 1 ? "bg-api" : "bg-api-lembut"}`}
          style={{ height: `${Math.max(8, (d.menit / maks) * 100)}%` }}
        />
      ))}
    </div>
  );
}

/* ---------- Grafik berat mingguan ---------- */

export function GrafikBerat({ data }: { data: { minggu: Date; rata: number }[] }) {
  if (data.length < 2) return <GrafikBeratAwal data={data} />;
  const W = 320;
  const H = 150;
  const pad = { l: 8, r: 8, t: 26, b: 26 };
  const vals = data.map((d) => d.rata);
  const min = Math.floor(Math.min(...vals) - 0.3);
  const max = Math.ceil(Math.max(...vals) + 0.3);
  const x = (i: number) => pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const garis = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.rata)}`).join(" ");
  const turun = vals[vals.length - 1] - vals[0];

  return (
    <figure>
      <figcaption className="text-sm text-tinta-2">
        {turun <= 0 ? "Down" : "Up"} <strong className="text-tinta">{Math.abs(turun).toFixed(1)} kg</strong> in{" "}
        {data.length} weeks
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full overflow-visible" role="img" aria-label="Grafik rata-rata berat mingguan">
        <path d={`${garis} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`} fill="var(--color-api)" opacity="0.15" />
        <path d={garis} fill="none" stroke="var(--color-tinta)" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(d.rata)} r="4" fill="var(--color-kertas)" stroke="var(--color-tinta)" strokeWidth="2.5" />
            <text x={x(i)} y={y(d.rata) - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-tinta)">
              {d.rata.toFixed(1)}
            </text>
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--color-tinta-2)">
              {d.minggu.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** Belum cukup data: grafik tetap tampil sebagai garis datar di 4 minggu terakhir. */
function GrafikBeratAwal({ data }: { data: { minggu: Date; rata: number }[] }) {
  const W = 320;
  const H = 150;
  const pad = { l: 8, r: 8, t: 26, b: 26 };
  const senin = new Date();
  senin.setHours(0, 0, 0, 0);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  const minggu = Array.from({ length: 4 }, (_, i) => {
    const d = new Date(senin);
    d.setDate(d.getDate() - (3 - i) * 7);
    return d;
  });
  const x = (i: number) => pad.l + (i / (minggu.length - 1)) * (W - pad.l - pad.r);
  const yTengah = pad.t + (H - pad.t - pad.b) / 2;
  const satu = data[0];
  // Titik data satu-satunya ditaruh di minggunya; kalau di luar 4 minggu, di minggu terakhir.
  const posisi = satu ? Math.max(0, minggu.findIndex((m) => m.getTime() === new Date(satu.minggu).setHours(0, 0, 0, 0))) : -1;
  const iTitik = satu ? (posisi >= 0 ? posisi : minggu.length - 1) : -1;

  return (
    <figure>
      <figcaption className="text-sm text-tinta-2">
        {satu ? (
          <>
            Rata-rata minggu ini <strong className="text-tinta">{satu.rata.toFixed(1)} kg</strong>. Naik turunnya terlihat
            mulai minggu depan.
          </>
        ) : (
          "Belum ada data berat. Garis terisi setelah sesi pertama."
        )}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full overflow-visible" role="img" aria-label="Grafik rata-rata berat mingguan, belum cukup data">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad.l} x2={W - pad.r} y1={pad.t + f * (H - pad.t - pad.b)} y2={pad.t + f * (H - pad.t - pad.b)} stroke="var(--color-garis)" strokeWidth="1" />
        ))}
        <path
          d={`M${x(0)},${yTengah} L${x(minggu.length - 1)},${yTengah}`}
          fill="none"
          stroke={satu ? "var(--color-tinta)" : "var(--color-tinta-2)"}
          strokeWidth="2.5"
          strokeDasharray={satu ? undefined : "6 6"}
          strokeLinecap="round"
          opacity={satu ? 1 : 0.5}
        />
        {minggu.map((m, i) => (
          <g key={i}>
            {i === iTitik ? (
              <>
                <circle cx={x(i)} cy={yTengah} r="4" fill="var(--color-kertas)" stroke="var(--color-tinta)" strokeWidth="2.5" />
                <text x={x(i)} y={yTengah - 10} textAnchor={i === minggu.length - 1 ? "end" : "middle"} fontSize="11" fontWeight="700" fill="var(--color-tinta)">
                  {satu!.rata.toFixed(1)}
                </text>
              </>
            ) : satu ? null : (
              <circle cx={x(i)} cy={yTengah} r="3" fill="var(--color-garis)" />
            )}
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--color-tinta-2)">
              {m.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
