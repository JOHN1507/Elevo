"use client";

import type { Program } from "@/lib/program";
import { MaskotLari } from "./Maskot";

export type Checkpoint = { pos: number; label: string; set?: number };

/**
 * Checkpoint di akhir tiap set; posisi = gerakan yang sudah selesai di titik itu, dibagi jumlah gerakan.
 * Finish ada di ujung, setelah pendinginan. Program tanpa set (Program B): latihan inti dibagi tiga.
 */
export function checkpointProgram(p: Program): Checkpoint[] {
  const n = p.gerakan.length;
  const set = [...new Set(p.gerakan.map((g) => g.set).filter((x): x is number => !!x))];
  if (set.length > 1) {
    const cp: Checkpoint[] = set.map((s) => {
      const akhir = p.gerakan.reduce((t, g, j) => (g.set === s ? j + 1 : t), 0);
      return { pos: akhir / n, label: `Set ${s}`, set: s };
    });
    // Set terakhir digabung dengan finish (setelah pendinginan), supaya labelnya tidak bertumpuk.
    cp[cp.length - 1] = { ...cp[cp.length - 1], pos: 1, label: "Finish" };
    return cp;
  }
  // Tanpa set (Program B): latihan inti dibagi tiga, finish di ujung.
  const mulai = p.gerakan.findIndex((g) => !g.bagian);
  const inti = p.gerakan.filter((g) => !g.bagian).length;
  return [
    { pos: (mulai + Math.round(inti / 3)) / n, label: "CP 1" },
    { pos: (mulai + Math.round((2 * inti) / 3)) / n, label: "CP 2" },
    { pos: 1, label: "Finish" },
  ];
}

/**
 * Lintasan lari: Nyala berlari dari Start ke Finish sesuai kemajuan latihan.
 * progres 0 sampai 1. Warna mengikuti teks di sekitarnya, jadi cocok di layar terang maupun gelap.
 */
export function Lintasan({
  program,
  progres,
  gaya,
  className = "",
}: {
  program: Program;
  progres: number;
  gaya: "lari" | "jalan" | "diam";
  className?: string;
}) {
  const cp = checkpointProgram(program);
  const p = Math.min(1, Math.max(0, progres));
  const berikut = cp.find((c) => p < c.pos - 1e-6);
  return (
    <div
      className={`relative px-7 pt-14 pb-6 ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(p * 100)}
      aria-valuetext={`${Math.round(p * 100)} persen. ${berikut ? `Menuju ${berikut.label}` : "Sampai finish"}`}
      aria-label="Lintasan latihan"
    >
      <div className="relative h-2.5">
        {/* Jalur dan bagian yang sudah dilewati */}
        <div className="absolute inset-0 rounded-full bg-current opacity-15" />
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-api transition-[width] duration-300 ease-linear"
          style={{ width: `${p * 100}%` }}
        />
        {/* Garis putus-putus di tengah jalur */}
        <div
          className="absolute inset-x-1 top-1/2 h-px -translate-y-1/2 opacity-30"
          style={{ backgroundImage: "linear-gradient(to right, currentColor 50%, transparent 50%)", backgroundSize: "10px 1px" }}
        />

        {/* Start */}
        <span className="absolute top-full left-0 mt-[13px] -translate-x-1/2 text-[11px] font-bold opacity-60">Start</span>

        {cp.map((c) => {
          const lewat = p >= c.pos - 1e-6;
          const finish = c.pos >= 1;
          return (
            <div key={c.label} className="absolute top-1/2" style={{ left: `${c.pos * 100}%` }}>
              {finish ? (
                <svg
                  viewBox="0 0 24 30"
                  className={`absolute bottom-0 left-0 h-8 w-auto -translate-x-[3px] transition-transform ${lewat ? "scale-110" : ""}`}
                  aria-hidden="true"
                >
                  <path d="M3 2v27" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M4 3h18v12H4z" fill={lewat ? "#f2a20c" : "#ffffff"} stroke="#172a3a" strokeWidth="1.5" />
                  <path d="M4 3h4.5v4H4zM13 3h4.5v4H13zM8.5 7H13v4H8.5zM17.5 7H22v4h-4.5zM4 11h4.5v4H4zM13 11h4.5v4H13z" fill="#172a3a" />
                </svg>
              ) : (
                <span
                  className={`absolute top-1/2 left-0 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 transition-transform duration-300 ${
                    lewat ? "scale-110 border-api bg-api text-tinta" : "border-current bg-matras"
                  }`}
                  aria-hidden="true"
                >
                  {lewat && (
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m2.5 6.5 2.3 2.2L9.5 3.5" />
                    </svg>
                  )}
                </span>
              )}
              <span
                className={`absolute top-3 left-0 mt-1.5 text-[11px] font-bold whitespace-nowrap ${
                  lewat ? "text-api" : "opacity-60"
                } ${finish ? "-translate-x-full" : "-translate-x-1/2"}`}
              >
                {c.label}
              </span>
            </div>
          );
        })}

        {/* Nyala */}
        <div
          className="absolute bottom-1 -translate-x-1/2 transition-[left] duration-300 ease-linear"
          style={{ left: `${p * 100}%` }}
        >
          <MaskotLari gaya={p >= 1 ? "diam" : gaya} className="h-14 w-auto" />
        </div>
      </div>
    </div>
  );
}
