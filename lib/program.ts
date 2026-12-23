// Daftar gerakan dari docs/02 Gerakan dan Referensi.md

export type Gerakan = {
  nama: string;
  durasi: number; // detik
  istirahat: number; // detik setelah gerakan ini
  set?: number;
  tip: string;
  lowImpact?: string; // versi tanpa lompat
};

export type ProgramId = "A" | "B" | "C" | "D";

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
};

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
  ringkas: "3 set, 7 gerakan per set",
  menit: 13,
  sumber: "https://youtu.be/2MoGxae-zyo",
  gerakan: setA.flatMap((set, si) =>
    set.map((nama, i) => g(nama, 30, i === set.length - 1 ? (si < 2 ? 15 : 0) : 8, si + 1)),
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
  ringkas: "24 gerakan, tanpa set",
  menit: 15,
  sumber: "https://youtu.be/CD6BCdFHogg",
  gerakan: listB.map(([nama, d], i) => {
    const no = i + 1;
    const rest = no === 24 ? 0 : no === 7 || no === 15 ? 15 : 5;
    return g(nama, d, rest);
  }),
};

const setC = [
  ["Bodyweight squat", "Glute bridge", "Reverse lunge", "Sumo squat", "Fire hydrant (sisi 1)", "Fire hydrant (sisi 2)", "Calf raise", "Jump squat"],
  ["Split squat (sisi 1)", "Split squat (sisi 2)", "Glute bridge march", "Curtsy lunge", "Side-lying leg raise (sisi 1)", "Side-lying leg raise (sisi 2)", "Squat pulse", "Skater jump"],
  ["Lateral lunge (sisi 1)", "Lateral lunge (sisi 2)", "Glute bridge hold", "Jump squat", "Single-leg calf raise", "Sumo squat", "Glute bridge march", "Squat hold"],
];

export const PROGRAM_C: Program = {
  id: "C",
  judul: "Kaki dan Bokong",
  ringkas: "3 set, 8 gerakan per set",
  menit: 15,
  sumber: "",
  gerakan: setC.flatMap((set, si) =>
    set.map((nama, i) => g(nama, 30, i === set.length - 1 ? (si < 2 ? 15 : 0) : 8, si + 1)),
  ),
};

const setD = [
  ["Arm circles", "Push-up", "Triceps dip di lantai", "Plank shoulder tap", "Wide push-up", "Up-and-down plank"],
  ["Close-grip push-up", "Triceps dip di lantai", "Bear crawl", "Chest tap push-up", "Kneeling shoulder tap", "Side-lying biceps curl (sisi 1)"],
  ["Side-lying biceps curl (sisi 2)", "Push-up plus", "Triceps dip di lantai", "Plank shoulder tap", "Wide push-up", "Push-up lutut"],
];

export const PROGRAM_D: Program = {
  id: "D",
  judul: "Lengan",
  ringkas: "3 set, 6 gerakan per set",
  menit: 12,
  sumber: "",
  gerakan: setD.flatMap((set, si) =>
    set.map((nama, i) => g(nama, 30, i === set.length - 1 ? (si < 2 ? 15 : 0) : 8, si + 1)),
  ),
};

export const PROGRAMS: Record<ProgramId, Program> = { A: PROGRAM_A, B: PROGRAM_B, C: PROGRAM_C, D: PROGRAM_D };
export const ID_PROGRAM: ProgramId[] = ["A", "B", "C", "D"];

export function getProgram(id?: string): Program {
  return PROGRAMS[id as ProgramId] ?? PROGRAM_A;
}
