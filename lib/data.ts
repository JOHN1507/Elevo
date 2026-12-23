import type { ProgramId } from "./program";

// Data dummy + penyimpanan lokal. Nanti diganti Supabase (docs/04 Tech Stack.md).

export const MOODS = ["😩", "😕", "😐", "🙂", "😎"] as const;
export type Mood = (typeof MOODS)[number];
/** Arti tiap mood, urut sama dengan MOODS. Emoji tetap jadi nilai yang disimpan di database. */
export const ARTI_MOOD = ["Capek banget", "Kurang semangat", "Biasa saja", "Lumayan", "Mantap"] as const;
export const artiMood = (m?: string | null) => (m ? (ARTI_MOOD[MOODS.indexOf(m as Mood)] ?? m) : "");

export type Foto = { awal?: string; depan?: string; kiri?: string; kanan?: string };

export type Sesi = {
  id: string;
  tanggal: string; // ISO, jam mulai
  program: ProgramId;
  durasi: number; // detik, terkunci saat gerakan selesai
  berat: number | null;
  /** true kalau tidak ada timbangan dan berat adalah perkiraan. */
  beratKira?: boolean;
  moodAwal: Mood;
  moodAkhir: Mood;
  catatan?: string;
  foto: Foto;
  status: "berjalan" | "menunggu" | "disetujui" | "diulang" | "tidak_sah";
  demo?: boolean;
  // Mode Supabase: path di storage. Ditampilkan lewat signed URL.
  fotoPath?: Foto;
  selesaiGerak?: boolean;
};

// Jadwal: Senin, Selasa, Rabu, Jumat, Sabtu. Kamis dan Minggu rest day.
export const HARI_JADWAL = [1, 2, 3, 5, 6];
export const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
export const JAM_JADWAL = "06.30";

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function riwayatDemo(hariIni = new Date()): Sesi[] {
  const out: Sesi[] = [];
  const mulai = new Date(hariIni);
  mulai.setHours(6, 30, 0, 0);
  for (let i = 42; i >= 1; i--) {
    const d = new Date(mulai);
    d.setDate(d.getDate() - i);
    if (!HARI_JADWAL.includes(d.getDay())) continue;
    if (i === 17) continue; // hari bolong, dijaga kartu
    const r = rand(i);
    const program = r > 0.5 ? "B" : "A";
    const awal = Math.floor(r * 3);
    out.push({
      id: `demo-${i}`,
      tanggal: new Date(d.getTime() + Math.floor(r * 50) * 60000).toISOString(),
      program,
      durasi: (program === "A" ? 13 * 60 : 15 * 60) + Math.floor(r * 90),
      berat: Math.round((68.6 - (42 - i) * 0.045 + (rand(i + 7) - 0.5) * 0.8) * 10) / 10,
      moodAwal: MOODS[awal],
      moodAkhir: MOODS[Math.min(4, awal + 1 + Math.floor(rand(i + 3) * 2))],
      foto: {},
      status: i > 2 ? "disetujui" : "menunggu",
      demo: true,
    });
  }
  return out;
}

const KEY = "elevo.sesi";

export function sesiTersimpan(): Sesi[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function simpanSesi(list: Sesi[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Kuota penuh: simpan tanpa foto supaya datanya tetap ada.
    localStorage.setItem(KEY, JSON.stringify(list.map((s) => ({ ...s, foto: {} }))));
  }
}

const KEY_STATUS = "elevo.status";

export function ubahStatus(id: string, status: Sesi["status"]) {
  const map = JSON.parse(localStorage.getItem(KEY_STATUS) ?? "{}");
  map[id] = status;
  localStorage.setItem(KEY_STATUS, JSON.stringify(map));
}

export function semuaSesi(): Sesi[] {
  const map: Record<string, Sesi["status"]> =
    typeof window === "undefined" ? {} : JSON.parse(localStorage.getItem(KEY_STATUS) ?? "{}");
  return [...riwayatDemo(), ...sesiTersimpan()]
    .map((s) => (map[s.id] ? { ...s, status: map[s.id] } : s))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

/** Rata-rata berat per minggu (Senin sebagai awal minggu). */
export function beratMingguan(list: Sesi[]) {
  const grup = new Map<string, number[]>();
  for (const s of list) {
    if (s.berat === null) continue;
    const d = new Date(s.tanggal);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = d.toISOString();
    grup.set(k, [...(grup.get(k) ?? []), s.berat]);
  }
  return [...grup.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => ({ minggu: new Date(k), rata: v.reduce((x, y) => x + y, 0) / v.length }));
}

export function formatDurasi(detik: number) {
  const m = Math.floor(detik / 60);
  const s = detik % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function sameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString();
}

/** Streak dihitung dari hari jadwal saja; hari bolong dijaga kartu (maks 2 per bulan). */
export const STATUS_SAH: Sesi["status"][] = ["menunggu", "disetujui"];

export function hitungStreak(list: Sesi[], jadwal = HARI_JADWAL, hariIni = new Date()) {
  const sah = new Set(list.filter((s) => STATUS_SAH.includes(s.status)).map((s) => new Date(s.tanggal).toDateString()));
  let streak = 0;
  let kartuDipakai = 0;
  const d = new Date(hariIni);
  // Hari ini belum latihan tidak memutus streak.
  if (!sah.has(d.toDateString())) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 400; i++) {
    if (jadwal.includes(d.getDay())) {
      if (sah.has(d.toDateString())) streak++;
      else if (kartuDipakai < 2 && d.getMonth() === hariIni.getMonth()) kartuDipakai++;
      else break;
    }
    d.setDate(d.getDate() - 1);
  }
  return { streak, kartuSisa: 2 - kartuDipakai };
}

export const MILESTONE = [7, 30, 100];
