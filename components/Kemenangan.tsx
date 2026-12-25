"use client";

import { useEffect, useRef, useState } from "react";
import { ApiStreak } from "./ApiStreak";

const WARNA_KONFETI = ["#f2a20c", "#ffd67a", "#0f9b88", "#ffffff", "#e8705b", "#7cc7f2"];

// Posisi, ukuran, dan jeda konfeti tetap supaya tidak berubah tiap render.
const KONFETI = Array.from({ length: 44 }, (_, i) => ({
  kiri: (i * 37) % 100,
  jeda: ((i * 13) % 20) / 10,
  lama: 2.6 + ((i * 7) % 10) / 6,
  lebar: 6 + (i % 3) * 2,
  tinggi: i % 4 === 0 ? 6 : 12,
  warna: WARNA_KONFETI[i % WARNA_KONFETI.length],
  putar: (i * 47) % 360,
}));

/**
 * Layar kemenangan setelah sesi terkirim: api juara mendarat di podium sambil mengangkat piala,
 * konfeti berjatuhan, lalu angka streak naik. Ketuk tombol untuk lanjut ke ringkasan.
 */
export function Kemenangan({
  streakLama,
  streakBaru,
  judul,
  durasi,
  onLanjut,
}: {
  streakLama: number | null;
  streakBaru: number | null;
  judul: string;
  durasi: string;
  onLanjut: () => void;
}) {
  const naik = streakLama !== null && streakBaru !== null && streakBaru > streakLama;
  const [angka, setAngka] = useState<number | null>(naik ? streakLama : streakBaru);
  const [sudahNaik, setSudahNaik] = useState(!naik);
  const tombol = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!naik) {
      setAngka(streakBaru);
      setSudahNaik(true);
      return;
    }
    setAngka(streakLama);
    setSudahNaik(false);
    const t = setTimeout(() => {
      setAngka(streakBaru);
      setSudahNaik(true);
    }, 1700);
    return () => clearTimeout(t);
  }, [naik, streakLama, streakBaru]);

  useEffect(() => {
    tombol.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="matras-garis menang fixed inset-0 z-50 flex flex-col items-center overflow-hidden px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-kertas"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-menang"
    >
      {/* Lampu sorot dari atas */}
      <div className="menang-sorot pointer-events-none absolute inset-x-0 top-0 h-[75%]" aria-hidden="true" />

      {/* Konfeti */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {KONFETI.map((k, i) => (
          <span
            key={i}
            className="menang-konfeti absolute top-0 block rounded-[2px]"
            style={{
              left: `${k.kiri}%`,
              width: k.lebar,
              height: k.tinggi,
              background: k.warna,
              animationDelay: `${k.jeda}s`,
              animationDuration: `${k.lama}s`,
              ["--putar" as string]: `${k.putar}deg`,
            }}
          />
        ))}
      </div>

      <div className="relative flex w-full max-w-sm flex-1 flex-col items-center justify-center text-center">
        {/* Api juara di atas podium */}
        <div className="menang-api relative">
          <ApiStreak streak={streakBaru ?? 14} pose="juara" className="h-60 w-auto" />
        </div>
        <div className="menang-podium relative -mt-3 grid h-20 w-40 place-items-center rounded-t-2xl bg-api text-tinta shadow-[inset_0_-6px_0_rgb(0_0_0/0.15)]">
          <span className="angka text-6xl font-extrabold">1</span>
        </div>
        <div className="h-2 w-56 rounded-full bg-black/30" aria-hidden="true" />

        <h1 id="judul-menang" className="menang-teks angka mt-7 text-6xl font-extrabold text-balance">
          Kamu menang hari ini!
        </h1>
        <p className="menang-teks menang-teks-2 mt-3 text-kertas/75">
          {judul} selesai dalam {durasi}.
        </p>

        {angka !== null && (
          <div className="menang-teks menang-teks-3 mt-6 flex items-center gap-4 rounded-3xl bg-white/8 px-6 py-4 ring-1 ring-white/10">
            <span key={angka} className={`angka text-7xl font-extrabold text-api ${sudahNaik && naik ? "menang-pop" : ""}`}>
              {angka}
            </span>
            <span className="text-left">
              <span className="block text-lg font-bold">hari beruntun</span>
              <span className="block text-sm text-kertas/70" aria-live="polite">
                {naik ? (sudahNaik ? `Naik dari ${streakLama}. Rekor terus jalan!` : "Menghitung streak…") : "Streak tetap terjaga."}
              </span>
            </span>
            {naik && sudahNaik && <span className="menang-pop rounded-full bg-sah px-2.5 py-1 text-sm font-bold text-white">+{streakBaru! - streakLama!}</span>}
          </div>
        )}
      </div>

      <button
        ref={tombol}
        type="button"
        onClick={onLanjut}
        className="menang-teks menang-teks-4 relative mx-auto mt-6 w-full max-w-sm cursor-pointer rounded-2xl bg-api px-6 py-4 text-lg font-bold text-tinta shadow-[0_5px_0_var(--color-api-gelap)] transition hover:brightness-105 active:translate-y-1 active:shadow-none"
      >
        Lihat ringkasan
      </button>
    </div>
  );
}
