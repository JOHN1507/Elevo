// Nyala Beat: game dance cardio dengan kamera (prototipe).
// Isi file ini murni data dan hitungan, tanpa kamera atau audio, supaya mudah diuji.

// Tiap lagu punya BPM, karakter musik, melodi, warna panggung, dan pola gerak sendiri.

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
 * Tiap gaya punya progresi akor, melodi utama (16 langkah per birama, diulang tiap 2 birama),
 * instrumen, dan pola ritme yang benar-benar berbeda — bukan sekadar menaikkan BPM.
 */
export type PolaMusik = "pop" | "latin" | "funk" | "chiptune" | "dnb";

export type ResepMusik = {
  pola: PolaMusik;
  /** Nada MIDI akor, satu akor per birama, berulang (4 birama). */
  akor: number[][];
  /** Nada dasar bass per birama, berulang (4 birama). */
  bass: number[];
  /** Melodi utama per langkah 1/16 (32 langkah = 2 birama). 0 = diam. */
  melodi: number[];
  /** Melodi versi chorus/drop yang lebih ramai (32 langkah = 2 birama). 0 = diam. */
  melodiRamai: number[];
  /** Warna gelombang arpeggio / lead pendukung. */
  arp: OscillatorType;
};

export type Lagu = {
  id: string;
  judul: string;
  genre: string;
  gaya: string;
  karakter: string;
  gerak: string;
  warna: string;
  warnaMuda: string;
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

// ============================================================================
// 1. POP NYALA — Synth Pop ceria (116 BPM), ~3:43 (108 birama), C - G - Am - F
// ============================================================================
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
    nama: "Verse 1",
    birama: 8,
    energi: 2,
    petunjuk: "Raih atas, lalu samping",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan"] }],
  },
  {
    nama: "Naik",
    birama: 8,
    energi: 2,
    petunjuk: "Tekuk lutut, sentuh bawah lalu naik",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananBawah", "kiri", "kanan", "kiriAtas", "kananAtas", "atas", "atas"] }],
  },
  {
    nama: "Chorus 1",
    birama: 12,
    energi: 3,
    petunjuk: "Tangan ke atas, ikut ramai!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriAtas", "kananAtas", "kiri", "kanan", "kiri", "atas"] }],
  },
  {
    nama: "Tahan 1",
    birama: 6,
    energi: 2,
    petunjuk: "Atur napas, tahan posenya",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "squat", birama: 3 },
          { jenis: "tanganAtas", birama: 3 },
        ],
      },
    ],
  },
  {
    nama: "Verse 2",
    birama: 10,
    energi: 2,
    petunjuk: "Samping lalu tekuk lutut bergantian",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "kananBawah", "kanan", "kiriBawah", "kiriAtas", "kananAtas", "kiri", "kanan"] }],
  },
  {
    nama: "Chorus 2",
    birama: 12,
    energi: 3,
    petunjuk: "Makin panas! Raih atas dan bawah!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Burnout",
    birama: 10,
    energi: 3,
    petunjuk: "Bakar kalori! Jangan berhenti gerak!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas", "kiri", "kanan", "kiriBawah", "atas"] }],
  },
  {
    nama: "Bridge",
    birama: 6,
    energi: 2,
    petunjuk: "Squat dalam, lalu angkat tangan tinggi",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "squat", birama: 3 },
          { jenis: "tanganAtas", birama: 3 },
        ],
      },
    ],
  },
  {
    nama: "Chorus akhir",
    birama: 14,
    energi: 3,
    petunjuk: "Putaran terakhir, habiskan tenagamu!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Pendinginan",
    birama: 8,
    energi: 0,
    petunjuk: "Pelan-pelan, atur napas",
    pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }],
  },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Mantap, keringat keluar!", pola: [{ jenis: "kosong" }] },
];

// ============================================================================
// 2. SAMBA PAGI — Latin Tropis (108 BPM), ~3:46 (102 birama), dembow & marimba
// ============================================================================
const SAMBA_PAGI: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Ayunkan bahu, rasakan irama latinnya", pola: [{ jenis: "kosong" }] },
  {
    nama: "Ayun tropis",
    birama: 8,
    energi: 1,
    petunjuk: "Raih menyilang kiri ke kanan",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananAtas", "kanan", "kiriAtas"] }],
  },
  {
    nama: "Groove 1",
    birama: 10,
    energi: 2,
    petunjuk: "Bawah lalu naik menyilang",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas", "kiri", "kanan", "kiriAtas", "kananAtas"] }],
  },
  {
    nama: "Tahan squat",
    birama: 4,
    energi: 2,
    petunjuk: "Turun pelan, tahan squat-nya",
    pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 4 }] }],
  },
  {
    nama: "Karnaval 1",
    birama: 12,
    energi: 3,
    petunjuk: "Karnaval! Silang atas bawah bergantian",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananAtas", "kanan", "kiri", "kananBawah", "kiriAtas", "atas", "atas"] }],
  },
  {
    nama: "Jeda tropis",
    birama: 4,
    energi: 1,
    petunjuk: "Angkat tangan, tarik napas",
    pola: [{ jenis: "pose", urutan: [{ jenis: "tanganAtas", birama: 4 }] }],
  },
  {
    nama: "Groove 2",
    birama: 10,
    energi: 2,
    petunjuk: "Putar badan ringan, sentuh samping dan bawah",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "kiriBawah", "kanan", "kananBawah", "kiriAtas", "kanan", "kananAtas", "kiri"] }],
  },
  {
    nama: "Karnaval 2",
    birama: 12,
    energi: 3,
    petunjuk: "Makin kencang! Goyang pinggul dan raih tinggi!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananBawah", "kananAtas", "kiriBawah", "kiri", "kanan", "atas", "kananAtas"] }],
  },
  {
    nama: "Squat burn",
    birama: 8,
    energi: 3,
    petunjuk: "Rendah lalu tinggi terus-terusan!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananBawah", "atas", "atas", "kananBawah", "kiriBawah", "kiriAtas", "kananAtas"] }],
  },
  {
    nama: "Tahan akhir",
    birama: 6,
    energi: 2,
    petunjuk: "Tahan squat lalu rentangkan ke atas",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "squat", birama: 3 },
          { jenis: "tanganAtas", birama: 3 },
        ],
      },
    ],
  },
  {
    nama: "Karnaval akhir",
    birama: 14,
    energi: 3,
    petunjuk: "Pesta terakhir, jangan berhenti goyang!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananBawah", "kananAtas", "kiriBawah", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Pendinginan",
    birama: 8,
    energi: 0,
    petunjuk: "Melambat, ayun santai",
    pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }],
  },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Segar dan berkeringat!", pola: [{ jenis: "kosong" }] },
];

// ============================================================================
// 3. DISKO FUNK — Nu-Disco Funk (122 BPM), ~3:48 (116 birama), bass funky & stabs
// ============================================================================
const DISKO_FUNK: RencanaBagian[] = [
  { nama: "Intro", birama: 4, energi: 1, petunjuk: "Ketuk kaki, masuk ke groove disko", pola: [{ jenis: "kosong" }] },
  {
    nama: "Lantai dansa",
    birama: 8,
    energi: 1,
    petunjuk: "Tunjuk ke atas kiri kanan seperti disko",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananBawah", "kananAtas", "kiriBawah"] }],
  },
  {
    nama: "Funk groove 1",
    birama: 10,
    energi: 2,
    petunjuk: "Kombinasi samping dan puncak atas",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "atas", "kanan", "atas", "kiriBawah", "kananAtas", "kananBawah", "kiriAtas"] }],
  },
  {
    nama: "Disco fever 1",
    birama: 12,
    energi: 3,
    petunjuk: "Lampu sorot nyala! Raih diagonal cepat",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananAtas", "kiriBawah", "kananAtas", "kananBawah", "kiriAtas", "atas", "atas"] }],
  },
  {
    nama: "Pose bintang 1",
    birama: 6,
    energi: 2,
    petunjuk: "Tahan gaya bintang disko!",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "tanganAtas", birama: 3 },
          { jenis: "squat", birama: 3 },
        ],
      },
    ],
  },
  {
    nama: "Funk break",
    birama: 12,
    energi: 2,
    petunjuk: "Mainkan bass-nya, rendah lalu tinggi",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananBawah", "kiriAtas", "kananAtas", "kiri", "kanan", "atas", "kiriBawah"] }],
  },
  {
    nama: "Disco fever 2",
    birama: 14,
    energi: 3,
    petunjuk: "Cowbell masuk! Tangan jangan turun!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "atas", "kananAtas", "atas", "kiriBawah", "kananBawah", "kiri", "kanan"] }],
  },
  {
    nama: "Boogie sprint",
    birama: 12,
    energi: 3,
    petunjuk: "Sprint lantai dansa, kiri kanan rapat!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "kanan", "kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "atas", "atas"] }],
  },
  {
    nama: "Pose bintang 2",
    birama: 6,
    energi: 2,
    petunjuk: "Tahan squat lalu angkat tangan tinggi!",
    pola: [
      {
        jenis: "pose",
        urutan: [
          { jenis: "squat", birama: 3 },
          { jenis: "tanganAtas", birama: 3 },
        ],
      },
    ],
  },
  {
    nama: "Disco finale",
    birama: 22,
    energi: 3,
    petunjuk: "Finale panjang! Habiskan semua energimu!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas", "kiriAtas", "atas", "kananAtas", "atas"] }],
  },
  {
    nama: "Pendinginan",
    birama: 8,
    energi: 0,
    petunjuk: "Pelan-pelan, turunkan bahu",
    pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }],
  },
  { nama: "Selesai", birama: 2, energi: 0, petunjuk: "Keren abis!", pola: [{ jenis: "kosong" }] },
];

// ============================================================================
// 4. RETRO 8-BIT — Chiptune Arkade (136 BPM), ~3:52 (132 birama), kombo tangga
// ============================================================================
const RETRO_8BIT: RencanaBagian[] = [
  { nama: "Start", birama: 4, energi: 1, petunjuk: "Siap masuk arena arkade!", pola: [{ jenis: "kosong" }] },
  {
    nama: "Level 1",
    birama: 10,
    energi: 1,
    petunjuk: "Pola kiri, tengah, kanan",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "atas", "kanan", "atas"] }],
  },
  {
    nama: "Naik tangga 1",
    birama: 12,
    energi: 2,
    petunjuk: "Naik dari bawah ke atas seperti tangga",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kiri", "kiriAtas", "atas", "kananAtas", "kanan", "kananBawah", "atas"] }],
  },
  {
    nama: "Boss stage 1",
    birama: 14,
    energi: 3,
    petunjuk: "Boss pertama! Sapu semua arah!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan", "kiriBawah", "kananBawah", "atas", "atas"] }],
  },
  {
    nama: "Power up 1",
    birama: 6,
    energi: 2,
    petunjuk: "Isi tenaga! Tahan posenya",
    pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 3 }, { jenis: "tanganAtas", birama: 3 }] }],
  },
  {
    nama: "Level 2",
    birama: 12,
    energi: 2,
    petunjuk: "Kumpulkan koin di atas dan bawah",
    pola: [{ jenis: "target", tiap: 2, urutan: ["atas", "kiriBawah", "atas", "kananBawah", "kiri", "kanan", "kiriAtas", "kananAtas"] }],
  },
  {
    nama: "Kombo kilat",
    birama: 10,
    energi: 3,
    petunjuk: "Kombo kiri kanan super rapat!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiri", "kanan", "kiriAtas", "kananAtas", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Naik tangga 2",
    birama: 12,
    energi: 2,
    petunjuk: "Tekuk lutut lalu lompatkan tangan ke atas",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kananBawah", "kiri", "kanan", "kiriAtas", "kananAtas", "atas", "atas"] }],
  },
  {
    nama: "Boss stage 2",
    birama: 16,
    energi: 3,
    petunjuk: "Boss kedua! Jangan kasih kendor!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Power up 2",
    birama: 6,
    energi: 2,
    petunjuk: "Charge energi buat ronde terakhir!",
    pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 3 }, { jenis: "tanganAtas", birama: 3 }] }],
  },
  {
    nama: "Final boss",
    birama: 20,
    energi: 3,
    petunjuk: "Final boss! Kejar skor tertinggi!",
    pola: [{ jenis: "target", tiap: 1, urutan: ["kiriBawah", "kiriAtas", "kananBawah", "kananAtas", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Victory",
    birama: 8,
    energi: 0,
    petunjuk: "Menang! Tarik napas pelan",
    pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan"] }],
  },
  { nama: "Clear!", birama: 2, energi: 0, petunjuk: "High score!", pola: [{ jenis: "kosong" }] },
];

// ============================================================================
// 5. KILAT 168 — Liquid Drum & Bass (168 BPM), ~3:54 (164 birama), breakbeat
// ============================================================================
const KILAT_168: RencanaBagian[] = [
  { nama: "Intro", birama: 6, energi: 1, petunjuk: "Dengarkan breakbeat dan melodi melayangnya", pola: [{ jenis: "kosong" }] },
  {
    nama: "Masuk",
    birama: 12,
    energi: 1,
    petunjuk: "Raih kiri kanan, atur ritme dulu",
    pola: [{ jenis: "target", tiap: 4, urutan: ["kiri", "kanan", "kiriAtas", "kananAtas"] }],
  },
  {
    nama: "Liquid roll 1",
    birama: 16,
    energi: 2,
    petunjuk: "Mengalir dari samping ke atas",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kiriAtas", "atas", "kananAtas", "kanan", "atas"] }],
  },
  {
    nama: "Drop 1",
    birama: 20,
    energi: 3,
    petunjuk: "Kilat! Ikuti ketukan breakbeat!",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiri", "kanan", "kiriBawah", "kananBawah", "atas", "atas"] }],
  },
  {
    nama: "Tahan 1",
    birama: 8,
    energi: 2,
    petunjuk: "Jeda cepat, tahan squat lalu angkat tangan",
    pola: [{ jenis: "pose", urutan: [{ jenis: "squat", birama: 4 }, { jenis: "tanganAtas", birama: 4 }] }],
  },
  {
    nama: "Liquid roll 2",
    birama: 16,
    energi: 2,
    petunjuk: "Rendah lalu tinggi, tetap stabil",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kananAtas", "kananBawah", "kiriAtas", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Drop 2",
    birama: 22,
    energi: 3,
    petunjuk: "Gas terus! Keringat mulai deras!",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiri", "kananAtas", "kanan", "kiriAtas", "kiriBawah", "kananBawah", "atas", "kiri"] }],
  },
  {
    nama: "Overdrive",
    birama: 16,
    energi: 3,
    petunjuk: "Overdrive! Atas bawah tanpa henti!",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriBawah", "kananBawah", "kiriAtas", "kananAtas", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Break",
    birama: 8,
    energi: 1,
    petunjuk: "Tarik napas dalam, tahan posenya",
    pola: [{ jenis: "pose", urutan: [{ jenis: "tanganAtas", birama: 4 }, { jenis: "squat", birama: 4 }] }],
  },
  {
    nama: "Drop akhir",
    birama: 26,
    energi: 3,
    petunjuk: "Sprint terakhir, tetap tanpa lompatan!",
    pola: [{ jenis: "target", tiap: 2, urutan: ["kiriAtas", "kananAtas", "kiriBawah", "kananBawah", "kiri", "kanan", "atas", "atas"] }],
  },
  {
    nama: "Pendinginan",
    birama: 10,
    energi: 0,
    petunjuk: "Pelan-pelan, atur napas",
    pola: [{ jenis: "target", tiap: 8, urutan: ["kiri", "kanan"] }],
  },
  { nama: "Selesai", birama: 4, energi: 0, petunjuk: "Luar biasa, cardio tuntas!", pola: [{ jenis: "kosong" }] },
];

// ============================================================================
// Progresi akor & melodi yang berbeda-beda tiap genre (MIDI: 60 = C4)
// ============================================================================

// 1. Pop Nyala: C - G - Am - F (cerah & catchy)
const AKOR_POP = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
const MELODI_POP = [
  72, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0,
  74, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0,
];
const MELODI_POP_RAMAI = [
  76, 0, 79, 76, 81, 0, 79, 0, 76, 74, 72, 0, 74, 0, 76, 0,
  79, 0, 81, 79, 84, 0, 81, 0, 79, 76, 74, 0, 72, 0, 0, 0,
];

// 2. Samba Pagi: Dm7 - G7 - Cmaj7 - A7 (hangat tropis latin)
const AKOR_LATIN = [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]];
const MELODI_LATIN = [
  74, 0, 0, 77, 0, 0, 81, 0, 79, 0, 77, 0, 74, 0, 0, 0,
  76, 0, 0, 79, 0, 0, 81, 0, 79, 0, 76, 0, 73, 0, 0, 0,
];
const MELODI_LATIN_RAMAI = [
  74, 0, 77, 81, 0, 79, 77, 0, 74, 0, 77, 0, 79, 81, 79, 0,
  76, 0, 79, 83, 0, 81, 79, 0, 76, 0, 73, 0, 76, 79, 76, 0,
];

// 3. Disko Funk: Em7 - A7 - Cmaj7 - B7 (groovy & funky)
const AKOR_FUNK = [[52, 55, 59, 62], [57, 61, 64, 67], [48, 52, 55, 59], [59, 63, 66, 69]];
const MELODI_FUNK = [
  76, 0, 0, 79, 0, 76, 0, 0, 74, 0, 76, 0, 79, 0, 83, 0,
  81, 0, 0, 79, 0, 76, 0, 0, 79, 0, 78, 0, 75, 0, 0, 0,
];
const MELODI_FUNK_RAMAI = [
  76, 79, 0, 83, 0, 81, 79, 0, 76, 0, 79, 81, 83, 0, 86, 0,
  83, 81, 0, 79, 0, 76, 74, 0, 76, 79, 78, 0, 75, 0, 79, 0,
];

// 4. Retro 8-Bit: F - G - Em - Am (heroik gaya game arkade)
const AKOR_CHIP = [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]];
const MELODI_CHIP = [
  77, 0, 81, 0, 84, 0, 81, 79, 77, 0, 79, 0, 83, 0, 0, 0,
  76, 0, 79, 0, 83, 0, 79, 76, 81, 0, 84, 0, 88, 0, 0, 0,
];
const MELODI_CHIP_RAMAI = [
  77, 81, 84, 81, 86, 0, 84, 0, 83, 79, 83, 86, 84, 0, 79, 0,
  76, 79, 83, 79, 84, 0, 81, 0, 81, 84, 88, 84, 86, 0, 84, 0,
];

// 5. Kilat 168: Fm9 - DbMaj7 - AbMaj7 - Eb (liquid DnB melayang & cepat)
const AKOR_DNB = [[53, 56, 60, 63], [49, 53, 56, 60], [56, 60, 63, 67], [51, 55, 58, 63]];
const MELODI_DNB = [
  80, 0, 0, 0, 79, 0, 77, 0, 75, 0, 0, 0, 77, 0, 0, 0,
  80, 0, 0, 0, 82, 0, 84, 0, 79, 0, 0, 0, 75, 0, 0, 0,
];
const MELODI_DNB_RAMAI = [
  84, 0, 82, 0, 80, 0, 79, 0, 77, 0, 80, 0, 82, 0, 79, 0,
  80, 0, 84, 0, 87, 0, 84, 0, 82, 0, 79, 0, 75, 0, 77, 0,
];

type InfoLagu = {
  id: string;
  judul: string;
  genre: string;
  karakter: string;
  gerak: string;
  warna: string;
  warnaMuda: string;
  bpm: number;
  tingkat: string;
  musik: ResepMusik;
};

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
  return {
    ...info,
    gaya: `${info.genre} · ${info.bpm} BPM`,
    ketuk: KETUK,
    bagian,
    target,
    pose,
    durasi: ketuk * KETUK,
  };
}

/** Lima lagu dengan genre, instrumen, melodi, warna panggung, dan gaya gerak yang berbeda. */
export const LAGU: Lagu[] = [
  susun(
    {
      id: "pop-nyala",
      judul: "Pop Nyala",
      genre: "Synth Pop",
      karakter: "Melodi synth ceria, ketukan ringan",
      gerak: "Step touch & raih seimbang",
      warna: "#f2a20c",
      warnaMuda: "#ffd36b",
      bpm: 116,
      tingkat: "Santai",
      musik: { pola: "pop", akor: AKOR_POP, bass: [48, 43, 45, 41], melodi: MELODI_POP, melodiRamai: MELODI_POP_RAMAI, arp: "triangle" },
    },
    POP_NYALA,
  ),
  susun(
    {
      id: "samba-pagi",
      judul: "Samba Pagi",
      genre: "Latin Tropis",
      karakter: "Marimba kayu, shaker, ritme dembow",
      gerak: "Ayun bahu & raih silang",
      warna: "#f0643b",
      warnaMuda: "#ffb08f",
      bpm: 108,
      tingkat: "Groovy",
      musik: { pola: "latin", akor: AKOR_LATIN, bass: [38, 43, 36, 45], melodi: MELODI_LATIN, melodiRamai: MELODI_LATIN_RAMAI, arp: "sine" },
    },
    SAMBA_PAGI,
  ),
  susun(
    {
      id: "disko-funk",
      judul: "Disko Funk",
      genre: "Nu-Disco",
      karakter: "Bass funk memantul, akor staccato, cowbell",
      gerak: "Diagonal disko & pose atas",
      warna: "#d9468f",
      warnaMuda: "#ff99cc",
      bpm: 122,
      tingkat: "Asyik",
      musik: { pola: "funk", akor: AKOR_FUNK, bass: [40, 45, 36, 47], melodi: MELODI_FUNK, melodiRamai: MELODI_FUNK_RAMAI, arp: "sawtooth" },
    },
    DISKO_FUNK,
  ),
  susun(
    {
      id: "retro-8bit",
      judul: "Retro 8-Bit",
      genre: "Chiptune Arkade",
      karakter: "Synth 8-bit lincah, arpeggio game klasik",
      gerak: "Pola tangga & kombo cepat",
      warna: "#2b9df4",
      warnaMuda: "#8fd4ff",
      bpm: 136,
      tingkat: "Lincah",
      musik: { pola: "chiptune", akor: AKOR_CHIP, bass: [41, 43, 40, 45], melodi: MELODI_CHIP, melodiRamai: MELODI_CHIP_RAMAI, arp: "square" },
    },
    RETRO_8BIT,
  ),
  susun(
    {
      id: "kilat-168",
      judul: "Kilat 168",
      genre: "Liquid DnB",
      karakter: "Breakbeat rapat, sub-bass dalam, pad melayang",
      gerak: "Sprint kardio tanpa lompatan",
      warna: "#8b5cf6",
      warnaMuda: "#c9b3ff",
      bpm: 168,
      tingkat: "Kilat",
      musik: { pola: "dnb", akor: AKOR_DNB, bass: [41, 37, 44, 39], melodi: MELODI_DNB, melodiRamai: MELODI_DNB_RAMAI, arp: "sine" },
    },
    KILAT_168,
  ),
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
