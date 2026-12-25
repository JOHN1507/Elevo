"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * Api streak yang hidup, lengkap dengan tangan, kaki, dan kostum olahraga.
 * Makin panjang streak, makin gembira wajahnya, makin besar nyalanya, makin heboh gayanya.
 * Sesekali api menggebu (menyembur besar dengan percikan); diketuk juga bisa.
 *
 * Tingkat:
 * 0  streak 0      tidur, tangan menggantung, tanpa kostum
 * 1  1 sampai 2    senyum tipis, ikat kepala dan sepatu
 * 2  3 sampai 6    senyum lebar, melambai
 * 3  7 sampai 13   mata ^ ^, tinju ke atas
 * 4  14 sampai 29  tertawa, dua tangan diangkat, lidah api dan percikan
 * 5  30 ke atas    kacamata hitam dan jubah, nyala paling besar
 *
 * pose "juara": mengangkat piala, untuk layar kemenangan setelah sesi terkirim.
 */
export function tingkatApi(streak: number) {
  if (streak <= 0) return 0;
  if (streak < 3) return 1;
  if (streak < 7) return 2;
  if (streak < 14) return 3;
  if (streak < 30) return 4;
  return 5;
}

const UKURAN = [0.8, 0.88, 0.94, 1, 1.04, 1.08];
// Jeda menggebu acak (detik): [minimal, rentang]. Tingkat 0 tidak menggebu sendiri.
const JEDA: [number, number][] = [[0, 0], [14, 8], [10, 6], [8, 5], [6, 4], [4, 4]];

const TUBUH = "M32 2c4 13 20 21 20 41a20 20 0 0 1-40 0c0-11 6-16 9-23 2 8 5 11 8 11-3-11 0-20 3-29z";
const INTI = "M32 40c2 6 9 9 9 17a9 9 0 0 1-18 0c0-5 3-7 4-10 1 3 2 4 3 4-1-4 0-8 2-11z";
const LIDAH = "M14 34c-5 6-7 13-2 20 1-5 3-8 7-10-4-2-5-6-5-10z";
const TINTA = "#172a3a";
const KULIT = "#c47a00";
const TEAL = "#0f9b88";
const TEAL_TUA = "#0a7366";

type Pose = "turun" | "lambai" | "tinju" | "angkat" | "piala" | "sapa" | "lari" | "jack" | "barbel";

// Lengan: [jalur kiri, tangan kiri, jalur kanan, tangan kanan]
const LENGAN: Record<Pose, [string, [number, number], string, [number, number]]> = {
  turun: ["M16 48Q9 52 8 59", [8, 59], "M48 48Q55 52 56 59", [56, 59]],
  lambai: ["M16 48Q9 52 8 59", [8, 59], "M48 47Q56 42 58 33", [58, 32]],
  sapa: ["M16 48Q9 52 8 59", [8, 59], "M48 47Q59 40 59 26", [59, 25]],
  tinju: ["M16 48Q9 52 8 59", [8, 59], "M48 47Q57 41 56 30", [56, 29]],
  angkat: ["M16 47Q4 42 3 24", [3, 23], "M48 47Q60 42 61 24", [61, 23]],
  piala: ["M16 46Q1 26 24 1", [24, 1], "M48 46Q63 26 40 1", [40, 1]],
  lari: ["M16 48Q7 51 11 57", [11, 57], "M48 47Q58 46 56 38", [56, 38]],
  jack: ["M16 47Q4 38 6 22", [6, 22], "M48 47Q60 38 58 22", [58, 22]],
  barbel: ["M16 47Q6 34 10 17", [10, 17], "M48 47Q58 34 54 17", [54, 17]],
};

function Bintang({ x, y }: { x: number; y: number }) {
  return <path d={`M${x} ${y - 3.4}l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z`} fill={TINTA} />;
}

function Wajah({ tingkat, gebu }: { tingkat: number; gebu: boolean }) {
  const pipi = tingkat >= 2 || gebu;
  return (
    <g>
      {/* Mata */}
      {gebu ? (
        <path d="M23.5 42.5l3.5 2-3.5 2M40.5 42.5l-3.5 2 3.5 2" fill="none" stroke={TINTA} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : tingkat === 0 ? (
        <path d="M23.5 45q2.5 1.8 5 0M35.5 45q2.5 1.8 5 0" fill="none" stroke={TINTA} strokeWidth="1.6" strokeLinecap="round" />
      ) : tingkat >= 5 ? (
        <g>
          {/* Kacamata hitam dengan kilau */}
          <path d="M14.5 42.5h7M42.5 42.5h7" stroke={TINTA} strokeWidth="1.4" strokeLinecap="round" />
          <rect x="20.5" y="40.5" width="10" height="6.5" rx="2.6" fill="#0d1620" />
          <rect x="33.5" y="40.5" width="10" height="6.5" rx="2.6" fill="#0d1620" />
          <path d="M30.5 42.6q1.5-1.2 3 0" fill="none" stroke="#0d1620" strokeWidth="1.4" />
          <path d="M22.5 45l3-3M35.5 45l3-3" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity="0.75" />
          <Bintang x={42.5} y={41} />
        </g>
      ) : tingkat >= 3 ? (
        <path d="M23.5 46q2.5-3.4 5 0M35.5 46q2.5-3.4 5 0" fill="none" stroke={TINTA} strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <g className="apistreak-kedip">
          <circle cx="26" cy="44.5" r="2.2" fill={TINTA} />
          <circle cx="38" cy="44.5" r="2.2" fill={TINTA} />
          {tingkat >= 2 && (
            <>
              <circle cx="26.8" cy="43.7" r="0.75" fill="#fff" />
              <circle cx="38.8" cy="43.7" r="0.75" fill="#fff" />
            </>
          )}
        </g>
      )}

      {/* Pipi */}
      {pipi && (
        <>
          <ellipse cx="20.5" cy="50" rx="2.6" ry="1.5" fill="#f28b6d" opacity="0.6" />
          <ellipse cx="43.5" cy="50" rx="2.6" ry="1.5" fill="#f28b6d" opacity="0.6" />
        </>
      )}

      {/* Mulut */}
      {gebu ? (
        <path d="M27 49.5h10q0 7-5 7t-5-7z" fill={TINTA} />
      ) : tingkat === 0 ? (
        <circle cx="32" cy="51" r="1.1" fill={TINTA} />
      ) : tingkat === 1 ? (
        <path d="M29.5 50q2.5 2 5 0" fill="none" stroke={TINTA} strokeWidth="1.6" strokeLinecap="round" />
      ) : tingkat === 2 ? (
        <path d="M28.5 49.5q3.5 3.4 7 0" fill="none" stroke={TINTA} strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <g>
          <path d={tingkat >= 4 ? "M27 49h10q0 7.5-5 7.5t-5-7.5z" : "M28 49.5h8q0 5.5-4 5.5t-4-5.5z"} fill={TINTA} />
          <ellipse cx="32" cy={tingkat >= 4 ? 54.4 : 53.4} rx={tingkat >= 4 ? 3 : 2.2} ry="1.5" fill="#f2785c" />
        </g>
      )}
    </g>
  );
}

function Sepatu({ x }: { x: number }) {
  return (
    <g>
      <path d={`M${x - 6} 70.5h8.5a3.5 3.5 0 0 1 3.5 3.5v.5h-15v-.5a3.5 3.5 0 0 1 3-3.5z`} fill="#fff" />
      <rect x={x - 6} y="74" width="15" height="2" rx="1" fill={TINTA} />
      <path d={`M${x - 4} 73q3-2.4 7-1.4`} fill="none" stroke={TEAL} strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
}

function Piala() {
  return (
    <g className="apistreak-piala">
      <path d="M23 -16a4.5 4.5 0 0 0 0 8M41 -16a4.5 4.5 0 0 1 0 8" fill="none" stroke="#e0a100" strokeWidth="2" strokeLinecap="round" />
      <path d="M23 -21h18v4a9 9 0 0 1-18 0z" fill="#ffc93c" />
      <path d="M23 -21h18v2.2h-18z" fill="#e0a100" />
      <path d="M32 -17.5l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#fff6c8" />
      <path d="M26 -15q0 5 4 7" fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
      <rect x="30.5" y="-8" width="3" height="5" fill="#e0a100" />
      <rect x="26" y="-3.5" width="12" height="4" rx="1" fill="#8a5a1a" />
    </g>
  );
}

function Barbel() {
  return (
    <g className="apistreak-barbel">
      {/* Batang besi */}
      <rect x="-5" y="15" width="74" height="3.6" rx="1.8" fill="#cbd5e1" stroke={TINTA} strokeWidth="0.9" />
      {/* Pelat beban kiri */}
      <rect x="-3" y="8" width="5.5" height="17.5" rx="2" fill="#1e293b" stroke={TINTA} strokeWidth="0.8" />
      <rect x="3" y="10.5" width="4" height="12.5" rx="1.6" fill="#f2a20c" stroke={TINTA} strokeWidth="0.8" />
      {/* Pelat beban kanan */}
      <rect x="61.5" y="8" width="5.5" height="17.5" rx="2" fill="#1e293b" stroke={TINTA} strokeWidth="0.8" />
      <rect x="57" y="10.5" width="4" height="12.5" rx="1.6" fill="#f2a20c" stroke={TINTA} strokeWidth="0.8" />
      {/* Kilau kecil */}
      <path d="M18 16.2h28" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

export function ApiStreak({
  streak,
  className = "h-36 w-auto",
  kecil = false,
  pose,
}: {
  streak: number;
  className?: string;
  kecil?: boolean;
  /** "juara": mengangkat piala. "sapa": melambai tinggi. "lari" | "jack" | "barbel": sedang olahraga. */
  pose?: "juara" | "sapa" | "lari" | "jack" | "barbel";
}) {
  const juara = pose === "juara";
  const sapa = pose === "sapa";
  const olahraga = pose === "lari" || pose === "jack" || pose === "barbel";
  const tingkatAsli = tingkatApi(streak);
  const tingkat = juara ? Math.max(tingkatAsli, 4) : sapa || olahraga ? Math.max(tingkatAsli, 3) : tingkatAsli;
  const [gebu, setGebu] = useState(false);
  const id = useId().replace(/:/g, "");
  const waktu = useRef<ReturnType<typeof setTimeout> | null>(null);

  const semburkan = useCallback(() => {
    setGebu(true);
    if (waktu.current) clearTimeout(waktu.current);
    waktu.current = setTimeout(() => setGebu(false), 1300);
  }, []);

  // Menggebu sendiri sesekali, makin sering kalau streak makin panjang.
  useEffect(() => {
    if (tingkat === 0 || juara || sapa || olahraga) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [min, rentang] = JEDA[tingkat];
    let t: ReturnType<typeof setTimeout>;
    const jadwal = (pertama: boolean) => {
      const jeda = pertama ? 2 + Math.random() * 2 : min + Math.random() * rentang;
      t = setTimeout(() => {
        semburkan();
        jadwal(false);
      }, jeda * 1000);
    };
    jadwal(true);
    return () => clearTimeout(t);
  }, [tingkat, juara, sapa, olahraga, semburkan]);

  useEffect(
    () => () => {
      if (waktu.current) clearTimeout(waktu.current);
    },
    [],
  );

  const percik = tingkat >= 4 ? 6 : tingkat >= 2 ? 3 : 0;
  const pose_: Pose = juara
    ? "piala"
    : olahraga
      ? pose
      : sapa && !gebu
        ? "sapa"
        : gebu || tingkat >= 4
          ? "angkat"
          : tingkat === 3
            ? "tinju"
            : tingkat === 2
              ? "lambai"
              : "turun";
  const [jalurL, tanganL, jalurR, tanganR] = LENGAN[pose_];
  const kostum = tingkat >= 1;
  const jubah = tingkat >= 5 || juara;
  const viewBox = juara ? "-12 -32 88 112" : olahraga ? "-18 -16 100 100" : "-8 -14 80 94";

  return (
    <button
      type="button"
      onClick={semburkan}
      className={`apistreak block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-api ${className}`}
      aria-label={
        juara
          ? "Api juara mengangkat piala. Ketuk untuk menyemburkan api"
          : pose === "lari"
            ? "Nyala sedang berlari kencang. Ketuk untuk menyemburkan api"
            : pose === "jack"
              ? "Nyala sedang jumping jack. Ketuk untuk menyemburkan api"
              : pose === "barbel"
                ? "Nyala sedang angkat barbel. Ketuk untuk menyemburkan api"
                : tingkat === 0
                  ? "Api streak masih tidur. Ketuk untuk membangunkan"
                  : "Api streak. Ketuk untuk menyemburkan api"
      }
      data-tingkat={tingkat}
      data-gebu={gebu}
      data-pose={pose_}
    >
      <svg viewBox={viewBox} className="h-full w-auto overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`cahaya-${id}`}>
            <stop offset="0" stopColor="#ffc24a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffc24a" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`tubuh-${id}`}>
            <path d={TUBUH} />
          </clipPath>
        </defs>

        {/* Bayangan dinamis di lantai & garis kecepatan saat olahraga */}
        {olahraga && <ellipse className="apistreak-bayangan" cx="32" cy="78" rx="18" ry="3.5" fill="#000" opacity="0.35" />}
        {pose === "lari" && (
          <g className="apistreak-angin" stroke="#ffd67a" strokeLinecap="round">
            <line x1="-14" y1="28" x2="2" y2="28" strokeWidth="2.2" opacity="0.7" />
            <line x1="-18" y1="42" x2="-1" y2="42" strokeWidth="2.6" opacity="0.85" />
            <line x1="-11" y1="56" x2="4" y2="56" strokeWidth="1.8" opacity="0.55" />
            <circle className="apistreak-debu" cx="8" cy="73" r="3" fill="#ffd67a" opacity="0.55" />
            <circle className="apistreak-debu apistreak-debu-2" cx="2" cy="70" r="2.2" fill="#f2a20c" opacity="0.5" />
          </g>
        )}

        <g style={{ transform: `scale(${UKURAN[tingkat]})`, transformOrigin: "32px 76px" }}>
        <g className={juara ? "apistreak-juara" : olahraga ? `apistreak-olahraga apistreak-mode-${pose}` : undefined}>
          {/* Cahaya di belakang api */}
          {(tingkat >= 4 || gebu) && <circle className="apistreak-cahaya" cx="32" cy="40" r="40" fill={`url(#cahaya-${id})`} />}

          {/* Jubah pahlawan */}
          {jubah && (
            <g className="apistreak-jubah">
              <path d="M18 42C10 54 6 64 4 74q7-3 10 0 5-4 10 0 4-3 8 0 4-3 8 0 5-4 10 0 3-3 10 0c-2-10-6-20-14-32z" fill="#c8372a" />
              <path d="M18 42c-5 8-8 15-9 22 6-8 14-10 23-10s17 2 23 10c-1-7-4-14-9-22z" fill="#9e2a20" />
            </g>
          )}

          {/* Kaki dan sepatu (dipisah kiri/kanan supaya bisa lari & jumping jack) */}
          <g className="apistreak-kaki">
            <g className="apistreak-kaki-l">
              <path d="M26.5 58.5 25.5 71" stroke={KULIT} strokeWidth="3.6" strokeLinecap="round" />
              {kostum ? <Sepatu x={23.5} /> : <ellipse cx="24" cy="72.5" rx="4.6" ry="2.4" fill={KULIT} />}
            </g>
            <g className="apistreak-kaki-r">
              <path d="M37.5 58.5 38.5 71" stroke={KULIT} strokeWidth="3.6" strokeLinecap="round" />
              {kostum ? (
                <g style={{ transform: "scaleX(-1)", transformOrigin: "32px 0" }}>
                  <Sepatu x={23.5} />
                </g>
              ) : (
                <ellipse cx="40" cy="72.5" rx="4.6" ry="2.4" fill={KULIT} />
              )}
            </g>
          </g>

          {/* Barbel di atas kepala saat pose barbel */}
          {pose === "barbel" && <Barbel />}

          {/* Lengan (di belakang badan supaya bahu tertutup) */}
          <g className="apistreak-lengan apistreak-lengan-l">
            <path d={jalurL} fill="none" stroke={KULIT} strokeWidth="3.4" strokeLinecap="round" />
            <circle cx={tanganL[0]} cy={tanganL[1]} r="3.4" fill={kostum ? TEAL : KULIT} />
            {kostum && <circle cx={tanganL[0]} cy={tanganL[1]} r="3.4" fill="none" stroke={TEAL_TUA} strokeWidth="0.9" />}
          </g>
          <g className="apistreak-lengan apistreak-lengan-r">
            <path d={jalurR} fill="none" stroke={KULIT} strokeWidth="3.4" strokeLinecap="round" />
            <circle cx={tanganR[0]} cy={tanganR[1]} r="3.4" fill={kostum ? TEAL : KULIT} />
            {kostum && <circle cx={tanganR[0]} cy={tanganR[1]} r="3.4" fill="none" stroke={TEAL_TUA} strokeWidth="0.9" />}
          </g>

          <g className="apistreak-badan">
            {tingkat >= 2 && (
              <g style={{ transform: "scale(1.16)", transformOrigin: "32px 63px" }}>
                <path className="apistreak-belakang" d={TUBUH} fill="#e8650c" />
              </g>
            )}
            {(tingkat >= 4 || gebu) && (
              <>
                <path className="apistreak-lidah" d={LIDAH} fill="#f2a20c" />
                <g style={{ transform: "scaleX(-1)", transformOrigin: "32px 0" }}>
                  <path className="apistreak-lidah apistreak-lidah-2" d={LIDAH} fill="#f2a20c" />
                </g>
              </>
            )}

            <g className="apistreak-goyang">
              <path d={TUBUH} fill={tingkat === 0 ? "#e8a23a" : "#f2a20c"} />
              <path className="apistreak-inti" d={INTI} fill={tingkat === 0 ? "#f3d9a0" : tingkat >= 4 ? "#fff1b8" : "#ffd67a"} />
              {tingkat >= 5 && (
                <path d="M32 50c1.2 3 4 4.6 4 8a4 4 0 0 1-8 0c0-2.4 1.6-3.8 2.4-5.4.6 1.2 1.2 1.6 1.6 1.6-.4-1.6 0-3 0-4.2z" fill="#fff" opacity="0.8" />
              )}
              {/* Ikat kepala */}
              {kostum && (
                <g>
                  <g clipPath={`url(#tubuh-${id})`}>
                    <rect x="0" y="34.5" width="64" height="4.6" fill={TEAL} />
                    <rect x="0" y="36.2" width="64" height="0.9" fill="#fff" opacity="0.45" />
                  </g>
                  <path className="apistreak-pita" d="M14 35.5 6.5 32l2 4.2-4.5 2.6 10-.3z" fill={TEAL} />
                </g>
              )}
              <Wajah tingkat={juara && !gebu ? 4 : tingkat} gebu={gebu} />
            </g>
          </g>

          {juara && <Piala />}

          {/* Tetes keringat saat olahraga */}
          {olahraga && (
            <path
              className="apistreak-keringat"
              d="M52 29c1.8 2.6 2.8 4.4 2.8 5.6a2.8 2.8 0 1 1-5.6 0c0-1.2 1-3 2.8-5.6z"
              fill="#7dd3fc"
              stroke="#0284c7"
              strokeWidth="0.6"
            />
          )}

          {/* Tidur: huruf z melayang */}
          {tingkat === 0 && (
            <g fill="#fff" fontFamily="var(--font-display)" fontWeight="800" fontStyle="italic">
              <text className="apistreak-z" x="46" y="18" fontSize="9">z</text>
              <text className="apistreak-z apistreak-z-2" x="53" y="8" fontSize="7">z</text>
            </g>
          )}

          {/* Percikan yang naik terus */}
          {Array.from({ length: percik }, (_, i) => (
            <circle
              key={i}
              className="apistreak-percik"
              cx={18 + ((i * 11) % 28)}
              cy={16 + ((i * 7) % 14)}
              r={i % 2 ? 1.4 : 1.9}
              fill={i % 3 ? "#ffd67a" : "#f2a20c"}
              style={{ animationDelay: `${(i * 0.45) % 2.2}s` }}
            />
          ))}

          {/* Semburan percikan saat menggebu */}
          {gebu &&
            Array.from({ length: kecil ? 6 : 9 }, (_, i) => {
              const sudut = -150 + (i * 120) / 8;
              const rad = (sudut * Math.PI) / 180;
              return (
                <circle
                  key={`g${i}`}
                  className="apistreak-sembur"
                  cx="32"
                  cy="18"
                  r={i % 2 ? 1.6 : 2.2}
                  fill={i % 3 ? "#ffd67a" : "#f28a0c"}
                  style={
                    {
                      "--x": `${Math.cos(rad) * 26}px`,
                      "--y": `${Math.sin(rad) * 26}px`,
                      animationDelay: `${(i % 3) * 0.05}s`,
                    } as React.CSSProperties
                  }
                />
              );
            })}
        </g>
        </g>
      </svg>
    </button>
  );
}
