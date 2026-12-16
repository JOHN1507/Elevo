"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAkun, useWajibMasuk } from "@/components/Akun";
import { Api, Figur, Memuat, Shell } from "@/components/ui";
import {
  HARI_JADWAL,
  beratMingguan,
  formatDurasi,
  hitungStreak,
  riwayatDemo,
  sameDay,
  semuaSesi,
  ubahStatus,
  type Sesi,
} from "@/lib/data";
import * as repo from "@/lib/repo";
import { pesanError } from "@/lib/supabase";

const STATUS: Record<Sesi["status"], { teks: string; gaya: string }> = {
  menunggu: { teks: "Perlu dicek", gaya: "bg-api text-tinta" },
  disetujui: { teks: "Disetujui", gaya: "bg-sah/15 text-sah" },
  diulang: { teks: "Diminta ulang", gaya: "bg-bata/15 text-bata" },
  berjalan: { teks: "Belum selesai", gaya: "bg-kertas text-tinta-2" },
  tidak_sah: { teks: "Tidak sah", gaya: "bg-bata/15 text-bata" },
};

function jam(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}
function tgl(iso: string, panjang = false) {
  return new Date(iso).toLocaleDateString("id-ID", panjang ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });
}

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
      const urls = await repo.urlFoto(perlu.flatMap((s) => Object.values(s.fotoPath ?? {}) as string[]));
      for (const s of perlu) {
        for (const [k, v] of Object.entries(s.fotoPath ?? {})) s.foto[k as keyof Sesi["foto"]] = urls[v!];
      }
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
        <h1 className="angka mt-6 text-5xl font-extrabold">Belum tersambung</h1>
        <p className="mt-3 text-tinta-2">Minta kode 6 huruf dari temanmu, lalu masukkan di Pengaturan.</p>
        <Link href="/atur" className="mt-6 block rounded-2xl bg-tinta px-5 py-4 text-center text-lg font-bold text-kertas">
          Masukkan kode
        </Link>
      </Shell>
    );
  }

  const jadwal = akun.demo ? HARI_JADWAL : akun.rekan!.jadwal_hari;
  const perluCek = sesi.filter((s) => s.status === "menunggu");
  const riwayat = sesi.filter((s) => s.status !== "menunggu" && s.status !== "berjalan");
  const sedangLatihan = sesi.find((s) => s.status === "berjalan" && sameDay(new Date(s.tanggal), new Date()));
  const { streak } = hitungStreak(sesi, jadwal);
  const berat = beratMingguan(sesi).slice(-6);

  return (
    <Shell>
      <header>
        <p className="text-tinta-2">Dashboard pemantau</p>
        <h1 className="angka mt-1 text-5xl font-extrabold">{akun.rekan ? `Latihan ${akun.rekan.nama}` : "Latihan temanmu"}</h1>
      </header>
      {sedangLatihan && (
        <p className="mt-4 rounded-2xl bg-api px-4 py-3 font-bold" role="status">
          Sedang latihan, mulai jam {jam(sedangLatihan.tanggal)}. Mood awal {sedangLatihan.moodAwal}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-3">
        <div className="flex items-center gap-3 matras-garis rounded-3xl p-4 text-kertas">
          <Api className="h-12 w-auto" />
          <div>
            <dd className="angka text-5xl font-extrabold">{streak}</dd>
            <dt className="text-sm text-kertas/70">hari beruntun</dt>
          </div>
        </div>
        <div className="rounded-3xl bg-kertas p-4">
          <dd className="angka text-5xl font-extrabold">{perluCek.length}</dd>
          <dt className="text-sm text-tinta-2">sesi perlu dicek</dt>
        </div>
      </dl>

      <section aria-labelledby="judul-cek" className="mt-10">
        <h2 id="judul-cek" className="angka text-3xl font-extrabold">
          Perlu dicek
        </h2>
        {perluCek.length === 0 ? (
          <p className="mt-3 rounded-3xl bg-kertas p-5 text-tinta-2">
            Semua sesi sudah dicek. Sesi baru muncul di sini setelah temanmu mengirimnya.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {perluCek.map((s) => (
              <KartuCek key={s.id} s={s} onUbah={ubah} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="judul-berat" className="mt-10">
        <h2 id="judul-berat" className="angka text-3xl font-extrabold">
          Berat, rata-rata per minggu
        </h2>
        <GrafikBerat data={berat} />
      </section>

      <section aria-labelledby="judul-riwayat" className="mt-10">
        <h2 id="judul-riwayat" className="angka text-3xl font-extrabold">
          Riwayat
        </h2>
        <ul className="mt-3 divide-y divide-tinta/10">
          {riwayat.slice(0, 12).map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <div className="w-14 shrink-0">
                <p className="font-bold">{tgl(s.tanggal)}</p>
                <p className="text-sm text-tinta-2">{jam(s.tanggal)}</p>
              </div>
              <p className="flex-1 text-sm text-tinta-2">
                Program {s.program}, {Math.round(s.durasi / 60)} menit
                {s.berat !== null && `, ${s.berat.toFixed(1)} kg`}
              </p>
              <p className="text-lg" aria-label={`Mood ${s.moodAwal} jadi ${s.moodAkhir}`}>
                {s.moodAwal}
                {s.status === "tidak_sah" ? "" : s.moodAkhir}
              </p>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[s.status].gaya}`}>
                {STATUS[s.status].teks}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}

function KartuCek({ s, onUbah }: { s: Sesi; onUbah: (id: string, st: "disetujui" | "diulang") => void }) {
  const foto = (["awal", "depan", "kiri", "kanan"] as const).map((k) => ({ k, src: s.foto[k] }));
  return (
    <li className="rounded-3xl bg-kertas p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold">{tgl(s.tanggal, true)}</p>
          <p className="text-tinta-2">
            Mulai {jam(s.tanggal)}, Program {s.program}
          </p>
        </div>
        <p className="text-3xl" aria-label={`Mood ${s.moodAwal} jadi ${s.moodAkhir}`}>
          {s.moodAwal}
          <span className="mx-1 text-base text-tinta-2">ke</span>
          {s.moodAkhir}
        </p>
      </div>

      <dl className="mt-4 flex gap-6">
        <div>
          <dt className="text-sm text-tinta-2">Durasi</dt>
          <dd className="angka text-4xl font-bold">{formatDurasi(s.durasi)}</dd>
        </div>
        <div>
          <dt className="text-sm text-tinta-2">Berat</dt>
          <dd className="angka text-4xl font-bold">{s.berat !== null ? s.berat.toFixed(1) : "–"}</dd>
        </div>
      </dl>

      <ul className="mt-4 grid grid-cols-4 gap-2">
        {foto.map(({ k, src }) => (
          <li key={k} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-matras">
            {src ? (
              <img src={src} alt={`Foto ${k}`} className="h-full w-full object-cover" />
            ) : (
              <Figur className="h-full w-full p-2" />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-tinta/70 py-0.5 text-center text-xs text-kertas capitalize">{k}</span>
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

function GrafikBerat({ data }: { data: { minggu: Date; rata: number }[] }) {
  if (data.length < 2) return <p className="mt-3 text-tinta-2">Grafik muncul setelah dua minggu data.</p>;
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
    <figure className="mt-3 rounded-3xl bg-kertas p-4">
      <figcaption className="text-tinta-2">
        {turun <= 0 ? "Turun" : "Naik"} <strong className="text-tinta">{Math.abs(turun).toFixed(1)} kg</strong> dalam{" "}
        {data.length} minggu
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
              {d.minggu.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
