// Kata penyemangat dan saran pemulihan setelah sesi terkirim.
// Disesuaikan dengan program, mood, jam latihan, dan sumber berat. Pilihan acak memakai id sesi,
// jadi isinya tetap sama kalau layar dibuka ulang.

import { MOODS, artiMood, type Mood } from "./data";
import type { ProgramId } from "./program";

export type Saran = { judul: string; isi: string; ikon: "regang" | "air" | "makan" | "tidur" | "timbang" | "santai" | "jalan" };

const KATA = [
  "Satu sesi lagi masuk. Konsisten itu yang bikin beda, bukan sempurna.",
  "Kamu sudah menepati janji ke dirimu sendiri hari ini.",
  "Capeknya sebentar, hasilnya awet.",
  "Bagian tersulit itu mulai, dan kamu menyelesaikannya.",
  "Hari ini kamu sedikit lebih kuat dari kemarin.",
  "Badan yang kamu latih hari ini akan berterima kasih besok.",
];

const KATA_CAPEK = [
  "Tetap selesai walau capek. Itu namanya disiplin.",
  "Hari berat pun kamu tetap datang. Itu yang paling susah.",
];

const PROGRAM: Record<ProgramId, Saran> = {
  A: {
    judul: "Tambah jalan kaki hari ini",
    isi: "Sekitar 2.000 langkah ekstra (20 menit jalan santai) membakar kalori hampir sebanyak latihan tadi.",
    ikon: "jalan",
  },
  B: {
    judul: "Jangan dibayar pakai minuman manis",
    isi: "Segelas es teh manis atau boba bisa berisi 30 sampai 50 gram gula, lebih banyak dari kalori latihan tadi. Pilih air putih atau teh tawar.",
    ikon: "air",
  },
  C: {
    judul: "Besok hari ringan untuk kaki",
    isi: "Kaki baru kerja keras. Kalau besok latihan lagi, pilih Program D atau jalan santai. Pegal besok itu wajar.",
    ikon: "jalan",
  },
  D: {
    judul: "Regangkan lengan dan dada",
    isi: "Tarik siku ke belakang kepala untuk trisep, lalu buka dada di kusen pintu. 20 detik per sisi.",
    ikon: "regang",
  },
  E: {
    judul: "Ganti cairan dan atur napas",
    isi: "Latihan endurance menguras keringat. Minum 2 gelas air putih pelan-pelan dan jalan santai 2 menit sampai detak jantung turun.",
    ikon: "air",
  },
};

const UMUM: Saran[] = [
  { judul: "Minum air", isi: "Satu sampai dua gelas sekarang untuk mengganti keringat.", ikon: "air" },
  {
    judul: "Makan yang ada proteinnya",
    isi: "Dalam 1 sampai 2 jam: telur, tahu, tempe, ayam, ikan, atau susu. Otot butuh bahan untuk pulih.",
    ikon: "makan",
  },
  { judul: "Tidur cukup malam ini", isi: "Tujuh sampai delapan jam. Kurang tidur bikin lebih lapar dan lemak lebih susah turun.", ikon: "tidur" },
  {
    judul: "Porsi makan tetap dijaga",
    isi: "Berat turun terutama dari makan sedikit di bawah kebutuhan. Separuh piring sayur dan buah, kurangi gorengan.",
    ikon: "makan",
  },
];

function acak(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Math.abs(h);
}

export function pesanSelesai({
  id,
  program,
  moodAwal,
  moodAkhir,
  beratKira,
  jam,
}: {
  id: string;
  program: ProgramId;
  moodAwal?: Mood;
  moodAkhir?: Mood;
  beratKira: boolean;
  jam: number;
}): { kata: string; saran: Saran[] } {
  const r = acak(id);
  const a = moodAwal ? MOODS.indexOf(moodAwal) : -1;
  const b = moodAkhir ? MOODS.indexOf(moodAkhir) : -1;
  const capek = b >= 0 && b <= 1;

  const kata =
    a >= 0 && b > a
      ? `Mood naik dari "${artiMood(moodAwal).toLowerCase()}" jadi "${artiMood(moodAkhir).toLowerCase()}". Itu hasil kerjamu sendiri.`
      : capek
        ? KATA_CAPEK[r % KATA_CAPEK.length]
        : KATA[r % KATA.length];

  // Satu saran khusus kalau ada yang perlu diperhatikan hari ini.
  const khusus: Saran | null = capek
    ? { judul: "Istirahat penuh hari ini", isi: "Kamu kelihatan capek. Jangan tambah latihan lain, biarkan badan pulih.", ikon: "santai" }
    : beratKira
      ? { judul: "Timbang besok pagi", isi: "Berat hari ini masih perkiraan. Timbang sebelum sarapan supaya grafiknya akurat.", ikon: "timbang" }
      : jam >= 20
        ? { judul: "Makan malam yang ringan", isi: "Sudah malam. Pilih makanan ringan dan beri jeda sebelum tidur.", ikon: "makan" }
        : jam < 9
          ? { judul: "Sarapan yang cukup", isi: "Latihan pagi beres. Sarapan supaya tidak lemas seharian.", ikon: "makan" }
          : null;

  const umum = [...UMUM.slice(r % UMUM.length), ...UMUM.slice(0, r % UMUM.length)].filter(
    (s) => !(khusus?.ikon === "makan" && s.ikon === "makan"),
  );
  return { kata, saran: [PROGRAM[program], ...(khusus ? [khusus] : []), ...umum].slice(0, 3) };
}

/** Pesan singkat dari developer di akhir layar Terkirim. Berganti tiap hari, sama sepanjang hari itu. */
const PESAN_DEVELOPER = [
  "Elevo aku bikin supaya latihan di rumah terasa ada yang menemani. Hari ini kamu membuktikan itu jalan. Makasih sudah datang lagi.",
  "Tadi tidak ada yang melihat kamu berkeringat, kecuali kamu sendiri. Justru itu bagian paling susah, dan kamu tetap melakukannya.",
  "Progres jarang terasa dari hari ke hari. Coba lihat grafikmu sebulan lagi: sesi hari ini salah satu titik yang membuat garisnya bergerak.",
  "Kalau besok rasanya berat, ingat sesi hari ini. Kamu bisa menyelesaikannya, jadi besok juga bisa.",
  "Setiap kali kabar \"sesi terkirim\" masuk, aku ikut senang. Serius. Terima kasih sudah konsisten.",
  "Badan yang kuat dibangun dari hari-hari biasa seperti ini, bukan dari satu hari yang luar biasa. Kamu sedang membangunnya.",
  "Istirahat juga bagian dari latihan. Kamu sudah kerja keras, sekarang giliran badanmu memulihkan diri. Sampai sesi berikutnya.",
  "Tidak perlu sempurna, cukup datang lagi. Hari ini kamu datang, dan itu yang paling penting.",
  "Aku sempat ragu ada yang mau pakai aplikasi kecil ini setiap hari. Kamu menjawab keraguan itu. Terus jalan, ya.",
];

export function pesanDeveloper(hari = new Date()) {
  const awalTahun = new Date(hari.getFullYear(), 0, 0);
  const urutan = Math.floor((hari.getTime() - awalTahun.getTime()) / 86_400_000);
  return PESAN_DEVELOPER[urutan % PESAN_DEVELOPER.length];
}
