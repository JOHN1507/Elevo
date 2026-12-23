"use client";

import { useId, useState } from "react";
import { ARTI_MOOD, MOODS, type Mood } from "@/lib/data";

/**
 * Nyala, maskot Elevo: api kecil berbandana olahraga.
 * Warnanya tetap (tidak ikut mode gelap) supaya karakternya selalu sama.
 */
export type Ekspresi = "senang" | "semangat" | "bangga" | "tidur" | "sedih" | "kaget";

const TINTA = "#172a3a";
const API = "#f2a20c";
const API_TUA = "#c47a00";
const PERUT = "#ffd67a";
const BANDANA = "#0f9b88";
const PIPI = "#f28b6d";

const TUBUH = "M64 4c8 26 40 42 40 82a40 40 0 0 1-80 0c0-22 12-32 18-46 4 16 10 22 16 22-6-22 0-40 6-58z";

function Mata({ ekspresi }: { ekspresi: Ekspresi }) {
  if (ekspresi === "bangga" || ekspresi === "tidur") {
    // Mata tertutup: lengkung ^^ untuk bangga, garis turun untuk tidur.
    const d = ekspresi === "bangga" ? "M44 90q6-7 12 0M72 90q6-7 12 0" : "M44 88q6 5 12 0M72 88q6 5 12 0";
    return <path d={d} fill="none" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />;
  }
  const r = ekspresi === "kaget" ? 6.5 : 5.5;
  return (
    <g className="maskot-kedip">
      <circle cx="50" cy="88" r={r} fill={TINTA} />
      <circle cx="78" cy="88" r={r} fill={TINTA} />
      <circle cx="52" cy="86" r="1.8" fill="#fff" />
      <circle cx="80" cy="86" r="1.8" fill="#fff" />
      {ekspresi === "sedih" && <path d="M42 82l11-5M86 82l-11-5" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />}
    </g>
  );
}

function Mulut({ ekspresi }: { ekspresi: Ekspresi }) {
  switch (ekspresi) {
    case "semangat":
      return (
        <g>
          <path d="M54 99h20q0 13-10 13t-10-13z" fill={TINTA} />
          <path d="M58 108q6-5 12 0q-2 4-6 4t-6-4z" fill={PIPI} />
        </g>
      );
    case "kaget":
      return <ellipse cx="64" cy="105" rx="5" ry="6" fill={TINTA} />;
    case "tidur":
      return <ellipse cx="64" cy="104" rx="3.5" ry="3" fill={TINTA} />;
    case "sedih":
      return <path d="M56 107q8-7 16 0" fill="none" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />;
    default:
      return <path d="M55 100q9 10 18 0" fill="none" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />;
  }
}

function Tangan({ ekspresi }: { ekspresi: Ekspresi }) {
  const garis = { fill: "none", stroke: API_TUA, strokeWidth: 7, strokeLinecap: "round" as const };
  switch (ekspresi) {
    case "semangat":
      // Dua lengan diangkat seperti pamer otot.
      return (
        <g>
          <path d="M27 96q-14-2-14-18" {...garis} />
          <path d="M101 96q14-2 14-18" {...garis} />
          <circle cx="13" cy="74" r="6" fill={API_TUA} />
          <circle cx="115" cy="74" r="6" fill={API_TUA} />
        </g>
      );
    case "bangga":
      return (
        <g>
          <path d="M27 100q-10 6-6 16" {...garis} />
          <path d="M101 100q10 6 6 16" {...garis} />
        </g>
      );
    case "tidur":
    case "sedih":
      return (
        <g>
          <path d="M27 104q-8 6-8 14" {...garis} />
          <path d="M101 104q8 6 8 14" {...garis} />
        </g>
      );
    default:
      // Satu tangan melambai.
      return (
        <g>
          <path d="M27 102q-8 6-8 14" {...garis} />
          <g className="maskot-lambai">
            <path d="M101 98q14-6 16-22" {...garis} />
            <circle cx="117" cy="72" r="6" fill={API_TUA} />
          </g>
        </g>
      );
  }
}

export function Maskot({
  ekspresi = "senang",
  className = "h-24 w-auto",
  diam = false,
}: {
  ekspresi?: Ekspresi;
  className?: string;
  diam?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 128 140" className={className} aria-hidden="true" overflow="visible">
      <g className={diam ? "" : "maskot-napas"}>
        <ellipse cx="64" cy="134" rx="30" ry="4" fill={TINTA} opacity="0.12" />
        <ellipse cx="50" cy="127" rx="9" ry="5" fill={API_TUA} />
        <ellipse cx="78" cy="127" rx="9" ry="5" fill={API_TUA} />
        <Tangan ekspresi={ekspresi} />
        <path d={TUBUH} fill={API} />
        <clipPath id={`tubuh-${id}`}>
          <path d={TUBUH} />
        </clipPath>
        <g clipPath={`url(#tubuh-${id})`}>
          <ellipse cx="64" cy="112" rx="28" ry="22" fill={PERUT} />
          {/* Bandana olahraga */}
          <rect x="0" y="62" width="128" height="10" fill={BANDANA} />
          <rect x="0" y="62" width="128" height="2.5" fill="#fff" opacity="0.35" />
        </g>
        <path d="M100 66l12-6-2 9 9 2-17 3z" fill={BANDANA} />
        <Mata ekspresi={ekspresi} />
        <ellipse cx="40" cy="99" rx="6" ry="3.5" fill={PIPI} opacity="0.55" />
        <ellipse cx="88" cy="99" rx="6" ry="3.5" fill={PIPI} opacity="0.55" />
        <Mulut ekspresi={ekspresi} />
        {ekspresi === "tidur" && (
          <g fill={TINTA} fontWeight="800" fontFamily="sans-serif" opacity="0.6">
            <text x="98" y="40" fontSize="14">z</text>
            <text x="108" y="26" fontSize="10">z</text>
          </g>
        )}
        {ekspresi === "semangat" && (
          <path d="M18 40l6 6M110 40l-6 6M64 -6v8" stroke={API} strokeWidth="3" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}

/**
 * Maskot dengan gelembung kata. Diketuk: maskot melompat dan ganti kalimat.
 */
export function MaskotBicara({
  ekspresi = "senang",
  kalimat,
  ukuran = "h-24",
  arah = "kanan",
  className = "",
}: {
  ekspresi?: Ekspresi;
  kalimat: string[];
  ukuran?: string;
  arah?: "kanan" | "kiri";
  className?: string;
}) {
  const [i, setI] = useState(0);
  const [lompat, setLompat] = useState(0);
  const ketuk = () => {
    setI((x) => (x + 1) % kalimat.length);
    setLompat((x) => x + 1);
  };
  const gelembung = (
    <p
      aria-live="polite"
      className={`relative min-w-0 flex-1 rounded-2xl bg-kertas px-4 py-3 text-sm font-bold text-tinta shadow-[0_6px_20px_-12px_rgb(23_42_58/0.5)] ${
        arah === "kanan" ? "mr-1" : "ml-1"
      }`}
    >
      {kalimat[i]}
      <span
        aria-hidden="true"
        className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-kertas shadow-none ${arah === "kanan" ? "-right-1.5" : "-left-1.5"}`}
      />
    </p>
  );
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {arah === "kanan" && gelembung}
      <button
        type="button"
        onClick={ketuk}
        aria-label="Ketuk maskot Nyala untuk kalimat lain"
        className="shrink-0 rounded-2xl transition-transform active:scale-95"
      >
        <span key={lompat} className={`block ${lompat ? "maskot-lompat" : ""}`}>
          <Maskot ekspresi={ekspresi} className={`${ukuran} w-auto`} />
        </span>
      </button>
      {arah === "kiri" && gelembung}
    </div>
  );
}

/**
 * Wajah mood: api kecil yang makin menyala seiring mood membaik.
 * Nilai yang disimpan tetap emoji di MOODS; ini hanya tampilannya.
 */
const API_MOOD = ["#a9b7c2", "#f3cf86", "#f5bb45", "#f2a20c", "#f28a0c"];
const WAJAH_MOOD = [
  // 0 capek banget: mata terpejam turun, mulut bergelombang
  <g key="0">
    <path d="M17 26q3 2.5 6 0M29 26q3 2.5 6 0" />
    <path d="M19 36q2.3-2 4.4 0t4.4 0 4.4 0" />
  </g>,
  // 1 kurang semangat: mata titik, mulut turun
  <g key="1">
    <circle cx="20" cy="26" r="2" fill="currentColor" stroke="none" />
    <circle cx="32" cy="26" r="2" fill="currentColor" stroke="none" />
    <path d="M21 36q5-4 10 0" />
  </g>,
  // 2 biasa saja: mata titik, mulut datar
  <g key="2">
    <circle cx="20" cy="26" r="2" fill="currentColor" stroke="none" />
    <circle cx="32" cy="26" r="2" fill="currentColor" stroke="none" />
    <path d="M21 34.5h10" />
  </g>,
  // 3 lumayan: senyum
  <g key="3">
    <circle cx="20" cy="26" r="2" fill="currentColor" stroke="none" />
    <circle cx="32" cy="26" r="2" fill="currentColor" stroke="none" />
    <path d="M20 32q6 6 12 0" />
  </g>,
  // 4 mantap: mata ^^ dan mulut terbuka lebar
  <g key="4">
    <path d="M16.5 27q3.5-4 7 0M28.5 27q3.5-4 7 0" />
    <path d="M19 31.5h14q0 8-7 8t-7-8z" fill="currentColor" />
  </g>,
];

export function WajahMood({ mood, className = "h-8 w-8", label }: { mood?: string | null; className?: string; label?: boolean }) {
  const i = MOODS.indexOf(mood as Mood);
  if (i < 0) return null;
  return (
    <svg
      viewBox="0 0 52 52"
      className={`inline-block shrink-0 align-middle ${className}`}
      role={label ? "img" : undefined}
      aria-label={label ? ARTI_MOOD[i] : undefined}
      aria-hidden={label ? undefined : true}
    >
      {/* Lidah api: makin tinggi seiring mood */}
      <path
        d={
          i === 0
            ? "M26 12c5 3 16 8 16 18a16 16 0 0 1-32 0c0-8 6-12 9-15 1 4 3 5 5 5-1-4 0-6 2-8z"
            : `M26 ${8 - i * 1.6}c3 9 16 14 16 26a16 16 0 0 1-32 0c0-8 5-12 7-17 1.6 5.5 4 7 6.4 7-2.4-7 0-12 2.6-16z`
        }
        fill={API_MOOD[i]}
      />
      <ellipse cx="26" cy="40" rx="11" ry="7" fill="#fff" opacity="0.28" />
      <g fill="none" stroke="#172a3a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" color="#172a3a">
        {WAJAH_MOOD[i]}
      </g>
      {i === 4 && <path d="M6 14l3 3M46 14l-3 3" stroke="#f2a20c" strokeWidth="2.4" strokeLinecap="round" />}
    </svg>
  );
}

/**
 * Nyala berlari, untuk lintasan kemajuan latihan.
 * gaya: "lari" saat bergerak, "jalan" saat istirahat, "diam" saat dijeda.
 */
export function MaskotLari({ gaya = "lari", className = "h-12 w-auto" }: { gaya?: "lari" | "jalan" | "diam"; className?: string }) {
  const id = useId().replace(/:/g, "");
  const kaki = { fill: "none", stroke: API_TUA, strokeWidth: 9, strokeLinecap: "round" as const };
  return (
    <svg viewBox="-24 -4 176 160" className={`maskot-lari maskot-${gaya} ${className}`} aria-hidden="true" overflow="visible">
      {gaya === "lari" && (
        <g className="lari-garis" stroke={TINTA} strokeWidth="5" strokeLinecap="round" opacity="0.35">
          <path d="M-20 70h22M-14 88h18M-20 106h14" />
        </g>
      )}
      <ellipse cx="64" cy="150" rx="30" ry="4" fill={TINTA} opacity="0.12" />
      <g className="lari-kaki-a">
        <path d="M56 116v22" {...kaki} />
        <ellipse cx="60" cy="140" rx="10" ry="5.5" fill={API_TUA} />
      </g>
      <g className="lari-kaki-b">
        <path d="M74 116v22" {...kaki} />
        <ellipse cx="78" cy="140" rx="10" ry="5.5" fill={API_TUA} />
      </g>
      <g className="lari-badan">
        {/* Lengan berayun berlawanan dengan kaki */}
        <g className="lari-kaki-b">
          <path d="M28 96v20" {...kaki} strokeWidth={7} />
        </g>
        <g transform="rotate(8 64 90)">
          <path d={TUBUH} fill={API} />
          <clipPath id={`lari-${id}`}>
            <path d={TUBUH} />
          </clipPath>
          <g clipPath={`url(#lari-${id})`}>
            <ellipse cx="64" cy="112" rx="28" ry="22" fill={PERUT} />
            <rect x="0" y="62" width="128" height="10" fill={BANDANA} />
          </g>
          <path className="lari-pita" d="M24 66l-14-5 3 8-9 3 18 2z" fill={BANDANA} />
          {/* Mata fokus ke depan, alis tegas */}
          <circle cx="56" cy="88" r="5.5" fill={TINTA} />
          <circle cx="82" cy="88" r="5.5" fill={TINTA} />
          <circle cx="58" cy="86" r="1.8" fill="#fff" />
          <circle cx="84" cy="86" r="1.8" fill="#fff" />
          <path d="M48 77l12 3M90 77l-12 3" stroke={TINTA} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="46" cy="99" rx="5.5" ry="3.2" fill={PIPI} opacity="0.55" />
          <ellipse cx="92" cy="99" rx="5.5" ry="3.2" fill={PIPI} opacity="0.55" />
          {gaya === "jalan" ? (
            <ellipse cx="70" cy="104" rx="4" ry="3.5" fill={TINTA} />
          ) : (
            <path d="M61 100q8 9 17 0" fill="none" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />
          )}
          {gaya === "jalan" && <path d="M104 64q4 6 0 9q-4-3 0-9z" fill="#7cc7f2" />}
        </g>
        <g className="lari-kaki-a">
          <path d="M100 96v20" {...kaki} strokeWidth={7} />
        </g>
      </g>
    </svg>
  );
}
