"use client";

import { useEffect, useState } from "react";
import { formatDurasi } from "@/lib/data";
import { BATAS_SEPI_BEAT, type LiveBeat } from "@/lib/liveBeat";

/** Kartu live saat teman sedang bermain (atau baru selesai) Nyala Beat. */
export function PanelBeatLive({ nama, data }: { nama: string; data: LiveBeat }) {
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setKini(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const selesai = data.fase === "selesai";
  const sepi = !selesai && kini - data.at > BATAS_SEPI_BEAT;
  const sisa =
    selesai || data.jeda || data.fase !== "main" || sepi
      ? Math.max(0, Math.ceil(data.sisa))
      : Math.max(0, Math.ceil(data.sisa - (kini - data.at) / 1000));

  return (
    <section
      aria-labelledby="judul-live-beat"
      className="matras-garis relative overflow-hidden rounded-3xl p-5 text-kertas lg:col-span-12 lg:p-6"
      style={{
        backgroundImage: `radial-gradient(85% 120% at 0% 0%, ${data.warna}33, transparent 62%), repeating-linear-gradient(0deg, rgb(255 255 255 / 0.028) 0 1px, transparent 1px 7px)`,
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold text-tinta"
            style={{ backgroundColor: selesai ? data.warnaMuda : data.warna }}
          >
            {!selesai && <span className={`h-2 w-2 rounded-full bg-tinta ${sepi || data.jeda ? "" : "animate-pulse"}`} aria-hidden="true" />}
            {selesai ? "Nyala Beat selesai" : "Live · Nyala Beat"}
          </span>
          <h2 id="judul-live-beat" className="font-bold">
            {selesai ? `${nama} baru selesai main Nyala Beat` : `${nama} sedang main Nyala Beat`}
          </h2>
        </div>
        <span className="rounded-full bg-kertas/12 px-3 py-1 text-xs font-bold text-kertas/80">
          {data.mode === "kamera" ? "Mode kamera" : "Sentuh layar"}
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-kertas/15 px-2.5 py-0.5 text-kertas">{data.genre}</span>
            <span style={{ color: data.warnaMuda }}>{data.bpm} BPM</span>
            <span className="text-kertas/65">
              {selesai
                ? "Lagu selesai"
                : data.jeda
                  ? "Dijeda"
                  : data.fase === "kalibrasi"
                    ? "Menyiapkan posisi badan…"
                    : `Bagian: ${data.bagian}`}
            </span>
          </div>
          <p className="angka mt-1.5 text-4xl leading-none font-extrabold sm:text-5xl">{data.lagu}</p>
          {selesai && data.hasil ? (
            <p className="mt-2 text-sm text-kertas/80">
              Akurasi <strong>{data.hasil.akurasi}%</strong> · Combo terbaik <strong>{data.hasil.comboMaks}</strong>
            </p>
          ) : (
            <p className="mt-2 text-sm text-kertas/80">
              {data.combo > 1 ? (
                <>
                  Combo <strong style={{ color: data.warnaMuda }}>{data.combo}×</strong>
                </>
              ) : (
                "Sedang mengikuti ketukan musik"
              )}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs font-bold text-kertas/65">Skor</p>
            <p className="angka text-5xl leading-none font-extrabold tabular-nums sm:text-6xl" style={{ color: data.warnaMuda }}>
              {data.skor.toLocaleString("id-ID")}
            </p>
          </div>
          {selesai && data.hasil ? (
            <div
              className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-tinta"
              style={{ backgroundColor: data.warna }}
              aria-label={`Peringkat ${data.hasil.peringkat}`}
            >
              <span className="angka text-4xl font-extrabold">{data.hasil.peringkat}</span>
            </div>
          ) : (
            <div className="rounded-2xl bg-kertas/12 px-3.5 py-2 text-center">
              <p className="text-[11px] font-bold text-kertas/65">Sisa</p>
              <p className="angka text-2xl leading-none font-extrabold tabular-nums">{formatDurasi(sisa)}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-kertas/15">
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${Math.min(100, Math.max(0, data.progres * 100))}%`, backgroundColor: data.warna }}
        />
      </div>
    </section>
  );
}
