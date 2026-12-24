// Cek kesehatan sebelum latihan.
// Skrining awal mengikuti 7 pertanyaan umum PAR-Q+ (versi 2023), ditambah kehamilan, dan diulang setahun sekali.
// Cek harian mengikuti tanda berhenti di reports/Efektivitas latihan Elevo dan pantangan.md.
// Yang disimpan hanya tanggal dan hasilnya (ada "ya" atau tidak), bukan jawaban per pertanyaan.

export const SKRINING = [
  "Dokter pernah bilang kamu punya penyakit jantung atau tekanan darah tinggi?",
  "Pernah nyeri di dada saat istirahat, saat beraktivitas sehari-hari, atau saat olahraga?",
  "Dalam 12 bulan terakhir, pernah hilang keseimbangan karena pusing, atau pingsan? Jawab tidak kalau pusingnya karena napas terengah saat olahraga berat.",
  "Pernah didiagnosis penyakit kronis lain, misalnya diabetes, asma, atau penyakit ginjal?",
  "Sedang minum obat resep untuk penyakit kronis?",
  "Punya masalah tulang, sendi, atau otot (misalnya punggung, lutut, pinggul) yang bisa makin parah kalau lebih aktif? Jawab tidak kalau masalahnya sudah lama dan tidak mengganggu aktivitas.",
  "Dokter pernah bilang kamu hanya boleh beraktivitas fisik dengan pengawasan tenaga medis?",
  "Sedang hamil, atau melahirkan dalam 6 bulan terakhir?",
];

/** Skrining berlaku setahun. */
export const BERLAKU_HARI = 365;

export type HasilCek = "berhenti" | "istirahat" | "ringan" | "aman";

export const CEK_HARIAN: { id: string; tanya: string; hasil: HasilCek; saran: string }[] = [
  {
    id: "dada",
    tanya: "Nyeri dada, sesak napas yang tidak wajar, atau jantung berdebar tidak teratur",
    hasil: "berhenti",
    saran: "",
  },
  {
    id: "demam",
    tanya: "Demam, atau badan pegal dan lemas karena sakit",
    hasil: "istirahat",
    saran: "",
  },
  {
    id: "sendi",
    tanya: "Nyeri tajam di sendi, atau cedera yang belum sembuh",
    hasil: "ringan",
    saran: "Versi tanpa lompat dinyalakan. Lewati gerakan yang membuat bagian itu sakit.",
  },
  {
    id: "pusing",
    tanya: "Pusing, lemas, atau belum makan dan minum sejak bangun",
    hasil: "ringan",
    saran: "Minum segelas air dan makan ringan dulu, misalnya pisang atau roti, lalu tunggu 15 menit.",
  },
];

/** Hasil cek harian dari yang dicentang: yang paling berat menang. */
export function hasilHarian(dicentang: string[]): HasilCek {
  const urut: HasilCek[] = ["berhenti", "istirahat", "ringan"];
  for (const h of urut) if (CEK_HARIAN.some((c) => c.hasil === h && dicentang.includes(c.id))) return h;
  return "aman";
}

/** Skrining masih berlaku? */
export function skriningBerlaku(at: string | null | undefined, sekarang = new Date()) {
  if (!at) return false;
  return sekarang.getTime() - new Date(at).getTime() < BERLAKU_HARI * 86400000;
}

const KUNCI_DEMO = "elevo.kesehatan";

export function bacaDemo(): { at: string | null; ya: boolean | null } {
  try {
    return { at: null, ya: null, ...JSON.parse(localStorage.getItem(KUNCI_DEMO) ?? "{}") };
  } catch {
    return { at: null, ya: null };
  }
}

export function simpanDemo(ya: boolean | null) {
  if (ya === null) localStorage.removeItem(KUNCI_DEMO);
  else localStorage.setItem(KUNCI_DEMO, JSON.stringify({ at: new Date().toISOString(), ya }));
}
