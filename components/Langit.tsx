"use client";

import { useEffect, useId, useState } from "react";

export type Waktu = "pagi" | "siang" | "sore" | "malam";

export function waktuDari(jam: number, menit = 0): Waktu {
  const t = jam + menit / 60;
  if (t >= 5 && t < 10) return "pagi";
  if (t >= 10 && t < 15) return "siang";
  if (t >= 15 && t < 18.5) return "sore";
  return "malam";
}

/** Waktu sekarang, diperbarui tiap menit. Null sampai halaman tampil di browser (hindari beda server dan HP). */
export function useWaktu(): Waktu | null {
  const [w, setW] = useState<Waktu | null>(null);
  useEffect(() => {
    const cek = () => {
      const d = new Date();
      setW(waktuDari(d.getHours(), d.getMinutes()));
    };
    cek();
    const t = setInterval(cek, 60_000);
    return () => clearInterval(t);
  }, []);
  return w;
}

type Palet = {
  langit: [string, string];
  jauh: string;
  tengah: string;
  dekat: string;
  tanah: string;
  awan: number;
};

const PALET: Record<Waktu, Palet> = {
  pagi: { langit: ["#4f78c2", "#f2ae86"], jauh: "#a7b8b9", tengah: "#6f9c7a", dekat: "#477c59", tanah: "#2c353e", awan: 0.55 },
  siang: { langit: ["#2a74c6", "#7fc0ea"], jauh: "#93bfa8", tengah: "#559d66", dekat: "#377c48", tanah: "#2a3640", awan: 0.7 },
  sore: { langit: ["#3a4790", "#e5835e"], jauh: "#8e7d9c", tengah: "#5d5e7f", dekat: "#3d4463", tanah: "#262a38", awan: 0.4 },
  malam: { langit: ["#0a1530", "#233761"], jauh: "#25365a", tengah: "#1b2a46", dekat: "#142137", tanah: "#121a26", awan: 0.18 },
};

// Bintang: posisi tetap (persen), supaya tidak berubah tiap render.
const BINTANG = [
  [6, 12, 1.2], [14, 34, 0.8], [22, 8, 1], [29, 52, 0.7], [37, 22, 1.3], [44, 6, 0.8], [47, 40, 0.9], [55, 16, 0.7],
  [61, 48, 1.1], [66, 28, 0.8], [72, 10, 1], [78, 42, 0.7], [84, 20, 1.2], [90, 56, 0.8], [95, 32, 1], [10, 62, 0.7],
  [33, 70, 0.8], [52, 64, 0.7], [70, 72, 0.9], [88, 76, 0.7],
] as const;

/**
 * Latar pemandangan untuk kartu streak, berganti mengikuti jam seperti aplikasi cuaca:
 * pagi matahari terbit, siang terang, sore jingga, malam bulan, bintang, dan jendela rumah menyala.
 * cakrawala: jarak puncak bukit dari atas kartu (rem). bukit: tinggi pita bukit (rem).
 * Pasang di dalam kartu yang memakai `isolate`; lapisan ini duduk di belakang isinya.
 */
export function Langit({
  cakrawala,
  bukit,
  hp,
  kecil = false,
}: {
  cakrawala: number;
  bukit: number;
  /** Ukuran di HP (lebar di bawah 640 px), karena angka streak di sana lebih kecil. */
  hp?: { cakrawala: number; bukit: number };
  kecil?: boolean;
}) {
  const waktu = useWaktu() ?? "malam";
  const p = PALET[waktu];
  const id = useId().replace(/:/g, "");
  const malam = waktu === "malam";
  const lampu = malam || waktu === "sore";
  // Posisi bukit memakai variabel CSS supaya bisa beda di HP dan layar lebar (lihat .langit di globals.css).
  const CAK = "var(--cak)";
  const BUKIT = "var(--bukit)";
  const BAWAH = "calc(var(--cak) + var(--bukit))";
  const vars = {
    "--cak-lg": `${cakrawala}rem`,
    "--bukit-lg": `${bukit}rem`,
    "--cak-hp": `${hp?.cakrawala ?? cakrawala}rem`,
    "--bukit-hp": `${hp?.bukit ?? bukit}rem`,
  } as React.CSSProperties;

  // Posisi matahari atau bulan: [kiri %, atas rem, ukuran rem]
  const posisi: Record<Waktu, [number, string, number]> = {
    pagi: [40, `calc(${CAK} - ${kecil ? 2.2 : 3.2}rem)`, kecil ? 4.5 : 6.5],
    siang: [50, `${kecil ? 0.6 : 1}rem`, kecil ? 4.5 : 6.5],
    sore: [60, `calc(${CAK} - ${kecil ? 2.4 : 3.6}rem)`, kecil ? 4.5 : 6.5],
    malam: [50, `${kecil ? 0.8 : 1.4}rem`, kecil ? 3.4 : 4.6],
  };
  const [kiri, atas, ukuran] = posisi[waktu];

  return (
    <div className="langit pointer-events-none absolute inset-0 -z-10 overflow-hidden" data-waktu={waktu} style={vars} aria-hidden="true">
      {/* Langit */}
      <div
        className="absolute inset-0 transition-[background] duration-1000"
        style={{ background: `linear-gradient(to bottom, ${p.langit[0]} 0, ${p.langit[1]} calc(${BAWAH} - 1rem), ${p.tanah} calc(${BAWAH} - 0.6rem))` }}
      />

      {/* Bintang */}
      {malam && (
        <svg className="absolute inset-x-0 top-0 w-full" style={{ height: `calc(${CAK} + 1rem)` }}>
          {BINTANG.map(([x, y, r], i) => (
            <circle
              key={i}
              cx={`${x}%`}
              cy={`${y}%`}
              r={r * (kecil ? 0.9 : 1.2)}
              fill="#fff"
              className="langit-kelip"
              style={{ animationDelay: `${(i * 0.37) % 3}s` }}
            />
          ))}
        </svg>
      )}

      {/* Matahari atau bulan, sedikit transparan */}
      <div
        className="absolute -translate-x-1/2 transition-all duration-1000"
        style={{ left: `${kiri}%`, top: atas, width: `${ukuran}rem`, height: `${ukuran}rem` }}
      >
        {malam ? (
          <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
            <defs>
              <radialGradient id={`cahaya-${id}`}>
                <stop offset="0.35" stopColor="#f6f0d8" stopOpacity="0.35" />
                <stop offset="1" stopColor="#f6f0d8" stopOpacity="0" />
              </radialGradient>
              <mask id={`sabit-${id}`}>
                <rect width="100" height="100" fill="#fff" />
                <circle cx="64" cy="40" r="30" fill="#000" />
              </mask>
            </defs>
            <circle cx="50" cy="50" r="70" fill={`url(#cahaya-${id})`} />
            <circle cx="50" cy="50" r="32" fill="#f6f0d8" opacity="0.92" mask={`url(#sabit-${id})`} />
          </svg>
        ) : (
          <svg viewBox="0 0 100 100" className="langit-matahari h-full w-full overflow-visible">
            <defs>
              <radialGradient id={`sinar-${id}`}>
                <stop offset="0.3" stopColor={waktu === "siang" ? "#fff6cf" : "#ffd59a"} stopOpacity="0.6" />
                <stop offset="1" stopColor={waktu === "siang" ? "#fff6cf" : "#ffb070"} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="50" r="78" fill={`url(#sinar-${id})`} />
            <circle cx="50" cy="50" r="30" fill={waktu === "siang" ? "#fff8dc" : "#ffe1a8"} opacity="0.72" />
          </svg>
        )}
      </div>

      {/* Awan */}
      <svg viewBox="0 0 120 40" className="langit-awan absolute w-[38%]" style={{ left: "-6%", top: `${kecil ? 0.8 : 2.2}rem`, opacity: p.awan }}>
        <path d="M14 34h88a14 14 0 0 0-6-26 20 20 0 0 0-36-4 16 16 0 0 0-28 12 11 11 0 0 0-18 18z" fill="#fff" />
      </svg>
      <svg
        viewBox="0 0 120 40"
        className="langit-awan langit-awan-2 absolute w-[26%]"
        style={{ left: "64%", top: `${kecil ? 2.6 : 5}rem`, opacity: p.awan * 0.8 }}
      >
        <path d="M14 34h88a14 14 0 0 0-6-26 20 20 0 0 0-36-4 16 16 0 0 0-28 12 11 11 0 0 0-18 18z" fill="#fff" />
      </svg>

      {/* Bukit, rumah, dan pohon */}
      <div className="absolute inset-x-0" style={{ top: CAK, height: BUKIT }}>
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path d="M0 38C60 14 120 20 180 34S300 8 400 26V100H0z" fill={p.jauh} opacity="0.85" />
          <path d="M0 64C70 40 150 46 220 58S330 44 400 52V100H0z" fill={p.tengah} />
          <path d="M0 84C90 68 200 74 300 80S370 78 400 76V100H0z" fill={p.dekat} />
          <rect y="99" width="400" height="2" fill={p.tanah} />
        </svg>
        {/* Gradasi halus dari bukit ke tanah, supaya tidak ada garis tegas */}
        <div className="absolute inset-x-0 -bottom-px h-1/2" style={{ background: `linear-gradient(to bottom, transparent, ${p.tanah})` }} />

        <svg
          viewBox="0 0 120 70"
          className="absolute"
          style={{ left: "57%", bottom: `calc(${BUKIT} * 0.34)`, width: `${kecil ? 3.6 : 5.6}rem` }}
        >
          {/* Pohon */}
          <rect x="8" y="46" width="4" height="18" fill={malam ? "#2a2a33" : "#5a4636"} />
          <circle cx="10" cy="40" r="12" fill={malam ? "#16263a" : waktu === "sore" ? "#40496a" : "#2f6b45"} />
          <rect x="102" y="50" width="3.5" height="14" fill={malam ? "#2a2a33" : "#5a4636"} />
          <circle cx="104" cy="45" r="9" fill={malam ? "#16263a" : waktu === "sore" ? "#40496a" : "#2f6b45"} />
          {/* Rumah */}
          <rect x="62" y="14" width="8" height="16" fill={malam ? "#3a3340" : "#8a5a44"} />
          <path d="M30 36 56 14 82 36z" fill={malam ? "#3b2f3a" : waktu === "sore" ? "#7d4a4a" : "#c0583f"} />
          <rect x="34" y="34" width="44" height="30" fill={malam ? "#2b3550" : waktu === "sore" ? "#c9b9b0" : "#f4eadc"} />
          <rect x="51" y="46" width="10" height="18" fill={malam ? "#1c2234" : "#6b4a3a"} />
          {lampu && <circle cx="43" cy="47" r="12" fill="#ffd36b" opacity="0.28" />}
          <rect x="38" y="41" width="9" height="9" rx="1" fill={lampu ? "#ffd36b" : "#9cc9e6"} />
          <rect x="66" y="41" width="9" height="9" rx="1" fill={lampu ? "#ffcf5c" : "#9cc9e6"} />
          {lampu && <circle cx="70.5" cy="45.5" r="11" fill="#ffd36b" opacity="0.22" />}
          {/* Asap cerobong di pagi dan malam */}
          {(malam || waktu === "pagi") && (
            <g fill="#fff" className="langit-asap">
              <circle cx="66" cy="9" r="3" opacity="0.35" />
              <circle cx="70" cy="3" r="4" opacity="0.22" />
            </g>
          )}
        </svg>
      </div>

      {/* Bayangan lembut di bagian bawah agar teks tetap terbaca */}
      <div
        className="absolute inset-x-0 bottom-0"
        style={{ top: BAWAH, background: "linear-gradient(to bottom, rgb(0 0 0 / 0), rgb(0 0 0 / 0.22))" }}
      />
    </div>
  );
}
