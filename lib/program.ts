// Daftar gerakan dari docs/02 Gerakan dan Referensi.md

export type Gerakan = {
  nama: string;
  durasi: number; // detik
  istirahat: number; // detik setelah gerakan ini
  set?: number;
  /** Pemanasan di awal atau pendinginan di akhir. Kosong untuk latihan inti. */
  bagian?: "pemanasan" | "pendinginan";
  tip: string;
  lowImpact?: string; // versi tanpa lompat
};

export type ProgramId = "A" | "B" | "C" | "D" | "E";

export type Program = {
  id: ProgramId;
  judul: string;
  ringkas: string;
  menit: number;
  sumber: string;
  gerakan: Gerakan[];
};

const TIP: Record<string, string> = {
  "Crossbody mountain climber": "Lutut ke arah siku yang berlawanan, pinggul tetap rendah.",
  Corkscrew: "Putar pinggul ke kiri dan kanan dari posisi plank.",
  "Plank bunny hop": "Lompatkan kedua kaki ke samping, tangan tetap di lantai.",
  Burpee: "Turun, kaki ke belakang, kembali berdiri dan lompat.",
  "Plank jack": "Buka-tutup kaki seperti jumping jack dalam posisi plank.",
  "Jumping jack": "Tangan ke atas saat kaki terbuka.",
  "High knees": "Lutut setinggi pinggul, lengan ikut mengayun.",
  "Reverse lunge": "Langkah ke belakang, lutut depan di atas pergelangan kaki.",
  "Lateral + curtsy lunge (sisi 1)": "Langkah ke samping, lalu silang ke belakang.",
  "Lateral + curtsy lunge (sisi 2)": "Sisi satunya, tempo sama.",
  "In-and-out squat": "Lompat buka-tutup sambil tetap jongkok.",
  "Jumping lunge": "Ganti kaki di udara, mendarat pelan.",
  "Push-up + mountain climber": "Satu push-up, lalu dua langkah climber.",
  "Up-and-down plank": "Dari siku ke tangan, bergantian.",
  Heisman: "Lutut naik ke dada sambil bergeser ke samping.",
  "Skater jump": "Lompat ke samping dengan satu kaki, mendarat lembut.",
  "Triceps toe touch": "Dari posisi meja terbalik, tangan sentuh ujung kaki.",
  "Bicycle crunch": "Siku ke lutut berlawanan, pelan dan terkontrol.",
  "Spider-Man plank": "Lutut ke siku di sisi yang sama.",
  "Butt kicker": "Tumit menyentuh bokong, lari di tempat.",
  "Lunge tap": "Lunge ke belakang, tangan sentuh lantai.",
  "Snowboard jump squat": "Squat, lompat sambil putar setengah badan.",
  "Double hop burpee": "Burpee dengan dua lompatan kecil di bawah.",
  "Squat + oblique crunch": "Squat, berdiri, lutut ke siku samping.",
  "Push-up toe tap": "Push-up, lalu sentuh ujung kaki dengan tangan berlawanan.",
  Bicycle: "Kayuh kaki di udara, punggung bawah menempel lantai.",
  "Up and down + 2 jack": "Plank naik-turun, lalu dua plank jack.",
  "V-up + straight-leg crunch": "Tangan dan kaki bertemu di atas.",
  "Mountain climber": "Lutut bergantian ke dada, cepat.",
  "Side plank kick + tabletop kick (sisi 1)": "Tendang dari side plank, lalu dari posisi meja.",
  "Side plank kick + tabletop kick (sisi 2)": "Sisi satunya, tempo sama.",
  "Walking plank": "Plank bergeser ke samping, tangan dan kaki bersamaan.",
  "Squat + side hop": "Squat, lalu lompat kecil ke samping.",
  "Shuffle crunch": "Geser dua langkah, lalu crunch berdiri.",
  "In and out": "Duduk bersandar tangan, lutut masuk-keluar.",
  "Standing crunch": "Lutut naik ke siku berlawanan sambil berdiri.",
  "Lateral lunge + jump (sisi 1)": "Lunge ke samping, lalu lompat ke atas.",
  "Lateral lunge + jump (sisi 2)": "Sisi satunya, tempo sama.",
  "Plank shoulder tap": "Tangan sentuh bahu berlawanan, pinggul diam.",
  // Program C: kaki dan bokong
  "Bodyweight squat": "Kaki selebar bahu, dada tegak, turun sampai paha sejajar lantai.",
  "Glute bridge": "Berbaring, tumit dekat bokong, angkat pinggul lalu remas bokong di atas.",
  "Sumo squat": "Kaki lebar, ujung kaki menghadap keluar, turun pelan.",
  "Sumo squat pulse": "Posisi sumo squat rendah, naik turun kecil sambil rasakan paha dalam.",
  "Fire hydrant (sisi 1)": "Posisi merangkak, angkat lutut ke samping setinggi pinggul.",
  "Fire hydrant (sisi 2)": "Sisi satunya, tempo sama.",
  "Calf raise": "Berdiri, naik ke ujung jari kaki, turun pelan.",
  "Jump squat": "Squat, lalu lompat lurus ke atas dan mendarat lembut.",
  "Split squat (sisi 1)": "Satu kaki di depan, turunkan lutut belakang lurus ke bawah.",
  "Split squat (sisi 2)": "Ganti kaki depan, tempo sama.",
  "Glute bridge march": "Tahan pinggul di atas, angkat lutut bergantian.",
  "Curtsy lunge": "Silangkan satu kaki ke belakang seperti memberi hormat, bergantian.",
  "Side-lying leg raise (sisi 1)": "Berbaring miring, angkat kaki atas lurus, turunkan pelan.",
  "Side-lying leg raise (sisi 2)": "Sisi satunya, tempo sama.",
  "Squat pulse": "Tahan di posisi squat rendah, naik turun sedikit.",
  "Lateral lunge (sisi 1)": "Langkah lebar ke samping, dorong pinggul ke belakang.",
  "Lateral lunge (sisi 2)": "Sisi satunya, tempo sama.",
  "Glute bridge hold": "Tahan pinggul di atas, bokong tetap diremas.",
  "Single-leg calf raise": "Berdiri satu kaki, naik ke ujung jari, ganti kaki di tengah waktu.",
  "Squat hold": "Tahan posisi squat, berat badan di tumit.",
  // Program E: endurance
  "Plank hold": "Tahan posisi plank lurus dari bahu ke tumit, perut dikencangkan, napas teratur.",
  // Program D: lengan
  "Arm circles": "Rentangkan tangan, putar lingkaran kecil, ganti arah di tengah waktu.",
  "Push-up": "Badan lurus dari kepala ke tumit, dada turun hampir menyentuh lantai.",
  "Triceps dip di lantai": "Duduk, tangan di belakang pinggul, tekuk dan luruskan siku.",
  "Wide push-up": "Tangan lebih lebar dari bahu, siku membuka ke samping.",
  "Close-grip push-up": "Tangan rapat di bawah dada, siku menempel badan.",
  "Bear crawl": "Merangkak dengan lutut melayang, maju dan mundur pelan.",
  "Chest tap push-up": "Satu push-up, lalu tangan menyentuh dada bergantian.",
  "Kneeling shoulder tap": "Plank bertumpu lutut, sentuh bahu berlawanan bergantian.",
  "Side-lying biceps curl (sisi 1)": "Berbaring miring, tekan lantai dengan tangan bawah untuk mengangkat badan.",
  "Side-lying biceps curl (sisi 2)": "Sisi satunya, tempo sama.",
  "Push-up plus": "Push-up, lalu di atas dorong punggung atas sedikit ke atap.",
  "Push-up lutut": "Push-up dengan lutut di lantai, badan tetap lurus dari kepala ke lutut.",
  Inchworm: "Bungkuk, tangan berjalan maju sampai plank, lalu berjalan kembali dan berdiri.",
  "Pike-to-cobra push-up": "Dari pinggul tinggi, turun ke push-up, lalu angkat dada seperti kobra.",
  // Pemanasan dan pendinginan
  "March di tempat": "Jalan di tempat, lutut naik santai, lengan ikut mengayun.",
  "Step back + overhead reach": "Langkah mundur bergantian sambil kedua tangan meraih ke atas.",
  "Squat pelan": "Squat pelan dan dangkal dulu, makin dalam tiap ulangan.",
  "Step jack": "Jumping jack tanpa lompat: buka satu kaki ke samping bergantian.",
  "Hamstring stretch": "Duduk, satu kaki lurus, raih ujung kaki. Ganti kaki di tengah waktu.",
  "Quad stretch": "Berbaring miring, tarik tumit atas ke bokong. Ganti sisi di tengah waktu.",
  "Runner's stretch": "Lunge rendah, tangan di lantai, pinggul turun pelan. Ganti kaki di tengah waktu.",
  "Upper back stretch": "Satukan tangan di depan, dorong jauh, bulatkan punggung atas.",
};

/** Pemanasan 3 menit: naik pelan dari jalan di tempat sampai gerak seluruh badan, tanpa lompat. */
const PEMANASAN = ["March di tempat", "Arm circles", "Step back + overhead reach", "Squat pelan", "Inchworm", "Step jack"];
/** Pendinginan 2 menit: peregangan pelan untuk kaki, pinggul, dan punggung. */
const PENDINGINAN = ["Hamstring stretch", "Quad stretch", "Runner's stretch", "Upper back stretch"];

/** Bungkus latihan inti dengan pemanasan dan pendinginan. */
function lengkap(inti: Gerakan[]): Gerakan[] {
  const awal = PEMANASAN.map((nama, i) => ({
    ...g(nama, 30, i === PEMANASAN.length - 1 ? 10 : 3),
    bagian: "pemanasan" as const,
  }));
  const akhir = PENDINGINAN.map((nama, i) => ({
    ...g(nama, 30, i === PENDINGINAN.length - 1 ? 0 : 3),
    bagian: "pendinginan" as const,
    lowImpact: undefined,
  }));
  // Jeda 15 detik sebelum pendinginan, supaya napas turun dulu.
  const inti_ = inti.map((x, i) => (i === inti.length - 1 ? { ...x, istirahat: 15 } : x));
  return [...awal, ...inti_, ...akhir];
}

const LOW: Record<string, string> = {
  "Plank bunny hop": "Plank step-out",
  Burpee: "Burpee tanpa lompat",
  "Plank jack": "Plank step-jack",
  "Jumping jack": "Step jack",
  "High knees": "March di tempat",
  "In-and-out squat": "Step-out squat",
  "Jumping lunge": "Reverse lunge bergantian",
  "Skater jump": "Skater step",
  Heisman: "Knee drive ke samping",
  "Snowboard jump squat": "Squat + putar badan",
  "Double hop burpee": "Burpee tanpa lompat",
  "Butt kicker": "Butt kicker jalan",
  "Squat + side hop": "Squat + langkah samping",
  "Lateral lunge + jump (sisi 1)": "Lateral lunge (sisi 1)",
  "Lateral lunge + jump (sisi 2)": "Lateral lunge (sisi 2)",
  "Jump squat": "Bodyweight squat",
  // Untuk lengan: versi lebih ringan, bertumpu lutut.
  "Push-up": "Push-up lutut",
  "Wide push-up": "Push-up lutut",
  "Close-grip push-up": "Push-up lutut",
  "Chest tap push-up": "Push-up lutut",
  "Push-up plus": "Push-up lutut",
  "Plank shoulder tap": "Kneeling shoulder tap",
  "Bear crawl": "Kneeling shoulder tap",
  "Pike-to-cobra push-up": "Push-up lutut",
  "Mountain climber": "Plank step-out",
};

function g(nama: string, durasi = 30, istirahat = 5, set?: number): Gerakan {
  return { nama, durasi, istirahat, set, tip: TIP[nama] ?? "", lowImpact: LOW[nama] };
}

const setA = [
  ["Crossbody mountain climber", "Burpee", "High knees", "In-and-out squat", "Push-up + mountain climber", "Skater jump", "Spider-Man plank"],
  ["Corkscrew", "Plank jack", "Reverse lunge", "Jumping lunge", "Up-and-down plank", "Triceps toe touch", "Burpee"],
  ["Plank bunny hop", "Jumping jack", "Lateral + curtsy lunge (sisi 1)", "Lateral + curtsy lunge (sisi 2)", "Heisman", "Bicycle crunch", "High knees"],
];

export const PROGRAM_A: Program = {
  id: "A",
  judul: "Full Body",
  ringkas: "Warm-up, 3 sets of 7, cool-down",
  menit: 19,
  sumber: "https://youtu.be/2MoGxae-zyo",
  gerakan: lengkap(
    setA.flatMap((set, si) => set.map((nama, i) => g(nama, 30, i === set.length - 1 ? (si < 2 ? 15 : 0) : 8, si + 1))),
  ),
};

const listB: [string, number][] = [
  ["Butt kicker", 30], ["Lunge tap", 30], ["Snowboard jump squat", 30], ["High knees", 30],
  ["Double hop burpee", 30], ["Jumping jack", 30], ["Squat + oblique crunch", 60],
  ["Push-up toe tap", 30], ["Bicycle", 30], ["Up and down + 2 jack", 30],
  ["V-up + straight-leg crunch", 30], ["Mountain climber", 30],
  ["Side plank kick + tabletop kick (sisi 1)", 30], ["Side plank kick + tabletop kick (sisi 2)", 30],
  ["Walking plank", 30], ["Squat + oblique crunch", 30], ["Squat + side hop", 30],
  ["Shuffle crunch", 30], ["In and out", 30], ["Standing crunch", 30],
  ["Lateral lunge + jump (sisi 1)", 30], ["Lateral lunge + jump (sisi 2)", 30],
  ["Plank shoulder tap", 30], ["High knees", 30],
];

export const PROGRAM_B: Program = {
  id: "B",
  judul: "Fat Burn",
  ringkas: "Warm-up, 24 moves, cool-down",
  menit: 21,
  sumber: "https://youtu.be/CD6BCdFHogg",
  gerakan: lengkap(
    listB.map(([nama, d], i) => {
      const no = i + 1;
      const rest = no === 24 ? 0 : no === 7 || no === 15 ? 15 : 5;
      return g(nama, d, rest);
    }),
  ),
};

const setC = [
  ["Bodyweight squat", "Glute bridge", "Sumo squat", "Reverse lunge", "In-and-out squat", "Fire hydrant (sisi 1)", "Fire hydrant (sisi 2)", "Squat pulse", "Jump squat"],
  ["Split squat (sisi 1)", "Split squat (sisi 2)", "Glute bridge march", "Sumo squat", "Curtsy lunge", "Squat + oblique crunch", "Calf raise", "Squat + side hop", "Squat hold"],
  ["Bodyweight squat", "Lateral lunge (sisi 1)", "Lateral lunge (sisi 2)", "Sumo squat pulse", "Glute bridge hold", "Snowboard jump squat", "Single-leg calf raise", "Jump squat", "Squat hold"],
];

export const PROGRAM_C: Program = {
  id: "C",
  judul: "Legs & Glutes",
  ringkas: "Warm-up, 3 sets of 9 (45s, fokus squat), cool-down",
  menit: 30,
  sumber: "",
  gerakan: lengkap(
    setC.flatMap((set, si) => set.map((nama, i) => g(nama, 45, i === set.length - 1 ? (si < 2 ? 15 : 0) : 8, si + 1))),
  ),
};

const setD = [
  ["Inchworm", "Push-up", "Triceps dip di lantai", "Plank shoulder tap", "Wide push-up", "Up-and-down plank"],
  ["Close-grip push-up", "Triceps dip di lantai", "Bear crawl", "Chest tap push-up", "Kneeling shoulder tap", "Pike-to-cobra push-up"],
  ["Mountain climber", "Push-up plus", "Triceps dip di lantai", "Plank shoulder tap", "Wide push-up", "Push-up lutut"],
];

export const PROGRAM_D: Program = {
  id: "D",
  judul: "Arms",
  ringkas: "Warm-up, 3 sets of 6, cool-down",
  menit: 17,
  sumber: "",
  gerakan: lengkap(
    setD.flatMap((set, si) => set.map((nama, i) => g(nama, 30, i === set.length - 1 ? (si < 2 ? 15 : 0) : 8, si + 1))),
  ),
};

const setE = [
  ["Jumping jack", "High knees", "Mountain climber", "Bodyweight squat", "Plank hold", "Butt kicker", "Reverse lunge", "Burpee"],
  ["Skater jump", "Plank jack", "Squat hold", "Bear crawl", "Heisman", "Bicycle crunch", "Up-and-down plank", "In-and-out squat"],
  ["High knees", "Crossbody mountain climber", "Sumo squat", "Plank shoulder tap", "Jumping jack", "Glute bridge hold", "Burpee", "Plank hold"],
];

export const PROGRAM_E: Program = {
  id: "E",
  judul: "Endurance",
  ringkas: "Warm-up, 3 sets of 8 (45s/5s, stamina penuh), cool-down",
  menit: 26,
  sumber: "",
  gerakan: lengkap(
    setE.flatMap((set, si) => set.map((nama, i) => g(nama, 45, i === set.length - 1 ? (si < 2 ? 15 : 0) : 5, si + 1))),
  ),
};

export const PROGRAMS: Record<ProgramId, Program> = { A: PROGRAM_A, B: PROGRAM_B, C: PROGRAM_C, D: PROGRAM_D, E: PROGRAM_E };
export const ID_PROGRAM: ProgramId[] = ["A", "B", "C", "D", "E"];

/** Program yang membebani kaki/kardio. Program D (lengan) diselipkan di antaranya. */
const PROGRAM_KAKI: ProgramId[] = ["A", "B", "C", "E"];
const URUT_SENIN = [1, 2, 3, 4, 5, 6, 0];
const SENIN_PERTAMA = Date.UTC(2026, 0, 5); // Senin, 5 Januari 2026: minggu ke-0

/** Minggu ke berapa (dihitung dari Senin) untuk tanggal kalender ini. Pakai tanggal saja, bebas zona waktu. */
function mingguKe(tahun: number, bulan: number, tanggal: number) {
  const hari = Date.UTC(tahun, bulan, tanggal);
  const senin = hari - ((new Date(hari).getUTCDay() + 6) % 7) * 86400000;
  return Math.floor((senin - SENIN_PERTAMA) / (7 * 86400000));
}

/**
 * Rencana latihan per hari. Di hari jadwal, urut dari Senin: hari kaki, Program D, hari kaki, Program D, dan seterusnya.
 * Program kaki (A, B, C) bergiliran, dan urutannya bergeser satu tiap minggu supaya tidak monoton.
 * Contoh jadwal Sen, Sel, Rab, Jum, Sab: minggu ini A, D, B, D, C; minggu depan B, D, C, D, A.
 * Hari di luar jadwal (rest day) mengembalikan null.
 */
export function programHari(jadwal: number[], tahun: number, bulan: number, tanggal: number): ProgramId | null {
  const hari = new Date(Date.UTC(tahun, bulan, tanggal)).getUTCDay();
  const urut = URUT_SENIN.filter((h) => jadwal.includes(h));
  const ke = urut.indexOf(hari);
  if (ke < 0) return null;
  if (ke % 2 === 1) return "D";
  const w = mingguKe(tahun, bulan, tanggal);
  const n = PROGRAM_KAKI.length;
  return PROGRAM_KAKI[(((w + ke / 2) % n) + n) % n];
}

/** programHari untuk objek Date, memakai tanggal lokal perangkat. */
export function programTanggal(jadwal: number[], d: Date) {
  return programHari(jadwal, d.getFullYear(), d.getMonth(), d.getDate());
}

/** Batas sesi sah per hari. Server menolak sesi ketiga (migrasi 0009). */
export const MAKS_SESI_SEHARI = 2;

/**
 * Saran untuk sesi kedua di hari yang sama: ganti bagian tubuh.
 * Sesi pertama kaki (A, B, C): Program D. Sesi pertama D: program kaki terdekat di rencana, mulai hari ini.
 */
export function programKedua(pertama: ProgramId, jadwal: number[], hariIni: Date): ProgramId {
  if (pertama !== "D") return "D";
  for (let i = 0; i < 14; i++) {
    const d = new Date(hariIni);
    d.setDate(d.getDate() + i);
    const id = programTanggal(jadwal, d);
    if (id && id !== "D") return id;
  }
  return "A";
}

export type Intensitas = {
  level: number;
  nama: string;
  minStreak: number;
  /** Tambahan detik pada tiap gerakan inti (warm-up & cool-down tidak berubah). */
  tambahDetik: number;
  /** Pengurangan detik pada istirahat antar gerakan (minimal 5 detik). */
  kurangIstirahat: number;
  /** Durasi jeda antar set (detik). */
  jedaSet: number;
  ringkas: string;
};

/**
 * Progressive overload otomatis mengikuti streak: makin tinggi streak, gerakan inti makin lama
 * dan jeda makin rapat. Warm-up & cool-down tetap standar demi keamanan sendi.
 */
export const TINGKAT_INTENSITAS: Intensitas[] = [
  { level: 1, nama: "Dasar", minStreak: 0, tambahDetik: 0, kurangIstirahat: 0, jedaSet: 15, ringkas: "30 dtk/gerakan · tempo awal" },
  { level: 2, nama: "Naik Tempo", minStreak: 7, tambahDetik: 5, kurangIstirahat: 1, jedaSet: 15, ringkas: "+5 dtk/gerakan · jeda lebih rapat" },
  { level: 3, nama: "Membara", minStreak: 14, tambahDetik: 10, kurangIstirahat: 2, jedaSet: 15, ringkas: "+10 dtk/gerakan · tempo tinggi" },
  { level: 4, nama: "Tantangan", minStreak: 30, tambahDetik: 15, kurangIstirahat: 3, jedaSet: 15, ringkas: "+15 dtk/gerakan · stamina penuh" },
  { level: 5, nama: "Api Juara", minStreak: 60, tambahDetik: 20, kurangIstirahat: 3, jedaSet: 12, ringkas: "+20 dtk/gerakan · level puncak" },
];

export function intensitasStreak(streak: number): Intensitas {
  const s = Math.max(0, Math.floor(streak));
  let hasil = TINGKAT_INTENSITAS[0];
  for (const t of TINGKAT_INTENSITAS) {
    if (s >= t.minStreak) hasil = t;
  }
  return hasil;
}

export function intensitasBerikutnya(streak: number): Intensitas | null {
  const s = Math.max(0, Math.floor(streak));
  return TINGKAT_INTENSITAS.find((t) => t.minStreak > s) ?? null;
}

export function getProgram(id?: string): Program {
  return PROGRAMS[id as ProgramId] ?? PROGRAM_A;
}

/** Menghasilkan salinan program dengan durasi & jeda gerakan inti yang disesuaikan level streak. */
export function programDenganStreak(id: string | undefined, streak: number): Program {
  const dasar = getProgram(id);
  const lv = intensitasStreak(streak);
  if (lv.level === 1) return dasar;
  const gerakan = dasar.gerakan.map((gr) => {
    if (gr.bagian) return gr;
    const durasi = Math.min(60, gr.durasi + lv.tambahDetik);
    const istirahat =
      gr.istirahat === 0
        ? 0
        : gr.istirahat >= 15
          ? lv.jedaSet
          : Math.max(5, gr.istirahat - lv.kurangIstirahat);
    return { ...gr, durasi, istirahat };
  });
  const totalDetik = gerakan.reduce((acc, gr) => acc + gr.durasi + gr.istirahat, 0);
  return { ...dasar, gerakan, menit: Math.round(totalDetik / 60) };
}
