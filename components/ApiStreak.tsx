"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * Api streak yang hidup: makin panjang streak, makin gembira wajahnya, makin besar nyalanya.
 * Sesekali api menggebu (menyembur besar dengan percikan); diketuk juga bisa.
 *
 * Tingkat:
 * 0  streak 0      ngantuk, nyala kecil dan redup
 * 1  1 sampai 2    senyum tipis
 * 2  3 sampai 6    senyum lebar, pipi merah
 * 3  7 sampai 13   mata ^ ^, mulut terbuka
 * 4  14 sampai 29  tertawa, lidah api di samping, percikan
 * 5  30 ke atas    mata bintang, nyala paling besar, cahaya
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

function Bintang({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y - 3.4}l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z`}
      fill={TINTA}
    />
  );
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
        <>
          <Bintang x={26} y={44.5} />
          <Bintang x={38} y={44.5} />
        </>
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
          <ellipse cx="21.5" cy="49.5" rx="2.6" ry="1.5" fill="#f28b6d" opacity="0.6" />
          <ellipse cx="42.5" cy="49.5" rx="2.6" ry="1.5" fill="#f28b6d" opacity="0.6" />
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

export function ApiStreak({ streak, className = "h-36 w-auto", kecil = false }: { streak: number; className?: string; kecil?: boolean }) {
  const tingkat = tingkatApi(streak);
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
    if (tingkat === 0) return;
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
  }, [tingkat, semburkan]);

  useEffect(() => () => {
    if (waktu.current) clearTimeout(waktu.current);
  }, []);

  const percik = tingkat >= 4 ? 6 : tingkat >= 2 ? 3 : 0;

  return (
    <button
      type="button"
      onClick={semburkan}
      className={`apistreak block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-api ${className}`}
      aria-label={tingkat === 0 ? "Api streak masih tidur. Ketuk untuk membangunkan" : "Api streak. Ketuk untuk menyemburkan api"}
      data-tingkat={tingkat}
      data-gebu={gebu}
    >
      <svg viewBox="-6 -14 76 98" className="h-full w-auto overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={`cahaya-${id}`}>
            <stop offset="0" stopColor="#ffc24a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffc24a" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g style={{ transform: `scale(${UKURAN[tingkat]})`, transformOrigin: "32px 64px" }}>
          {/* Cahaya di belakang api, tingkat 4 ke atas atau saat menggebu */}
          {(tingkat >= 4 || gebu) && <circle className="apistreak-cahaya" cx="32" cy="40" r="40" fill={`url(#cahaya-${id})`} />}

          <g className="apistreak-badan">
            {/* Lapisan api belakang, lebih tua warnanya */}
            {tingkat >= 2 && (
              <g style={{ transform: "scale(1.16)", transformOrigin: "32px 63px" }}>
                <path className="apistreak-belakang" d={TUBUH} fill="#e8650c" />
              </g>
            )}
            {/* Lidah api di samping */}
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
              {tingkat >= 5 && <path d="M32 50c1.2 3 4 4.6 4 8a4 4 0 0 1-8 0c0-2.4 1.6-3.8 2.4-5.4.6 1.2 1.2 1.6 1.6 1.6-.4-1.6 0-3 0-4.2z" fill="#fff" opacity="0.8" />}
              <Wajah tingkat={tingkat} gebu={gebu} />
            </g>
          </g>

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
      </svg>
    </button>
  );
}
