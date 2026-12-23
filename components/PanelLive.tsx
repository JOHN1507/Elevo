"use client";

import { useEffect, useState } from "react";
import { GIF } from "@/lib/gif";
import { BATAS_SEPI, sisaSekarang, type LiveDiterima } from "@/lib/live";
import { getProgram, type ProgramId } from "@/lib/program";
import { formatDurasi } from "@/lib/data";
import { Figur } from "./ui";

const TAHAP_LAIN: Record<string, { judul: string; isi: string }> = {
  "foto-bukti": { judul: "Latihan selesai", isi: "Sedang mengambil foto bukti depan, kiri, dan kanan." },
  "mood-akhir": { judul: "Hampir selesai", isi: "Sedang mengisi mood sesudah latihan." },
  kirim: { judul: "Siap dikirim", isi: "Sedang mengecek syarat sebelum mengirim sesi ke kamu." },
  keluar: { judul: "Keluar dari layar latihan", isi: "Sesi tersimpan dan bisa dilanjutkan sampai 23.59 hari ini." },
};

function lalu(ms: number) {
  const d = Math.max(0, Math.round(ms / 1000));
  if (d < 5) return "baru saja";
  if (d < 60) return `${d} detik lalu`;
  return `${Math.round(d / 60)} menit lalu`;
}

/** Posisi latihan teman secara live: gerakan, set, hitung mundur, istirahat, atau jeda. */
export function PanelLive({
  nama,
  program,
  mulai,
  data,
}: {
  nama: string;
  program: ProgramId;
  /** Jam mulai sesi (ISO). */
  mulai: string;
  data: LiveDiterima | null;
}) {
  const [kini, setKini] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setKini(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const p = getProgram(program);
  const l = data?.live;
  const sepi = data ? kini - data.at > BATAS_SEPI && l?.tahap !== "keluar" : false;
  const menitJalan = Math.max(0, Math.floor((kini - new Date(mulai).getTime()) / 60_000));
  const jamMulai = new Date(mulai).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

  const latihan = l?.tahap === "latihan" && l.idx !== undefined;
  const istirahat = latihan && l.fase === "istirahat";
  const dijeda = latihan && !l.jalan;
  const sisa = data && latihan ? Math.ceil(sepi ? (l.sisa ?? 0) : sisaSekarang(data, kini)) : 0;
  const gerak = latihan ? p.gerakan[l.idx!] : undefined;
  const gif = latihan ? (GIF[l.nama ?? ""] ?? (gerak ? GIF[gerak.nama] : undefined)) : undefined;
  const persenFase = latihan && l.total ? Math.min(100, (sisa / l.total) * 100) : 0;

  return (
    <section aria-labelledby="judul-live" className="matras-garis rounded-3xl p-5 text-kertas lg:col-span-12 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-bata px-3 py-1 text-sm font-bold text-kertas">
            <span className={`h-2 w-2 rounded-full bg-kertas ${sepi ? "" : "animate-pulse"}`} aria-hidden="true" />
            Live
          </span>
          <h2 id="judul-live" className="font-bold">
            {nama} sedang latihan, Program {program}: {p.judul}
          </h2>
        </div>
        <p className="text-sm text-kertas/70" role="status">
          Mulai {jamMulai}, sudah {menitJalan} menit
          {data && !sepi && <>. Diperbarui {lalu(kini - data.at)}</>}
        </p>
      </div>

      {sepi && (
        <p className="tetap-terang mt-4 rounded-2xl bg-api-lembut px-4 py-3 text-sm text-tinta" role="alert">
          <strong>Tidak ada kabar sejak {lalu(kini - data!.at)}.</strong> App {nama} mungkin tertutup, layarnya mati, atau
          sinyalnya hilang. Data di bawah adalah posisi terakhir.
        </p>
      )}

      {!l ? (
        <div className="mt-5">
          <p className="angka text-4xl font-extrabold">Bersiap</p>
          <p className="mt-1 text-kertas/70">Sesi sudah dimulai. Posisi latihan muncul di sini begitu gerakan pertama berjalan.</p>
        </div>
      ) : !latihan ? (
        <div className="mt-5">
          <p className="angka text-4xl font-extrabold">{TAHAP_LAIN[l.tahap]?.judul ?? "Sedang sesi"}</p>
          <p className="mt-1 text-kertas/70">{TAHAP_LAIN[l.tahap]?.isi}</p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-[6.5rem_1fr] items-start gap-4 sm:grid-cols-[11rem_1fr] sm:gap-5 lg:grid-cols-[13rem_1fr_auto] lg:items-center">
          <div className="tetap-terang relative grid aspect-square place-items-center overflow-hidden rounded-3xl bg-kertas">
            {gif ? (
              <img src={gif.url} alt={`Contoh gerakan ${l.nama}`} className="h-full w-auto object-contain mix-blend-multiply" />
            ) : (
              <Figur gerak={!dijeda} className="h-36 w-auto" />
            )}
            {istirahat && (
              <span className="absolute inset-x-0 bottom-0 bg-sah py-1.5 text-center text-sm font-bold text-kertas">Berikutnya</span>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm text-kertas/70">
              {l.set ? `Set ${l.set}, ` : ""}gerakan {Math.min((l.ke ?? 0) + 1, l.n ?? 0)} dari {l.n}
            </p>
            <p className="angka mt-1 text-3xl font-extrabold text-balance sm:text-4xl lg:text-5xl">
              {istirahat ? "Istirahat" : l.nama}
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  dijeda ? "bg-kertas/15 text-kertas" : istirahat ? "bg-sah text-kertas" : "bg-api text-tinta"
                }`}
              >
                {dijeda ? "Dijeda" : istirahat ? "Istirahat" : "Bergerak"}
              </span>
              {istirahat ? (
                <span className="text-kertas/80">Berikutnya: {l.nama}</span>
              ) : (
                l.berikut && <span className="text-kertas/70">Berikutnya: {l.berikut}</span>
              )}
            </p>
            {!!l.dilewati && (
              <p className="mt-2 text-sm text-kertas/70">{l.dilewati} gerakan di-skip, wajib diulang di akhir.</p>
            )}
            <ol className="mt-4 hidden gap-[3px] sm:flex" aria-label={`${l.ke} dari ${l.n} gerakan selesai`}>
              {Array.from({ length: l.n ?? 0 }, (_, i) => (
                <li
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${i < (l.ke ?? 0) ? "bg-api" : i === l.ke ? "bg-kertas" : "bg-kertas/15"}`}
                />
              ))}
            </ol>
          </div>

          <div className="col-span-2 lg:col-span-1 lg:w-56">
            <ol className="mb-3 flex gap-[3px] sm:hidden" aria-hidden="true">
              {Array.from({ length: l.n ?? 0 }, (_, i) => (
                <li
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${i < (l.ke ?? 0) ? "bg-api" : i === l.ke ? "bg-kertas" : "bg-kertas/15"}`}
                />
              ))}
            </ol>
            <p className={`angka text-7xl font-extrabold lg:text-8xl ${istirahat ? "text-sah-lembut" : "text-api"}`} aria-label={`${sisa} detik tersisa`}>
              {formatDurasi(sisa)}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-kertas/15">
              <div className={`h-full rounded-full ${istirahat ? "bg-sah" : "bg-api"}`} style={{ width: `${persenFase}%` }} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
