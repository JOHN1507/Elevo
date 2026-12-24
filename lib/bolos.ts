// Alasan tidak latihan di hari jadwal. Ditanyakan Nyala yang sedih di beranda, sehari setelahnya.
// Mode demo menyimpannya di localStorage, mode Supabase di tabel bolos (migrasi 0011).

import { STATUS_SAH, sameDay, type Sesi } from "./data";

export type Alasan = "sakit" | "sibuk" | "capek" | "lupa" | "mood" | "lainnya";
export type Bolos = { tanggal: string; alasan: Alasan; catatan: string | null };

export const ALASAN: { id: Alasan; label: string; balasan: string }[] = [
  { id: "sakit", label: "Sakit", balasan: "Cepat sembuh, ya. Latihan lagi kalau badan sudah fit, mulai dari versi tanpa lompat." },
  { id: "sibuk", label: "Sibuk", balasan: "Hari sibuk memang ada. Kalau waktunya mepet, Program D cuma 17 menit." },
  { id: "capek", label: "Capek", balasan: "Capek itu sinyal. Hari ini coba versi tanpa lompat dulu, pelan-pelan saja." },
  { id: "lupa", label: "Lupa", balasan: "Nyalakan notifikasi di Settings, biar aku yang ingetin 30 menit sebelum jadwal." },
  { id: "mood", label: "Lagi gak mood", balasan: "Wajar. Biasanya mood naik justru setelah 5 menit gerak. Coba mulai, nanti lihat." },
  { id: "lainnya", label: "Lainnya", balasan: "Makasih sudah cerita. Hari ini kita mulai lagi, ya." },
];

export const labelAlasan = (id: Alasan) => ALASAN.find((a) => a.id === id)?.label ?? id;

/** Tanggal lokal "YYYY-MM-DD". */
export function kunciTanggal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Hari jadwal terakhir sebelum hari ini yang terlewat dan belum dijawab alasannya.
 * Hanya melihat hari jadwal terakhir (paling jauh 7 hari ke belakang), dan tidak sebelum akun dibuat.
 */
export function hariBolos(sesi: Sesi[], jadwal: number[], dijawab: string[], sejak: Date | null, hariIni = new Date()) {
  for (let i = 1; i <= 7; i++) {
    const d = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate() - i);
    if (!jadwal.includes(d.getDay())) continue;
    if (sejak && d < new Date(sejak.getFullYear(), sejak.getMonth(), sejak.getDate() + 1)) return null;
    const latihan = sesi.some((s) => sameDay(new Date(s.tanggal), d) && STATUS_SAH.includes(s.status));
    if (latihan || dijawab.includes(kunciTanggal(d))) return null;
    return d;
  }
  return null;
}

const KUNCI_DEMO = "elevo.bolos";

export function bolosDemo(): Bolos[] {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_DEMO) ?? "[]");
  } catch {
    return [];
  }
}

export function simpanBolosDemo(b: Bolos) {
  const lain = bolosDemo().filter((x) => x.tanggal !== b.tanggal);
  localStorage.setItem(KUNCI_DEMO, JSON.stringify([b, ...lain].slice(0, 30)));
}
