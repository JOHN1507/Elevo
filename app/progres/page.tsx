"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { GrafikBerat, GrafikMenit, SebelumSesudah, menitMingguan, streakTerpanjang } from "@/components/Dasbor";
import { tgl } from "@/components/DaftarRiwayat";
import { Kartu, Memuat, Pil, Shell } from "@/components/ui";
import { useRiwayat } from "@/components/useRiwayat";
import { HARI_JADWAL, MOODS, STATUS_SAH, beratMingguan, hitungStreak, type Sesi } from "@/lib/data";
import * as repo from "@/lib/repo";
import { ID_PROGRAM, getProgram } from "@/lib/program";
import { BERAT_BAWAAN, kaloriProgram } from "@/lib/kalori";

const MAKS_GALERI = 12;

export default function Progres() {
  const a = useAkun();
  const boleh = useWajibMasuk();
  const { sesi, galat } = useRiwayat(boleh);
  // Foto depan lewat signed URL (mode Supabase). Kunci: id sesi.
  const [foto, setFoto] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!sesi || a.demo) return;
    const berfoto = sesi.filter((s) => s.fotoPath?.depan);
    const pilih = [...new Set([...berfoto.slice(0, MAKS_GALERI), berfoto[berfoto.length - 1]])].filter(Boolean) as Sesi[];
    if (!pilih.length) return;
    repo
      .urlFoto(pilih.map((s) => s.fotoPath!.depan!))
      .then((urls) => setFoto(Object.fromEntries(pilih.map((s) => [s.id, urls[s.fotoPath!.depan!]]))))
      .catch(() => {
        /* Tanpa foto, halaman tetap menampilkan angka dan grafik. */
      });
  }, [sesi, a.demo]);

  if (galat) {
    return (
      <Shell>
        <p className="mt-20 text-bata">Progres tidak bisa dimuat: {galat}</p>
      </Shell>
    );
  }
  if (!boleh || !sesi) return <Memuat />;

  const pemantau = !a.demo && a.profil?.peran === "pemantau";
  if (pemantau && !a.rekan) {
    return (
      <Shell>
        <h1 className="angka text-5xl font-extrabold">Progress</h1>
        <p className="mt-4 rounded-3xl bg-kertas p-5 text-tinta-2">
          Progres muncul setelah kamu tersambung ke temanmu.{" "}
          <Link href="/atur#sambung" className="font-bold text-tinta underline">
            Masukkan kodenya
          </Link>
        </p>
      </Shell>
    );
  }

  const jadwal = a.demo ? HARI_JADWAL : ((pemantau ? a.rekan?.jadwal_hari : a.profil?.jadwal_hari) ?? HARI_JADWAL);
  const sah = sesi.filter((s) => STATUS_SAH.includes(s.status));
  const { streak } = hitungStreak(sesi, jadwal);
  const terpanjang = Math.max(streak, streakTerpanjang(sesi, jadwal));
  const totalMenit = Math.round(sah.reduce((t, s) => t + s.durasi, 0) / 60);
  // Perkiraan kalori: tiap sesi dihitung dengan berat badan di sesi itu.
  const totalKalori = sah.reduce((t, s) => t + kaloriProgram(getProgram(s.program), s.berat ?? BERAT_BAWAAN).tengah, 0);
  const menit = menitMingguan(sesi, 8);
  const berat = beratMingguan(sesi).slice(-8);
  const selisih = berat.length > 1 ? berat[berat.length - 1].rata - berat[0].rata : null;

  // Mood: berapa sesi yang selesai dengan mood lebih baik dari awalnya.
  const dgnMood = sah.filter((s) => s.moodAkhir);
  const membaik = dgnMood.filter((s) => MOODS.indexOf(s.moodAkhir) > MOODS.indexOf(s.moodAwal)).length;

  const fotoDepan = (s: Sesi) => foto[s.id] ?? s.foto.depan;
  const galeri = sesi.filter((s) => fotoDepan(s)).slice(0, MAKS_GALERI);
  const berfoto = sesi.filter((s) => fotoDepan(s));
  const ada = berfoto.length > 1;

  return (
    <Shell>
      <header>
        <p className="text-sm text-tinta-2">{sah.length ? `Since ${tgl(sah[sah.length - 1].tanggal, true)}` : "No valid sessions yet"}</p>
        <h1 className="angka mt-1 text-5xl font-extrabold">{pemantau ? `${a.rekan!.nama}'s progress` : "Progress"}</h1>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="matras-garis rounded-3xl p-5 text-kertas">
          <dt className="text-sm text-kertas/70">Current streak</dt>
          <dd className="angka mt-3 text-5xl font-extrabold">{streak}</dd>
          <dd className="mt-1 text-sm text-kertas/70">scheduled days</dd>
        </div>
        <div className="rounded-3xl bg-api-lembut p-5">
          <dt className="text-sm text-tinta-2">Longest streak</dt>
          <dd className="angka mt-3 text-5xl font-extrabold">{terpanjang}</dd>
          <dd className="mt-1 text-sm text-tinta-2">{terpanjang > streak ? `${terpanjang - streak} more to match it` : "Record in progress"}</dd>
        </div>
        <div className="rounded-3xl bg-kertas p-5">
          <dt className="text-sm text-tinta-2">Valid sessions</dt>
          <dd className="angka mt-3 text-5xl font-extrabold">{sah.length}</dd>
          <dd className="mt-1 text-sm text-tinta-2">
            {ID_PROGRAM
              .map((id) => [id, sah.filter((s) => s.program === id).length] as const)
              .filter(([, n]) => n > 0)
              .map(([id, n]) => `${n} Program ${id}`)
              .join(", ") || "None yet"}
          </dd>
        </div>
        <div className="rounded-3xl bg-sah-lembut p-5">
          <dt className="text-sm text-tinta-2">Total training</dt>
          <dd className="angka mt-3 text-5xl font-extrabold">
            {totalMenit}
            <span className="text-2xl"> min</span>
          </dd>
          <dd className="mt-1 text-sm text-tinta-2">about {(totalMenit / 60).toFixed(1)} hours</dd>
          <dd className="mt-1 text-sm font-bold text-tinta">≈ {totalKalori.toLocaleString("en-GB")} kcal burned</dd>
        </div>
      </dl>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Kartu
          judul="Weekly average weight"
          id="judul-berat"
          aksi={
            selisih !== null && (
              <Pil warna={selisih <= 0 ? "sah" : "bata"}>
                {selisih <= 0 ? "Down" : "Up"} {Math.abs(selisih).toFixed(1)} kg
              </Pil>
            )
          }
          className="lg:col-span-7"
        >
          <div className="mx-auto max-w-xl">
            <GrafikBerat data={berat} />
          </div>
        </Kartu>

        <Kartu judul="Training minutes per week" id="judul-menit" aksi={<Pil warna="abu">8 weeks</Pil>} className="lg:col-span-5">
          <GrafikMenit data={menit} />
        </Kartu>

        <Kartu judul="Before and after" id="judul-banding" className="lg:col-span-5">
          <SebelumSesudah
            awal={ada ? { src: fotoDepan(berfoto[berfoto.length - 1]), tanggal: berfoto[berfoto.length - 1].tanggal } : undefined}
            akhir={ada ? { src: fotoDepan(berfoto[0]), tanggal: berfoto[0].tanggal } : undefined}
          />
        </Kartu>

        <div className="grid content-start gap-4 lg:col-span-7">
          <Kartu judul="Mood" id="judul-mood">
            {dgnMood.length ? (
              <>
                <p className="angka text-5xl font-extrabold">
                  {membaik}
                  <span className="text-2xl text-tinta-2"> of {dgnMood.length} sessions</span>
                </p>
                <p className="mt-2 text-tinta-2">ended in a better mood than they started.</p>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-matras">
                  <div className="h-full rounded-full bg-sah" style={{ width: `${(membaik / dgnMood.length) * 100}%` }} />
                </div>
              </>
            ) : (
              <p className="text-tinta-2">Mood tercatat setelah sesi pertama terkirim.</p>
            )}
          </Kartu>

          <Kartu judul="Front photos over time" id="judul-galeri" aksi={galeri.length ? <Pil warna="abu">Last {galeri.length}</Pil> : undefined}>
            {galeri.length ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {galeri.map((s) => (
                  <li key={s.id} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-matras">
                    <img src={fotoDepan(s)} alt={`Foto depan ${tgl(s.tanggal)}`} loading="lazy" className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-tinta/70 py-0.5 text-center text-xs text-white">{tgl(s.tanggal)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-tinta-2">
                Foto depan dari setiap sesi muncul di sini. Foto terhapus otomatis setelah 6 bulan, jadi galeri ini
                menampilkan paling banyak 6 bulan terakhir.
              </p>
            )}
          </Kartu>
        </div>
      </div>
    </Shell>
  );
}
