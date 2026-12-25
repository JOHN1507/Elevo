// Nyala Beat: game dance cardio dengan kamera (prototipe).
// Isi file ini murni data dan hitungan, tanpa kamera atau audio, supaya mudah diuji.

// Tiap lagu punya BPM sendiri: panjang satu ketukan ada di lagu.ketuk (detik).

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

/**
 * Resep musik yang disintesis musikBeat.ts.
 * pola: "pop" santai, "house" four-on-the-floor dengan bass offbeat, "dance" bass oktaf memompa,
 * "turbo" kick keras dengan rolling bass, "dnb" drum and bass dengan breakbeat.
 */
export type ResepMusik = {
  pola: "pop" | "house" | "dance" | "turbo" | "dnb";
  /** Nada MIDI akor, satu akor per birama, berulang. */
  akor: number[][];
  /** Nada dasar bass per birama, berulang. */
  bass: number[];
  arp: OscillatorType;
};

export type Lagu = {
  id: string;
  judul: string;
  gaya: string;
  bpm: number;
  ketuk: number;
  tingkat: string;
  musik: ResepMusik;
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

// Akor dan bass lagu-lagu. Nada MIDI: 60 = C tengah.
const AM_F_C_G = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const FSM_D_A_E = [[54, 57, 61], [50, 54, 57], [57, 61, 64], [52, 56, 59]];
const DM_BB_F_C = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]];
const EM_C_G_D = [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]];
const GM_EB_BB_F = [[55, 58, 62], [51, 55, 58], [46, 50, 53], [53, 57, 60]];

/** Lagu kedua: "Lari Api", house 128 BPM. Lebih laju dari Pop Nyala, banyak raihan atas. */
const LARI_API: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Ayun badan, rasakan kick-nya", pola: [{ jenis: "kosong" }] },
  { nama: "Pemanasan", birama: 8, energi: 1, petunjuk: "Step touch, raih kiri kanan", pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kanan"] }] },
  { nama: "Groove", birama: 8, energi: 2, petunjuk: "Raih atas, lalu samping", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kanan", "kananAtas", "kiri"] }] },
  { nama: "Build up", birama: 4, energi: 2, petunjuk: "Makin cepat, siap-siap!", pola: [{ jenis: "target", tiap: 1, mulaiKetuk: 8, urutan: ["kiri", "kanan", "kiriAtas", "kananAtas"] }] },
  { nama: "Drop", birama: 8, energi: 3, petunjuk: "Tangan ke atas, goyang terus!", pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan", "kiriAtas", "kananAtas", "atas", "kiriBawah"] }] },
  { nama: "Tahan", birama: 4, energi: 2, petunjuk: "Tahan posenya", pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 2 }, { jenis: "tanganAtas", birama: 2 }] }] },
  { nama: "Groove 2", birama: 8, energi: 2, petunjuk: "Tekuk lutut, sentuh yang bawah", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas"] }] },
  { nama: "Drop", birama: 8, energi: 3, petunjuk: "Gas lagi, ikuti ketukannya!", pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "kananAtas", "kanan", "kiriAtas", "kiriBawah", "kananBawah", "atas", "kanan"] }] },
  { nama: "Break", birama: 4, energi: 1, petunjuk: "Tarik napas, tangan ke atas", pola: [{ jenis: "pose", urutan: [{ jenis: "tanganAtas", birama: 4 }] }] },
  { nama: "Drop akhir", birama: 8, energi: 3, petunjuk: "Terakhir, habiskan tenagamu!", pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "kiri"] }] },
  { nama: "Pendinginan", birama: 8, energi: 0, petunjuk: "Pelan-pelan, atur napas", pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }] },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Mantap!", pola: [{ jenis: "kosong" }] },
];

/** Lagu ketiga: "Gas Pol", dance 140 BPM. Bola api tiap 2 ketukan, ledakan tiap ketukan di chorus. */
const GAS_POL: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Jalan di tempat, ikuti ketukan", pola: [{ jenis: "kosong" }] },
  { nama: "Step touch", birama: 8, energi: 1, petunjuk: "Langkah ke samping, raih bola apinya", pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }] },
  { nama: "Verse", birama: 8, energi: 2, petunjuk: "Raih atas, lalu samping", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan"] }] },
  { nama: "Naik", birama: 4, energi: 2, petunjuk: "Tekuk lutut, sentuh yang bawah", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kananBawah"] }] },
  { nama: "Chorus", birama: 8, energi: 3, petunjuk: "Gas pol! Tangan ke atas!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan", "atas", "kiriBawah", "atas", "kananBawah"] }] },
  { nama: "Tahan", birama: 4, energi: 2, petunjuk: "Tahan posenya", pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 2 }, { jenis: "tanganAtas", birama: 2 }] }] },
  { nama: "Verse 2", birama: 8, energi: 2, petunjuk: "Samping, lalu tekuk lutut", pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananBawah", "kanan", "kiriBawah"] }] },
  { nama: "Chorus", birama: 8, energi: 3, petunjuk: "Gas pol! Tangan ke atas!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan", "atas", "kiriBawah", "atas", "kananBawah"] }] },
  { nama: "Kilat", birama: 4, energi: 3, petunjuk: "Kiri kanan secepat kilat!", pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "kanan"] }] },
  { nama: "Bridge", birama: 4, energi: 2, petunjuk: "Tarik napas, tahan posenya", pola: [{ jenis: "pose", urutan: [{ jenis: "tanganAtas", birama: 2 }, { jenis: "squat", birama: 2 }] }] },
  { nama: "Chorus akhir", birama: 8, energi: 3, petunjuk: "Terakhir, habiskan tenagamu!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }] },
  { nama: "Pendinginan", birama: 8, energi: 0, petunjuk: "Pelan-pelan, atur napas", pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }] },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Mantap!", pola: [{ jenis: "kosong" }] },
];

/** Lagu keempat: "Turbo Nyala", hard dance 150 BPM. Kick keras, bola api rapat. */
const TURBO_NYALA: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Siap-siap, mesin dipanaskan", pola: [{ jenis: "kosong" }] },
  { nama: "Start", birama: 8, energi: 1, petunjuk: "Raih kiri kanan", pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan", "kiriAtas", "kananAtas"] }] },
  { nama: "Akselerasi", birama: 8, energi: 2, petunjuk: "Makin laju, raih atas dan samping", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kanan", "kananAtas", "kiri"] }] },
  { nama: "Turbo", birama: 8, energi: 3, petunjuk: "Turbo! Jangan kasih kendor!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "atas", "kanan", "atas"] }] },
  { nama: "Pit stop", birama: 4, energi: 2, petunjuk: "Squat, tahan!", pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 4 }] }] },
  { nama: "Akselerasi 2", birama: 8, energi: 2, petunjuk: "Tekuk lutut, sentuh yang bawah", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas"] }] },
  { nama: "Turbo", birama: 8, energi: 3, petunjuk: "Turbo! Jangan kasih kendor!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananAtas", "kanan", "kiriAtas", "kiriBawah", "kananBawah", "atas", "atas"] }] },
  { nama: "Nitro", birama: 4, energi: 3, petunjuk: "Nitro! Atas, atas, atas!", pola: [{ jenis: "target", tiap: 1, mulaiKetuk: 4, urutan: ["kiriAtas", "kananAtas"] }] },
  { nama: "Pit stop", birama: 4, energi: 2, petunjuk: "Tangan ke atas, tahan!", pola: [{ jenis: "pose", urutan: [{ jenis: "tanganAtas", birama: 4 }] }] },
  { nama: "Garis finis", birama: 8, energi: 3, petunjuk: "Garis finis di depan, gas!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }] },
  { nama: "Pendinginan", birama: 8, energi: 0, petunjuk: "Pelan-pelan, atur napas", pola: [{ jenis: "target", tiap: 8, urutan: ["kiri", "kanan"] }] },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Mantap!", pola: [{ jenis: "kosong" }] },
];

/** Lagu kelima: "Kilat 174", drum and bass 174 BPM. Paling laju: bola api tiap 2 ketukan, tetap tanpa lompatan. */
const KILAT_174: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Dengarkan breakbeat-nya", pola: [{ jenis: "kosong" }] },
  { nama: "Masuk", birama: 8, energi: 1, petunjuk: "Raih kiri kanan, santai dulu", pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }] },
  { nama: "Roll", birama: 8, energi: 2, petunjuk: "Raih atas, lalu samping", pola: [{ jenis: "target", tiap: 4, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan"] }] },
  { nama: "Naik", birama: 8, energi: 2, petunjuk: "Makin rapat, siap-siap!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananAtas", "kanan", "kiriAtas"] }] },
  { nama: "Drop", birama: 8, energi: 3, petunjuk: "Kilat! Ikuti ketukannya!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan", "kiriBawah", "kananBawah", "atas", "atas"] }] },
  { nama: "Tahan", birama: 4, energi: 2, petunjuk: "Tahan posenya", pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 2 }, { jenis: "tanganAtas", birama: 2 }] }] },
  { nama: "Roll 2", birama: 8, energi: 2, petunjuk: "Tekuk lutut, sentuh yang bawah", pola: [{ jenis: "target", tiap: 4, urutan: ["kiriBawah", "kananBawah", "kiri", "kanan"] }] },
  { nama: "Drop", birama: 8, energi: 3, petunjuk: "Kilat! Ikuti ketukannya!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananAtas", "kanan", "kiriAtas", "kiriBawah", "kananBawah", "atas", "kiri"] }] },
  { nama: "Break", birama: 8, energi: 1, petunjuk: "Tarik napas, tahan posenya", pola: [{ jenis: "pose", urutan: [{ jenis: "tanganAtas", birama: 4 }, { jenis: "squat", birama: 4 }] }] },
  { nama: "Drop akhir", birama: 16, energi: 3, petunjuk: "Terakhir, habiskan tenagamu!", pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }] },
  { nama: "Pendinginan", birama: 8, energi: 0, petunjuk: "Pelan-pelan, atur napas", pola: [{ jenis: "target", tiap: 8, urutan: ["kiri", "kanan"] }] },
  { nama: "Selesai", birama: 4, energi: 0, petunjuk: "Mantap!", pola: [{ jenis: "kosong" }] },
];

type InfoLagu = { id: string; judul: string; gaya: string; bpm: number; tingkat: string; musik: ResepMusik };

function susun(info: InfoLagu, rencana: RencanaBagian[]): Lagu {
  const KETUK = 60 / info.bpm;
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
  return { ...info, gaya: `${info.gaya} · ${info.bpm} BPM`, ketuk: KETUK, bagian, target, pose, durasi: ketuk * KETUK };
}

/** Urut dari yang paling santai sampai yang paling laju. */
export const LAGU: Lagu[] = [
  susun({ id: "pop-nyala", judul: "Pop Nyala", gaya: "Pop ceria", bpm: 116, tingkat: "Santai", musik: { pola: "pop", akor: AM_F_C_G, bass: [45, 41, 48, 43], arp: "square" } }, POP_NYALA),
  susun({ id: "lari-api", judul: "Lari Api", gaya: "House", bpm: 128, tingkat: "Laju", musik: { pola: "house", akor: FSM_D_A_E, bass: [42, 38, 45, 40], arp: "sawtooth" } }, LARI_API),
  susun({ id: "gas-pol", judul: "Gas Pol", gaya: "Dance", bpm: 140, tingkat: "Ngebut", musik: { pola: "dance", akor: DM_BB_F_C, bass: [38, 34, 41, 36], arp: "square" } }, GAS_POL),
  susun({ id: "turbo-nyala", judul: "Turbo Nyala", gaya: "Hard dance", bpm: 150, tingkat: "Turbo", musik: { pola: "turbo", akor: EM_C_G_D, bass: [40, 36, 43, 38], arp: "sawtooth" } }, TURBO_NYALA),
  susun({ id: "kilat-174", judul: "Kilat 174", gaya: "Drum and bass", bpm: 174, tingkat: "Kilat", musik: { pola: "dnb", akor: GM_EB_BB_F, bass: [43, 39, 46, 41], arp: "triangle" } }, KILAT_174),
];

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
