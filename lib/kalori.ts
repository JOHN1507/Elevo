// Perkiraan kalori latihan. Rumus Compendium of Physical Activities (2024):
//   kkal = MET × 3,5 × berat (kg) ÷ 200 × menit
// MET per gerakan memakai kode calisthenics Compendium: berat 7,5 (02020), sedang 3,8 (02022), ringan 2,8 (02024),
// peregangan 2,3 (02101). Ini perkiraan: hasil nyata bisa meleset 20 sampai 30 persen, jadi ditampilkan sebagai rentang.
// Dasarnya: reports/Efektivitas latihan Elevo dan pantangan.md.

import type { Program } from "./program";

const BERAT = 7.5;
const SEDANG = 3.8;
const RINGAN = 2.8;
const REGANG = 2.3;
const JEDA = 1.5; // berdiri atau duduk mengatur napas di antara gerakan
const PEMANASAN = 3.5;

/** Gerakan yang melompat atau cepat (kardio). */
const GERAK_BERAT = [
  "Crossbody mountain climber", "Burpee", "High knees", "In-and-out squat", "Push-up + mountain climber", "Skater jump",
  "Plank jack", "Jumping lunge", "Plank bunny hop", "Jumping jack", "Heisman", "Butt kicker", "Snowboard jump squat",
  "Double hop burpee", "Up and down + 2 jack", "Mountain climber", "Squat + side hop", "Lateral lunge + jump (sisi 1)",
  "Lateral lunge + jump (sisi 2)", "Jump squat",
];
/** Gerakan tahan atau gerak kecil. */
const GERAK_RINGAN = [
  "Bicycle crunch", "Bicycle", "V-up + straight-leg crunch", "Side plank kick + tabletop kick (sisi 1)",
  "Side plank kick + tabletop kick (sisi 2)", "In and out", "Standing crunch", "Glute bridge hold", "Squat hold",
  "Side-lying leg raise (sisi 1)", "Side-lying leg raise (sisi 2)", "Fire hydrant (sisi 1)", "Fire hydrant (sisi 2)",
  "Calf raise", "Single-leg calf raise", "Arm circles", "Side-lying biceps curl (sisi 1)", "Side-lying biceps curl (sisi 2)",
];

export function metGerakan(nama: string, bagian?: "pemanasan" | "pendinginan") {
  if (bagian === "pendinginan") return REGANG;
  if (bagian === "pemanasan") return PEMANASAN;
  if (GERAK_BERAT.includes(nama)) return BERAT;
  if (GERAK_RINGAN.includes(nama)) return RINGAN;
  return SEDANG;
}

/** Berat bawaan kalau belum pernah menimbang. */
export const BERAT_BAWAAN = 65;

/** Perkiraan kalori satu sesi penuh: nilai tengah dan rentangnya. */
export function kaloriProgram(p: Program, kg: number = BERAT_BAWAAN) {
  const perMenit = (met: number) => (met * 3.5 * kg) / 200;
  let tengah = 0;
  for (const g of p.gerakan) {
    tengah += perMenit(metGerakan(g.nama, g.bagian)) * (g.durasi / 60);
    tengah += perMenit(JEDA) * (g.istirahat / 60);
  }
  return { tengah: Math.round(tengah), bawah: Math.round((tengah * 0.8) / 5) * 5, atas: Math.round((tengah * 1.2) / 5) * 5 };
}

/** Teks singkat, misalnya "130–200 kcal". */
export function teksKalori(p: Program, kg?: number) {
  const k = kaloriProgram(p, kg);
  return `${k.bawah}–${k.atas} kcal`;
}
