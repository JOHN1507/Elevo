"use client";
import { Maskot, WajahMood } from "@/components/Maskot";
import { bolosDemo, labelAlasan, type Bolos } from "@/lib/bolos";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Figur, Inisial, Kartu, Memuat, Pil, Shell } from "@/components/ui";
import { BatangKecil, GrafikBerat, LangkahSesi, SebelumSesudah, TabelSesi, jadwalBerikutnya, menitMingguan } from "@/components/Dasbor";
import {
  HARI_JADWAL,
  JAM_JADWAL,
  NAMA_HARI,
  beratMingguan,
  formatDurasi,
  hitungStreak,
  riwayatDemo,
  sameDay,
  semuaSesi,
  ubahStatus,
  type Sesi,
  artiMood,
} from "@/lib/data";
import * as repo from "@/lib/repo";
import { jam, tgl } from "@/components/DaftarRiwayat";
import { pesanError } from "@/lib/supabase";
import { PanelLive } from "@/components/PanelLive";
import { PanelBeatLive } from "@/components/PanelBeatLive";
import { ambilLive, dengarSesi, liveDemo, type LiveDiterima } from "@/lib/live";
import { bacaBeatLiveDemo, dengarBeatLive, type LiveBeat } from "@/lib/liveBeat";

export default function Pemantau() {
  const akun = useAkun();
  const boleh = useWajibMasuk("pemantau");
  const [sesi, setSesi] = useState<Sesi[] | null>(() =>
    akun.demo ? riwayatDemo().sort((a, b) => b.tanggal.localeCompare(a.tanggal)) : null,
  );
  const [galat, setGalat] = useState("");
  const temanId = akun.rekan?.id;

  const muat = useCallback(async () => {
    if (akun.demo) return setSesi(semuaSesi());
    if (!temanId) return setSesi([]);
    try {
      const list = await repo.riwayat(temanId);
      // Foto ditampilkan lewat signed URL yang berlaku 5 menit.
      const perlu = list.filter((s) => s.status === "menunggu");
      // Foto depan sesi pertama dan terakhir, untuk perbandingan sebelum dan sesudah.
      const berfoto = list.filter((s) => s.fotoPath?.depan);
      const ujung = [berfoto[berfoto.length - 1], berfoto[0]].filter((s): s is Sesi => !!s && !perlu.includes(s));
      const paths = [
        ...perlu.flatMap((s) => Object.values(s.fotoPath ?? {}) as string[]),
        ...ujung.map((s) => s.fotoPath!.depan!),
      ];
      const urls = await repo.urlFoto(paths);
      for (const s of perlu) {
        for (const [k, v] of Object.entries(s.fotoPath ?? {})) s.foto[k as keyof Sesi["foto"]] = urls[v!];
      }
      for (const s of ujung) s.foto.depan = urls[s.fotoPath!.depan!];
      setSesi(list);
    } catch (e) {
      setGalat(pesanError(e));
    }
  }, [akun.demo, temanId]);

  useEffect(() => {
    if (!boleh) return;
    muat();
    // Muat ulang saat app dibuka lagi, supaya foto dan status terbaru tampil.
    const fokus = () => document.visibilityState === "visible" && muat();
    document.addEventListener("visibilitychange", fokus);
    return () => document.removeEventListener("visibilitychange", fokus);
  }, [boleh, muat]);

  // Pantau live. Realtime mengabarkan sesi baru, perubahan status, dan posisi latihan.
  const [live, setLive] = useState<Record<string, LiveDiterima>>({});
  const [demoLive, setDemoLive] = useState<ReturnType<typeof liveDemo>>(null);
  const [beatLive, setBeatLive] = useState<LiveBeat | null>(null);
  useEffect(() => {
    if (!boleh || akun.demo || !temanId) return;
    return dengarSesi(
      temanId,
      (id, l) => setLive((x) => ({ ...x, [id]: l })),
      () => muat(),
    );
  }, [boleh, akun.demo, temanId, muat]);
  useEffect(() => {
    if (!boleh || akun.demo || !temanId) return;
    return dengarBeatLive(temanId, setBeatLive);
  }, [boleh, akun.demo, temanId]);
  const idBerjalan = sesi?.find((s) => s.status === "berjalan" && sameDay(new Date(s.tanggal), new Date()))?.id;
  useEffect(() => {
    // Cadangan kalau Realtime terputus: ambil posisi tiap 10 detik selama ada sesi berjalan.
    if (!boleh || akun.demo || !idBerjalan) return;
    const ambil = () =>
      ambilLive(idBerjalan)
        .then((r) => {
          if (r.status !== "berjalan") return muat();
          if (r.live) setLive((x) => (x[idBerjalan] && x[idBerjalan].at >= r.live!.at ? x : { ...x, [idBerjalan]: r.live! }));
        })
        .catch(() => {});
    ambil();
    const id = setInterval(ambil, 10_000);
    return () => clearInterval(id);
  }, [boleh, akun.demo, idBerjalan, muat]);
  useEffect(() => {
    // Mode demo: posisi dari tab latihan lain di browser yang sama.
    if (!akun.demo) return;
    const baca = () => {
      setDemoLive((lama) => {
        const baru = liveDemo();
        // Sesi demo baru saja dikirim: muat ulang supaya muncul di Perlu dicek.
        if (lama && !baru) muat();
        return baru;
      });
      setBeatLive(bacaBeatLiveDemo());
    };
    baca();
    const id = setInterval(baca, 1000);
    window.addEventListener("storage", baca);
    return () => {
      clearInterval(id);
      window.removeEventListener("storage", baca);
    };
  }, [akun.demo, muat]);

  const ubah = async (id: string, status: "disetujui" | "diulang") => {
    if (akun.demo) {
      ubahStatus(id, status);
      return setSesi(semuaSesi());
    }
    try {
      await repo.cekSesi(id, status);
      repo.beriTahu("dicek", id);
      setSesi((l) => l!.map((s) => (s.id === id ? { ...s, status } : s)));
    } catch (e) {
      alert(pesanError(e));
    }
  };

  if (!boleh || !sesi) return galat ? <Shell><p className="mt-20 text-bata">Data tidak bisa dimuat: {galat}</p></Shell> : <Memuat />;

  if (!akun.demo && !akun.rekan) {
    return (
      <Shell>
        <h1 className="angka mt-6 text-5xl font-extrabold">Not connected</h1>
        <p className="mt-3 text-tinta-2">Minta kode 6 huruf dari temanmu, lalu masukkan di Pengaturan.</p>
        <Link href="/atur" className="mt-6 block rounded-2xl bg-tinta px-5 py-4 text-center text-lg font-bold text-kertas">
          Masukkan kode
        </Link>
      </Shell>
    );
  }

  const jadwal = akun.demo ? HARI_JADWAL : akun.rekan!.jadwal_hari;
  const jamJadwal = akun.demo ? JAM_JADWAL : (akun.rekan?.jadwal_jam?.slice(0, 5).replace(":", ".") ?? "");
  const nama = akun.rekan?.nama ?? "Your partner";
  const perluCek = sesi.filter((s) => s.status === "menunggu");
  const riwayat = sesi.filter((s) => s.status !== "berjalan");
  const hariIni = new Date();
  const sesiHariIni = sesi.find((s) => sameDay(new Date(s.tanggal), hariIni));
  const sedangLatihan = sesiHariIni?.status === "berjalan" ? sesiHariIni : undefined;
  const { streak, kartuSisa } = hitungStreak(sesi, jadwal);
  const berat = beratMingguan(sesi).slice(-6);
  const terakhir = sesi.find((s) => s.status !== "berjalan");
  const menit = menitMingguan(sesi);
  const totalMenit = menit.reduce((t, m) => t + m.menit, 0);
  const beratBaru = sesi.find((s) => s.berat !== null)?.berat ?? null;
  const selisih = berat.length > 1 ? berat[berat.length - 1].rata - berat[0].rata : null;
  const berikut = jadwalBerikutnya(jadwal, !!sesiHariIni && sesiHariIni.status !== "diulang");
  const berfoto = sesi.filter((s) => s.foto.depan);
  const sejak = sesi.length ? sesi[sesi.length - 1].tanggal : null;
  const hariLalu = terakhir ? Math.round((hariIni.setHours(0, 0, 0, 0) - new Date(terakhir.tanggal).setHours(0, 0, 0, 0)) / 864e5) : null;

  return (
    <Shell>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-tinta-2">Monitor, {tgl(new Date().toISOString(), true)}</p>
          <h1 className="angka mt-1 text-5xl font-extrabold">{nama}&apos;s workout</h1>
        </div>
        <Link
          href="/riwayat"
          className="hidden rounded-full bg-tinta px-5 py-2.5 font-bold text-kertas transition-transform active:scale-95 sm:inline-block"
        >
          Full history
        </Link>
      </header>

      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        {beatLive && <PanelBeatLive nama={akun.demo ? "Teman demo" : nama} data={beatLive} />}

        {sedangLatihan ? (
          <PanelLive
            sesiId={sedangLatihan.id}
            demo={akun.demo}
            nama={nama}
            namaPemantau={akun.profil?.nama ?? "Pemantau"}
            program={sedangLatihan.program}
            mulai={sedangLatihan.tanggal}
            data={live[sedangLatihan.id] ?? null}
          />
        ) : (
          akun.demo &&
          demoLive && (
            <PanelLive
              sesiId={demoLive.sesiId}
              demo
              nama="Teman demo"
              namaPemantau="Pemantau demo"
              program={demoLive.live.program ?? "A"}
              mulai={new Date(demoLive.mulai).toISOString()}
              data={demoLive}
            />
          )
        )}

        {/* Profil teman */}
        <section aria-label={`Profil ${nama}`} className="relative overflow-hidden rounded-3xl bg-api-lembut p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Pil warna="tinta">{streak}-day streak</Pil>
            <Pil warna="abu">{kartuSisa} skip {kartuSisa === 1 ? "pass" : "passes"} left</Pil>
          </div>
          <div className="mt-6 flex items-center gap-4 sm:items-end sm:gap-5">
            <Inisial nama={nama} className="h-16 w-16 text-4xl sm:h-24 sm:w-24 sm:text-6xl" />
            <div className="min-w-0">
              <p className="angka text-5xl font-extrabold break-words text-tinta sm:text-6xl">{nama}</p>
              <p className="mt-2 text-tinta-2">
                Schedule: {jadwal.map((h) => NAMA_HARI[h]).join(", ")}
                {jamJadwal && `, at ${jamJadwal}`}
              </p>
              {sejak && <p className="text-sm text-tinta-2">First session {tgl(sejak, true)}</p>}
            </div>
          </div>
          <MingguIni sesi={sesi} jadwal={jadwal} />
          {sedangLatihan && (
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-kertas px-3 py-1.5 text-sm font-bold text-tinta" role="status">
              <span className="h-2 w-2 animate-pulse rounded-full bg-sah" aria-hidden="true" />
              Sedang latihan sejak {jam(sedangLatihan.tanggal)}
            </p>
          )}
        </section>

        {/* Ringkasan */}
        <dl className="grid grid-cols-2 gap-4 lg:col-span-6">
          <div className="rounded-3xl bg-kertas p-5">
            <dt className="text-sm text-tinta-2">Last session</dt>
            <dd className="angka mt-3 text-4xl font-extrabold">{terakhir ? tgl(terakhir.tanggal) : "–"}</dd>
            <dd className="mt-1 text-sm text-tinta-2">
              {terakhir
                ? `Program ${terakhir.program}, ${hariLalu === 0 ? "today" : hariLalu === 1 ? "yesterday" : `${hariLalu} days ago`}`
                : "No sessions yet"}
            </dd>
          </div>
          <div className="rounded-3xl bg-kertas p-5">
            <dt className="text-sm text-tinta-2">Minutes, 6 weeks</dt>
            <dd className="mt-3 flex items-end justify-between gap-2">
              <span className="angka text-4xl font-extrabold">{totalMenit}</span>
              <BatangKecil data={menit} />
            </dd>
            <dd className="mt-1 text-sm text-tinta-2">{menit[menit.length - 1].menit} min this week</dd>
          </div>
          <div className="rounded-3xl bg-sah-lembut p-5">
            <dt className="text-sm text-tinta-2">Latest weight</dt>
            <dd className="angka mt-3 text-4xl font-extrabold">
              {beratBaru !== null ? beratBaru.toFixed(1) : "–"}
              <span className="text-xl"> kg</span>
            </dd>
            <dd className="mt-1 text-sm text-tinta-2">
              {selisih !== null ? `${selisih <= 0 ? "Down" : "Up"} ${Math.abs(selisih).toFixed(1)} kg, ${berat.length} weeks` : "Not enough data yet"}
            </dd>
          </div>
          <div className="matras-garis rounded-3xl p-5 text-kertas">
            <dt className="text-sm text-kertas/70">Next session</dt>
            <dd className="angka mt-3 text-4xl font-extrabold">
              {berikut ? (sameDay(berikut, new Date()) ? "Today" : tgl(berikut.toISOString())) : "–"}
            </dd>
            <dd className="mt-1 text-sm text-kertas/70">
              {berikut ? berikut.toLocaleDateString("en-GB", { weekday: "long" }) : ""}
              {jamJadwal && `, ${jamJadwal}`}
            </dd>
          </div>
        </dl>

        {/* Alur sesi hari ini */}
        <Kartu
          judul="Today's session"
          id="judul-hari-ini"
          aksi={<Pil warna={sesiHariIni ? "api" : "abu"}>{sesiHariIni ? `Program ${sesiHariIni.program}` : "Not started"}</Pil>}
          className="lg:col-span-12"
        >
          <LangkahSesi sesi={sesiHariIni} terjadwal={jadwal.includes(new Date().getDay())} />
        </Kartu>

        {/* Perlu dicek */}
        <Kartu
          judul="To review"
          id="judul-cek"
          aksi={perluCek.length ? <Pil warna="api">{perluCek.length} {perluCek.length === 1 ? "session" : "sessions"}</Pil> : undefined}
          className="lg:col-span-8"
        >
          {perluCek.length === 0 ? (
            <p className="text-tinta-2">Semua sesi sudah dicek. Sesi baru muncul di sini setelah {nama} mengirimnya.</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {perluCek.map((s) => (
                <KartuCek key={s.id} s={s} onUbah={ubah} />
              ))}
            </ul>
          )}
        </Kartu>

        <AlasanBolos demo={akun.demo} temanId={akun.rekan?.id} nama={nama} />

        {/* Sebelum dan sesudah */}
        <Kartu judul="Before and after" id="judul-banding" className="lg:col-span-4 lg:row-span-2">
          <SebelumSesudah
            awal={berfoto.length > 1 ? { src: berfoto[berfoto.length - 1].foto.depan, tanggal: berfoto[berfoto.length - 1].tanggal } : undefined}
            akhir={berfoto.length > 1 ? { src: berfoto[0].foto.depan, tanggal: berfoto[0].tanggal } : undefined}
          />
          <div className="mt-5 border-t border-garis pt-4">
            <h3 className="mb-2 font-bold">Weekly average weight</h3>
            <GrafikBerat data={berat} />
          </div>
        </Kartu>

        {/* Riwayat */}
        <Kartu
          judul="Session history"
          id="judul-riwayat"
          aksi={
            <Link href="/riwayat" className="text-sm font-bold text-tinta-2 hover:text-tinta">
              Lihat semua
            </Link>
          }
          className="lg:col-span-8"
        >
          <TabelSesi list={riwayat.slice(0, 8)} />
        </Kartu>
      </div>
    </Shell>
  );
}

/** Tujuh hari minggu ini: oranye = sah, garis putus = rest day. */
function MingguIni({ sesi, jadwal }: { sesi: Sesi[]; jadwal: number[] }) {
  const hariIni = new Date();
  const senin = new Date(hariIni);
  senin.setHours(0, 0, 0, 0);
  senin.setDate(senin.getDate() - ((senin.getDay() + 6) % 7));
  return (
    <ol className="mt-6 grid grid-cols-7 gap-1.5" aria-label="Minggu ini">
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(senin);
        d.setDate(d.getDate() + i);
        const s = sesi.find((x) => sameDay(new Date(x.tanggal), d));
        const sah = s && (s.status === "disetujui" || s.status === "menunggu");
        const libur = !jadwal.includes(d.getDay());
        const ini = sameDay(d, hariIni);
        return (
          <li key={i} className="text-center">
            <span className={`text-xs ${ini ? "font-bold text-tinta" : "text-tinta-2"}`}>{NAMA_HARI[d.getDay()]}</span>
            <span
              className={`mt-1 grid h-9 place-items-center rounded-xl text-sm font-bold ${
                sah
                  ? "bg-api text-tinta"
                  : libur
                    ? "border-2 border-dashed border-tinta/15 text-tinta-2"
                    : ini
                      ? "bg-kertas text-tinta ring-2 ring-tinta"
                      : "bg-kertas/70 text-tinta-2"
              }`}
            >
              {d.getDate()}
            </span>
            <span className="sr-only">{sah ? "sah" : libur ? "rest day" : "belum"}</span>
          </li>
        );
      })}
    </ol>
  );
}

function KartuCek({ s, onUbah }: { s: Sesi; onUbah: (id: string, st: "disetujui" | "diulang") => void }) {
  const LABEL_FOTO = { awal: "Start", depan: "Front", kiri: "Left", kanan: "Right" } as const;
  const foto = (["awal", "depan", "kiri", "kanan"] as const).map((k) => ({ k, src: s.foto[k] }));
  return (
    <li className="rounded-2xl border border-garis p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold">{tgl(s.tanggal, true)}</p>
          <p className="text-tinta-2">
            Started {jam(s.tanggal)}, Program {s.program}
          </p>
        </div>
        <p className="flex shrink-0 items-center gap-1" aria-label={`Mood ${artiMood(s.moodAwal)} jadi ${artiMood(s.moodAkhir)}`}>
          <WajahMood mood={s.moodAwal} className="h-9 w-9" />
          <span className="text-sm text-tinta-2">to</span>
          <WajahMood mood={s.moodAkhir} className="h-9 w-9" />
        </p>
      </div>

      <dl className="mt-4 flex gap-6">
        <div>
          <dt className="text-sm text-tinta-2">Duration</dt>
          <dd className="angka text-4xl font-bold">{formatDurasi(s.durasi)}</dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-2">{s.beratKira ? "Weight (estimate)" : "Weight"}</dt>
          <dd className="angka text-4xl font-bold">{s.berat !== null ? `${s.beratKira ? "≈" : ""}${s.berat.toFixed(1)}` : "–"}</dd>
        </div>
      </dl>

      <ul className="mt-4 grid grid-cols-4 gap-2">
        {foto.map(({ k, src }) => (
          <li key={k} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-matras">
            {src ? (
              <img src={src} alt={`${LABEL_FOTO[k]} photo`} className="h-full w-full object-cover" />
            ) : (
              <Figur className="h-full w-full p-2" />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-tinta/70 py-0.5 text-center text-xs text-kertas">{LABEL_FOTO[k]}</span>
          </li>
        ))}
      </ul>

      {s.catatan && <p className="mt-3 rounded-xl bg-matras px-3 py-2">&ldquo;{s.catatan}&rdquo;</p>}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onUbah(s.id, "diulang")}
          className="rounded-2xl border-2 border-bata py-3 font-bold text-bata"
        >
          Minta ulang
        </button>
        <button type="button" onClick={() => onUbah(s.id, "disetujui")} className="rounded-2xl bg-sah py-3 font-bold text-kertas">
          Setujui
        </button>
      </div>
    </li>
  );
}

/** Alasan temanmu tidak latihan, dua minggu terakhir. Kosong: kartunya tidak muncul. */
function AlasanBolos({ demo, temanId, nama }: { demo: boolean; temanId?: string; nama: string }) {
  const [daftar, setDaftar] = useState<Bolos[]>([]);
  useEffect(() => {
    if (demo) setDaftar(bolosDemo());
    else if (temanId) repo.daftarBolos(temanId).then(setDaftar).catch(() => setDaftar([]));
  }, [demo, temanId]);
  if (daftar.length === 0) return null;
  return (
    <Kartu judul="Missed days" id="judul-bolos" aksi={<Pil warna="bata">{daftar.length} in 2 weeks</Pil>} className="lg:col-span-8">
      <div className="flex items-start gap-4">
        <Maskot ekspresi="sedih" className="h-16 w-auto shrink-0" />
        <ul className="min-w-0 flex-1 divide-y divide-garis">
          {daftar.map((b) => (
            <li key={b.tanggal} className="flex flex-wrap items-baseline gap-x-3 py-2.5 first:pt-0">
              <span className="w-28 shrink-0 text-sm text-tinta-2">
                {new Date(`${b.tanggal}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
              </span>
              <span className="font-bold">{labelAlasan(b.alasan)}</span>
              {b.catatan && <span className="text-tinta-2">&ldquo;{b.catatan}&rdquo;</span>}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-sm text-tinta-2">Diisi {nama} sendiri. Kirim semangat, jangan dimarahi.</p>
    </Kartu>
  );
}
