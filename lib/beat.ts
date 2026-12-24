// Nyala Beat: game dance cardio dengan kamera (prototipe).
// Isi file ini murni data dan hitungan, tanpa kamera atau audio, supaya mudah diuji.

export const BPM = 116;
export const KETUK = 60 / BPM;

/** Target muncul sekian detik sebelum ketukannya, dan bisa disentuh dalam jendela ini. */
export const MUNCUL = 1.3;
export const AWAL_KENA = 0.3;
export const AKHIR_KENA = 0.35;
export const BATAS_PERFECT = 0.12;

export type Arah = "kiriAtas" | "kananAtas" | "kiri" | "kanan" | "kiriBawah" | "kananBawah" | "atas";
export type JenisPose = "tanganAtas" | "squat";

export type Target = { id: number; t: number; arah: Arah };
export type Pose = { id: number; mulai: number; selesai: number; jenis: JenisPose };
/** energi 0 = pendinginan, 3 = chorus paling ramai; dipakai musik dan tampilan. */
export type Bagian = { nama: string; mulai: number; selesai: number; energi: 0 | 1 | 2 | 3; petunjuk: string };

export type Lagu = {
  id: string;
  judul: string;
  gaya: string;
  bagian: Bagian[];
  target: Target[];
  pose: Pose[];
  durasi: number;
};

/**
 * Posisi target dalam satuan "panjang badan" (bahu ke pinggul), dihitung dari tengah bahu.
 * x negatif = kiri di layar (layar dicerminkan, jadi sama dengan kiri pemain).
 */
export const OFFSET: Record<Arah, [number, number]> = {
  kiriAtas: [-0.95, -0.85],
  kananAtas: [0.95, -0.85],
  kiri: [-1.3, 0.15],
  kanan: [1.3, 0.15],
  kiriBawah: [-0.75, 1.35],
  kananBawah: [0.75, 1.35],
  atas: [0, -1.25],
};

export const LABEL_POSE: Record<JenisPose, string> = {
  tanganAtas: "Tangan ke atas, tahan!",
  squat: "Squat, tahan!",
};

type Pola =
  | { jenis: "kosong" }
  | { jenis: "target"; tiap: number; urutan: Arah[]; mulaiKetuk?: number }
  | { jenis: "pose"; urutan: { jenis: JenisPose; birama: number }[] };

type RencanaBagian = { nama: string; birama: number; energi: Bagian["energi"]; petunjuk: string; pola: Pola[] };

/** Lagu pertama: "Pop Nyala", pop ceria 116 BPM, sekitar 2,5 menit. */
const POP_NYALA: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Step touch kiri kanan, ikuti ketukan", pola: [{ jenis: "kosong" }] },
  {
    nama: "Step touch",
    birama: 8,
    energi: 1,
    petunjuk: "Langkah ke samping, raih bola apinya",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kanan"] }],
  },
  {
    nama: "Verse",
    birama: 8,
    energi: 2,
    petunjuk: "Raih atas, lalu samping",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan"] }],
  },
  {
    nama: "Naik",
    birama: 4,
    energi: 2,
    petunjuk: "Tekuk lutut, sentuh yang bawah",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananBawah", "kiriBawah", "kananBawah", "kiriBawah", "kananBawah", "kiriBawah", "kananBawah", "kiri", "kanan", "kiri", "kanan", "kiriAtas", "kananAtas", "kiriAtas", "kananAtas"] }],
  },
  {
    nama: "Chorus",
    birama: 8,
    energi: 3,
    petunjuk: "Tangan ke atas, ikut ramai!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriAtas", "kananAtas", "kiri", "kanan", "kiri", "atas"] }],
  },
  {
    nama: "Tahan",
    birama: 4,
    energi: 2,
    petunjuk: "Tahan posenya",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "squat", birama: 1 },
          { jenis: "tanganAtas", birama: 1 },
          { jenis: "squat", birama: 1 },
          { jenis: "tanganAtas", birama: 1 },
        ],
      },
    ],
  },
  {
    nama: "Verse 2",
    birama: 8,
    energi: 2,
    petunjuk: "Samping, lalu tekuk lutut",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananBawah", "kanan", "kiriBawah"] }],
  },
  {
    nama: "Chorus",
    birama: 8,
    energi: 3,
    petunjuk: "Tangan ke atas, ikut ramai!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriAtas", "kananAtas", "kiri", "kanan", "kiri", "atas"] }],
  },
  {
    nama: "Bridge",
    birama: 4,
    energi: 2,
    petunjuk: "Tarik napas, tahan posenya",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "tanganAtas", birama: 2 },
          { jenis: "squat", birama: 2 },
        ],
      },
    ],
  },
  {
    nama: "Chorus akhir",
    birama: 8,
    energi: 3,
    petunjuk: "Terakhir, habiskan tenagamu!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Pendinginan",
    birama: 8,
    energi: 0,
    petunjuk: "Pelan-pelan, atur napas",
    pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }],
  },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Mantap!", pola: [{ jenis: "kosong" }] },
];

function susun(id: string, judul: string, gaya: string, rencana: RencanaBagian[]): Lagu {
  const bagian: Bagian[] = [];
  const target: Target[] = [];
  const pose: Pose[] = [];
  let ketuk = 0;
  let idT = 0;
  for (const r of rencana) {
    const mulai = ketuk * KETUK;
    const jumlahKetuk = r.birama * 4;
    for (const p of r.pola) {
      if (p.jenis === "target") {
        let i = 0;
        for (let k = p.mulaiKetuk ?? 0; k < jumlahKetuk; k += p.tiap) {
          target.push({ id: idT++, t: (ketuk + k) * KETUK, arah: p.urutan[i++ % p.urutan.length] });
        }
      } else if (p.jenis === "pose") {
        let k = 0;
        for (const u of p.urutan) {
          // Pose dimulai setengah ketuk setelah biramanya, supaya ada waktu bersiap.
          pose.push({ id: idT++, jenis: u.jenis, mulai: (ketuk + k + 0.5) * KETUK, selesai: (ketuk + k + u.birama * 4) * KETUK });
          k += u.birama * 4;
        }
      }
    }
    ketuk += jumlahKetuk;
    bagian.push({ nama: r.nama, mulai, selesai: ketuk * KETUK, energi: r.energi, petunjuk: r.petunjuk });
  }
  return { id, judul, gaya, bagian, target, pose, durasi: ketuk * KETUK };
}

export const LAGU: Lagu[] = [susun("pop-nyala", "Pop Nyala", "Pop ceria · 116 BPM", POP_NYALA)];

export function bagianPada(lagu: Lagu, t: number): Bagian {
  return lagu.bagian.find((b) => t >= b.mulai && t < b.selesai) ?? lagu.bagian[lagu.bagian.length - 1];
}

export type Nilai = { label: "Perfect" | "Good"; poin: number };

export function nilaiSentuhan(selisih: number): Nilai {
  return Math.abs(selisih) <= BATAS_PERFECT ? { label: "Perfect", poin: 300 } : { label: "Good", poin: 150 };
}

/** Combo 10 berturut-turut menaikkan pengali, paling besar 4 kali. */
export function pengali(combo: number) {
  return Math.min(4, 1 + Math.floor(combo / 10));
}

export const POIN_POSE = 600;

export type Rekap = { skor: number; perfect: number; good: number; miss: number; poseBagus: number; jumlahPose: number; comboMaks: number };

/** Akurasi: sentuhan tepat dihitung penuh, good setengah lebih, pose sesuai lama ditahan. */
export function akurasi(r: Rekap) {
  const total = r.perfect + r.good + r.miss;
  if (total === 0) return 0;
  return Math.round(((r.perfect + r.good * 0.7) / total) * 100);
}

export function peringkat(persen: number) {
  if (persen >= 95) return "S";
  if (persen >= 85) return "A";
  if (persen >= 70) return "B";
  if (persen >= 50) return "C";
  return "D";
}

/** Dance aerobik low impact sekitar 5 MET (Compendium of Physical Activities). */
export const MET_DANCE = 5;

export function kaloriDance(detik: number, kg: number) {
  return Math.round((MET_DANCE * kg * detik) / 3600);
}
