"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Api, Memuat, Shell } from "@/components/ui";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";
import {
  HARI_JADWAL,
  JAM_JADWAL,
  MILESTONE,
  NAMA_HARI,
  STATUS_SAH,
  hitungStreak,
  riwayatDemo,
  sameDay,
  semuaSesi,
  type Sesi,
} from "@/lib/data";
import { PROGRAMS } from "@/lib/program";

export default function Beranda() {
  const akun = useAkun();
  const boleh = useWajibMasuk("teman");
  const [sesi, setSesi] = useState<Sesi[] | null>(() => (akun.demo ? riwayatDemo() : null));
  const [pilih, setPilih] = useState<"A" | "B">("A");
  const [galat, setGalat] = useState("");
  const uid = akun.profil?.id;

  useEffect(() => {
    if (akun.demo) return setSesi(semuaSesi());
    if (!boleh || !uid) return;
    repo
      .riwayat(uid)
      .then(setSesi)
      .catch((e) => setGalat(pesanError(e)));
  }, [akun.demo, boleh, uid]);

  if (!boleh || !sesi) {
    return galat ? (
      <Shell>
        <p className="mt-20 text-bata">Data tidak bisa dimuat: {galat}</p>
      </Shell>
    ) : (
      <Memuat />
    );
  }

  const jadwal = akun.demo ? HARI_JADWAL : akun.profil!.jadwal_hari;
  const jam = akun.demo ? JAM_JADWAL : akun.profil!.jadwal_jam.slice(0, 5).replace(":", ".");
  const hariIni = new Date();
  const { streak, kartuSisa } = hitungStreak(sesi, jadwal, hariIni);
  const target = MILESTONE.find((m) => m > streak) ?? 100;
  const dariSebelumnya = [0, ...MILESTONE].filter((m) => m <= streak).pop() ?? 0;
  const hariIniSemua = sesi.filter((s) => sameDay(new Date(s.tanggal), hariIni) && !s.demo);
  const sudahHariIni = hariIniSemua.find((s) => STATUS_SAH.includes(s.status));
  const diulangHariIni = !sudahHariIni && hariIniSemua.some((s) => s.status === "diulang");
  const berjalan = hariIniSemua.find((s) => s.status === "berjalan");
  const jadwalHariIni = jadwal.includes(hariIni.getDay());
  const selesai = sesi.filter((s) => s.status !== "berjalan" && s.status !== "tidak_sah");

  // Minggu berjalan, Senin sampai Minggu.
  const senin = new Date(hariIni);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  const minggu = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(senin);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <Shell>
      <header className="flex items-baseline justify-between">
        <p className="angka text-3xl font-extrabold">{akun.profil ? `Hai, ${akun.profil.nama}` : "elevo"}</p>
        <p className="text-tinta-2">
          {hariIni.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </header>

      {/* Streak */}
      <section aria-labelledby="judul-streak" className="mt-8">
        <div className="flex items-end gap-4">
          <Api nyala className="h-32 w-auto shrink-0" />
          <div>
            <p className="angka text-[7.5rem] font-extrabold" aria-hidden="true">
              {streak}
            </p>
            <h2 id="judul-streak" className="mt-1 text-lg font-bold">
              <span className="sr-only">{streak} </span>hari jadwal beruntun
            </h2>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex justify-between text-sm text-tinta-2">
            <span>{dariSebelumnya}</span>
            <span>
              {target - streak} lagi menuju {target}
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-kertas">
            <div
              className="h-full rounded-full bg-api"
              style={{ width: `${Math.min(100, ((streak - dariSebelumnya) / (target - dariSebelumnya)) * 100)}%` }}
            />
          </div>
        </div>

        <ol className="mt-6 grid grid-cols-7 gap-1.5" aria-label="Minggu ini">
          {minggu.map((d) => {
            const terjadwal = jadwal.includes(d.getDay());
            const ada = sesi.some((s) => sameDay(new Date(s.tanggal), d) && STATUS_SAH.includes(s.status));
            const ini = sameDay(d, hariIni);
            const lewat = d < hariIni && !ini;
            const keadaan = !terjadwal ? "rest" : ada ? "sah" : ini ? "hari ini" : lewat ? "bolong" : "nanti";
            return (
              <li key={d.toISOString()} className="text-center">
                <span className="text-xs text-tinta-2">{NAMA_HARI[d.getDay()]}</span>
                <span
                  title={keadaan}
                  className={`mt-1 grid aspect-square place-items-center rounded-xl text-sm font-bold ${
                    keadaan === "sah"
                      ? "bg-tinta text-api"
                      : keadaan === "hari ini"
                        ? "bg-kertas ring-3 ring-api"
                        : keadaan === "bolong"
                          ? "bg-bata/15 text-bata"
                          : keadaan === "rest"
                            ? "border-2 border-dashed border-anatomi text-anatomi"
                            : "bg-kertas text-tinta-2"
                  }`}
                >
                  {d.getDate()}
                </span>
                <span className="sr-only">{keadaan}</span>
              </li>
            );
          })}
        </ol>

        <p className="mt-4 flex items-center gap-2 text-tinta-2">
          <span className="flex gap-1" aria-hidden="true">
            {[0, 1].map((i) => (
              <span
                key={i}
                className={`inline-block h-5 w-3.5 rounded-[3px] ${i < kartuSisa ? "bg-tinta" : "border-2 border-anatomi"}`}
              />
            ))}
          </span>
          {kartuSisa} kartu bolong tersisa bulan ini
        </p>
      </section>

      {/* Latihan hari ini */}
      <section aria-labelledby="judul-hari-ini" className="mt-10">
        <h2 id="judul-hari-ini" className="angka text-4xl font-extrabold">
          {berjalan
            ? "Sesi belum selesai"
            : sudahHariIni
              ? "Hari ini beres"
              : jadwalHariIni
                ? `Jadwal hari ini, ${jam}`
                : "Hari ini rest day"}
        </h2>
        <p className="mt-1 text-tinta-2">
          {berjalan
            ? "Lanjutkan sebelum 23.59. Lewat dari itu, sesi tidak sah."
            : sudahHariIni
            ? sudahHariIni.status === "disetujui"
              ? "Sesimu sudah disetujui pemantau."
              : "Sesimu sedang dicek pemantau."
            : diulangHariIni
              ? "Pemantau minta ulang sesimu. Kamu bisa latihan lagi hari ini."
            : jadwalHariIni
              ? "Pilih program, lalu mulai. Timer jalan setelah foto awal."
              : "Rest day tidak memutus streak. Mau latihan tetap boleh."}
        </p>

        {!akun.demo && !akun.rekan && (
          <p className="mt-4 rounded-2xl bg-kertas p-4">
            Belum ada pemantau. <Link href="/atur" className="font-bold underline">Bagikan kodemu</Link> supaya sesimu ada yang cek.
          </p>
        )}

        {berjalan ? (
          <Link
            href="/latihan"
            className="mt-5 block rounded-2xl bg-api px-5 py-5 text-center text-xl font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none"
          >
            Lanjutkan sesi
          </Link>
        ) : !sudahHariIni || akun.demo ? (
        <>
        <fieldset className="mt-5 grid min-w-0 gap-3">
          <legend className="sr-only">Pilih program</legend>
          {(["A", "B"] as const).map((id) => {
            const p = PROGRAMS[id];
            const aktif = pilih === id;
            return (
              <label
                key={id}
                className={`relative flex min-w-0 cursor-pointer gap-4 overflow-hidden rounded-3xl p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-api ${
                  aktif ? "bg-tinta text-kertas" : "bg-kertas"
                }`}
              >
                <input
                  type="radio"
                  name="program"
                  value={id}
                  checked={aktif}
                  onChange={() => setPilih(id)}
                  className="sr-only"
                />
                <span className="angka w-16 shrink-0 text-6xl font-extrabold">{p.menit}&prime;</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold">
                    Program {id}: {p.judul}
                  </span>
                  <span className={`block ${aktif ? "text-kertas/70" : "text-tinta-2"}`}>{p.ringkas}</span>
                  <span className={`mt-1 block truncate text-sm ${aktif ? "text-api" : "text-tinta-2"}`}>
                    {[...new Set(p.gerakan.map((g) => g.nama))].slice(0, 4).join(", ")}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <Link
          href={`/latihan?program=${pilih}`}
          className="mt-5 block rounded-2xl bg-api px-5 py-5 text-center text-xl font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition active:translate-y-1 active:shadow-none"
        >
          Mulai latihan
        </Link>
        </>
        ) : null}
      </section>

      {/* Mood */}
      <section aria-labelledby="judul-mood" className="mt-10">
        <h2 id="judul-mood" className="text-lg font-bold">
          Mood sebelum dan sesudah, 5 sesi terakhir
        </h2>
        {selesai.length === 0 && <p className="mt-2 text-tinta-2">Mood tercatat setelah sesi pertamamu terkirim.</p>}
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {selesai.slice(0, 5).map((s) => (
            <li key={s.id} className="rounded-2xl bg-kertas py-3 text-center">
              <span className="block text-xl opacity-60">{s.moodAwal}</span>
              <span className="block text-2xl">{s.moodAkhir}</span>
              <span className="mt-1 block text-xs text-tinta-2">
                {new Date(s.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
