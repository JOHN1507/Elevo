"use client";

import { useEffect, useRef, useState } from "react";
import { GIF } from "@/lib/gif";
import { BATAS_SEPI, sisaSekarang, type LiveDiterima } from "@/lib/live";
import { PenontonKamera, type StatusPenonton } from "@/lib/kameraLive";
import { getProgram, type ProgramId } from "@/lib/program";
import { formatDurasi } from "@/lib/data";
import { buka } from "@/lib/suara";
import { Figur } from "./ui";
import { Lintasan } from "./Lintasan";
import { LatihanBareng } from "./LatihanBareng";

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
  sesiId,
  demo = false,
  nama,
  namaPemantau = "Pemantau",
  program,
  mulai,
  data,
}: {
  sesiId: string;
  demo?: boolean;
  nama: string;
  namaPemantau?: string;
  program: ProgramId;
  /** Jam mulai sesi (ISO). */
  mulai: string;
  data: LiveDiterima | null;
}) {
  const [kini, setKini] = useState(() => Date.now());
  const [ikutBareng, setIkutBareng] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setKini(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  // Kamera live via WebRTC: hanya tersedia kalau yang latihan menyalakannya di layar latihan.
  const [kameraSiap, setKameraSiap] = useState(false);
  const [statusCam, setStatusCam] = useState<StatusPenonton>("mati");
  const [pesanCam, setPesanCam] = useState("");
  const [streamCam, setStreamCam] = useState<MediaStream | null>(null);
  const penontonRef = useRef<PenontonKamera | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setKameraSiap(false);
    setStatusCam("mati");
    setPesanCam("");
    setStreamCam(null);
    const penonton = new PenontonKamera(sesiId, demo, {
      onTersedia: (ada) => setKameraSiap(ada),
      onStatus: (st, msg) => {
        setStatusCam(st);
        setPesanCam(msg ?? "");
      },
      onStream: (s) => setStreamCam(s),
    });
    penontonRef.current = penonton;
    return () => {
      penonton.tutup();
      if (penontonRef.current === penonton) penontonRef.current = null;
    };
  }, [sesiId, demo]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = streamCam;
      if (streamCam) void videoRef.current.play().catch(() => {});
    }
  }, [streamCam]);

  const p = getProgram(program);
  const l = data?.live;
  const sepi = data ? kini - data.at > BATAS_SEPI && l?.tahap !== "keluar" : false;
  const menitJalan = Math.max(0, Math.floor((kini - new Date(mulai).getTime()) / 60_000));
  const jamMulai = new Date(mulai).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

  const latihan = l?.tahap === "latihan" && l.idx !== undefined;
  const istirahat = latihan && l.fase === "istirahat";
  const dijeda = latihan && !l.jalan;
  const sisa = data && latihan ? Math.ceil(sepi ? (l.sisa ?? 0) : sisaSekarang(data, kini)) : 0;
  const gerak = latihan ? p.gerakan[l.idx!] : undefined;
  const gif = latihan ? (GIF[l.nama ?? ""] ?? (gerak ? GIF[gerak.nama] : undefined)) : undefined;
  const persenFase = latihan && l.total ? Math.min(100, (sisa / l.total) * 100) : 0;
  const bolehTonton = latihan && !sepi && (kameraSiap || !!l?.kamera);

  // Tutup video otomatis saat sesi keluar dari tahap gerakan.
  useEffect(() => {
    if (!latihan && statusCam !== "mati") {
      penontonRef.current?.berhentiTonton(true);
    }
  }, [latihan, statusCam]);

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
          </div>

          <div className="col-span-2 lg:col-span-1 lg:w-56">
            <p className={`angka text-7xl font-extrabold lg:text-8xl ${istirahat ? "text-sah-lembut" : "text-api"}`} aria-label={`${sisa} detik tersisa`}>
              {formatDurasi(sisa)}
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-kertas/15">
              <div className={`h-full rounded-full ${istirahat ? "bg-sah" : "bg-api"}`} style={{ width: `${persenFase}%` }} />
            </div>
          </div>
        </div>
      )}

      {l && l.tahap !== "keluar" && (
        <Lintasan
          className="mt-2"
          program={p}
          progres={
            latihan
              ? ((l.ke ?? 0) + (istirahat || !l.total ? 0 : 1 - sisa / l.total)) / (l.n || p.gerakan.length)
              : 1
          }
          gaya={!latihan || sepi || dijeda ? "diam" : istirahat ? "jalan" : "lari"}
        />
      )}

      {latihan && !sepi && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/8 px-4 py-3 ring-1 ring-white/12">
          <div className="min-w-0">
            <p className="text-sm font-bold text-kertas">Mau ikut gerak bareng {nama}?</p>
            <p className="text-xs text-kertas/70">Timer, GIF, dan istirahat otomatis sinkron — tanpa foto bukti.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              buka();
              setIkutBareng(true);
            }}
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-api px-4 py-2 text-sm font-extrabold text-[#172a3a] transition active:scale-95"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
            Ikut latihan bareng
          </button>
        </div>
      )}

      {latihan && !sepi && (
        <div className="mt-4 border-t border-kertas/15 pt-4">
          {statusCam === "mati" ? (
            bolehTonton ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm text-kertas/85">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-sah" aria-hidden="true" />
                  <span>{nama} menyalakan kamera live.</span>
                </p>
                <button
                  type="button"
                  onClick={() => penontonRef.current?.tonton()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-api px-4 py-2 text-sm font-extrabold text-tinta transition active:scale-95"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="6.5" width="13" height="11" rx="2.2" />
                    <path d="m16 10.2 5-2.7v9l-5-2.7z" />
                  </svg>
                  Tonton kamera live
                </button>
              </div>
            ) : (
              <p className="text-xs text-kertas/60">
                Kamera live belum dinyalakan. {nama} bisa ketuk ikon kamera di layar latihan kalau mau berbagi kamera secara langsung.
              </p>
            )
          ) : (
            <div className="overflow-hidden rounded-2xl bg-black/70 ring-1 ring-kertas/15">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-bold">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      statusCam === "tersambung" ? "animate-pulse bg-bata" : statusCam === "gagal" ? "bg-kertas/40" : "animate-pulse bg-api"
                    }`}
                    aria-hidden="true"
                  />
                  {statusCam === "tersambung"
                    ? `Kamera live ${nama} (video saja, tidak direkam)`
                    : statusCam === "gagal"
                      ? "Kamera live terputus"
                      : pesanCam || "Menghubungkan ke kamera…"}
                </span>
                <div className="flex items-center gap-2">
                  {statusCam === "gagal" && bolehTonton && (
                    <button
                      type="button"
                      onClick={() => penontonRef.current?.tonton()}
                      className="cursor-pointer rounded-full bg-api px-3 py-1 font-bold text-tinta"
                    >
                      Coba lagi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => penontonRef.current?.berhentiTonton(true)}
                    className="cursor-pointer rounded-full bg-kertas/15 px-3 py-1 font-bold text-kertas hover:bg-kertas/25"
                  >
                    Tutup
                  </button>
                </div>
              </div>
              {statusCam === "gagal" ? (
                <p className="px-3.5 pb-3.5 text-sm text-kertas/80" role="alert">
                  {pesanCam}
                </p>
              ) : (
                <div className="relative flex max-h-[26rem] min-h-52 items-center justify-center bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="max-h-[26rem] w-full object-contain"
                    aria-label={`Kamera live ${nama}`}
                  />
                  {!streamCam && (
                    <p className="absolute text-sm text-kertas/70" role="status">
                      {pesanCam || "Menunggu video dari kamera…"}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {ikutBareng && (
        <LatihanBareng
          sesiId={sesiId}
          demo={demo}
          namaTeman={nama}
          namaPemantau={namaPemantau}
          programId={program}
          data={data}
          onKeluar={() => setIkutBareng(false)}
        />
      )}
    </section>
  );
}
