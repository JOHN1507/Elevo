// Panduan makan untuk halaman Food. Sumbernya ringkasan riset di reports/Efektivitas latihan Elevo dan pantangan.md
// (Kemenkes Isi Piringku dan G4 G1 L5, WHO, BPOM). Angka gula minuman adalah perkiraan.

export type Tukar = { dari: string; ke: string; kenapa: string };

/** Tukar, jangan larang: pengganti yang gampang dijalankan sehari-hari. */
export const TUKAR: Tukar[] = [
  { dari: "Es teh manis", ke: "Teh tawar, atau minta setengah manis", kenapa: "Satu gelas bisa 30 sampai 35 gram gula, sekitar 8 sendok teh." },
  { dari: "Boba ukuran besar", ke: "Buah potong, atau yoghurt dengan buah", kenapa: "Satu gelas besar bisa sekitar 47 gram gula, hampir semua jatah gula sehari." },
  { dari: "Gorengan tiga biji", ke: "Tahu atau tempe bacem, kukus, atau satu gorengan saja", kenapa: "Minyak gorengan menambah kalori tanpa bikin kenyang lebih lama." },
  { dari: "Nasi dua centong", ke: "Satu centong nasi, sayurnya dobel", kenapa: "Tetap kenyang karena sayur, kalorinya jauh lebih sedikit." },
  { dari: "Mi instan pakai nasi", ke: "Pilih salah satu, tambah telur dan sayur", kenapa: "Dua sumber karbohidrat sekaligus, tapi proteinnya hampir tidak ada." },
  { dari: "Kopi susu gula aren", ke: "Kopi hitam, atau kopi susu tanpa gula", kenapa: "Gula aren tetap gula. Rasa manisnya bisa dikurangi pelan-pelan." },
  { dari: "Keripik sambil nonton malam", ke: "Kacang rebus atau buah", kenapa: "Camilan kemasan gampang habis satu bungkus tanpa terasa." },
  { dari: "Minuman sachet atau sirup", ke: "Air putih, bisa ditambah irisan lemon", kenapa: "Kalori dari minuman tidak bikin kenyang, jadi tetap makan seperti biasa." },
];

/** Ceklis makan harian di halaman Food. Disimpan di perangkat ini saja. */
export const CEKLIS_MAKAN = [
  { id: "sayur", judul: "Separuh piring sayur dan buah", isi: "Minimal di satu kali makan." },
  { id: "protein", judul: "Ada protein tiap makan", isi: "Telur, tempe, tahu, ayam, atau ikan." },
  { id: "manis", judul: "Tanpa minuman manis", isi: "Teh tawar, kopi hitam, atau air putih." },
  { id: "air", judul: "Minum air putih 8 gelas", isi: "Lebih banyak kalau habis latihan." },
  { id: "goreng", judul: "Gorengan paling banyak satu", isi: "Pilih yang dikukus, dibakar, atau dibacem." },
  { id: "jalan", judul: "Jalan kaki 20 menit", isi: "Habis makan malam juga boleh." },
] as const;

/** Batas harian per orang dari Kemenkes (G4 G1 L5). */
export const BATAS = [
  { angka: "4", satuan: "sendok makan", nama: "Gula", gram: "50 gram" },
  { angka: "1", satuan: "sendok teh", nama: "Garam", gram: "5 gram" },
  { angka: "5", satuan: "sendok makan", nama: "Minyak", gram: "67 gram" },
];

/** Yang sebaiknya tidak dilakukan sama sekali. */
export const LARANGAN = [
  { judul: "Obat dan teh pelangsing", isi: "BPOM berkali-kali menemukan produk pelangsing berisi sibutramin, yang berbahaya untuk jantung. Teh detoks biasanya obat pencahar, jadi yang hilang cuma air." },
  { judul: "Diet ekstrem", isi: "Puasa berhari-hari atau makan sangat sedikit membuat otot ikut hilang, dan beratnya cepat naik lagi. Target aman turun 0,5 sampai 1 kg per minggu." },
  { judul: "Tidak makan nasi sama sekali", isi: "Rendah karbo dan rendah lemak hasilnya mirip. Yang penting total porsinya, bukan menghapus satu jenis makanan." },
  { judul: "Jaket sauna atau plastik", isi: "Yang hilang cuma keringat, bukan lemak. Di udara panas, ini bisa bikin dehidrasi." },
  { judul: "Makan besar sebagai hadiah", isi: "Satu sesi latihan membakar sekitar 50 sampai 140 kkal. Satu porsi martabak jauh lebih banyak dari itu." },
];

/** Satu tips per hari, dipakai di halaman Food dan kartu Menu. */
const TIPS = [
  "Isi separuh piring dengan sayur dulu, baru ambil nasi.",
  "Haus belum tentu lapar. Minum segelas air dulu sebelum ngemil.",
  "Ada protein di tiap makan: telur, tempe, tahu, ayam, atau ikan. Bikin kenyang lebih lama.",
  "Pesan minuman setengah manis. Lidah biasanya terbiasa dalam dua minggu.",
  "Tidur 7 sampai 8 jam. Kurang tidur bikin lebih lapar besok harinya.",
  "Makan pakai piring yang lebih kecil. Porsinya terasa sama, isinya lebih sedikit.",
  "Gorengan boleh, tapi satu saja, dan bukan setiap hari.",
  "Sarapan tidak wajib untuk turun berat. Yang penting total makan seharian.",
  "Simpan camilan di tempat yang tidak kelihatan. Yang terlihat, yang dimakan.",
  "Jalan kaki 20 menit setelah makan malam membantu lebih dari yang kamu kira.",
];

export function tipsHariIni(hari = new Date()) {
  const awal = new Date(hari.getFullYear(), 0, 0);
  const ke = Math.floor((hari.getTime() - awal.getTime()) / 86400000);
  return TIPS[ke % TIPS.length];
}

export type WaktuMakan = "pagi" | "siang" | "malam";

/** Tiga pengingat makan: nama, jam bawaan saat dinyalakan, dan isi notifikasinya. */
export const PENGINGAT_MAKAN: { id: WaktuMakan; nama: string; bawaan: string; judul: string; isi: string[] }[] = [
  {
    id: "pagi",
    nama: "Breakfast",
    bawaan: "07:00",
    judul: "Waktunya sarapan",
    isi: [
      "Ada proteinnya ya: telur, tempe, atau tahu. Bikin kenyang sampai siang.",
      "Minumnya air putih atau teh tawar dulu, bukan yang manis.",
      "Sudah latihan pagi? Makan seperti biasa saja, tidak perlu porsi ekstra.",
    ],
  },
  {
    id: "siang",
    nama: "Lunch",
    bawaan: "12:00",
    judul: "Waktunya makan siang",
    isi: [
      "Separuh piring sayur dan buah, nasinya satu centong.",
      "Gorengan cukup satu. Lauknya pilih yang dibacem, dikukus, atau dibakar.",
      "Pesan es teh? Minta setengah manis atau tawar.",
    ],
  },
  {
    id: "malam",
    nama: "Dinner",
    bawaan: "18:30",
    judul: "Waktunya makan malam",
    isi: [
      "Pilih yang ringan, dan beri jeda dua sampai tiga jam sebelum tidur.",
      "Sayur dulu, baru nasi. Kenyangnya datang lebih cepat.",
      "Habis makan, jalan santai 10 menit membantu lebih dari yang kamu kira.",
    ],
  },
];

/** Isi notifikasi untuk satu waktu makan, berganti tiap hari. */
export function isiPengingatMakan(id: WaktuMakan, hari = new Date()) {
  const p = PENGINGAT_MAKAN.find((x) => x.id === id)!;
  const awal = new Date(hari.getFullYear(), 0, 0);
  const ke = Math.floor((hari.getTime() - awal.getTime()) / 86400000);
  return { judul: p.judul, isi: p.isi[ke % p.isi.length] };
}

/** Jendela kirim: 20 menit pertama setelah jam yang dipilih (cron jalan tiap 5 menit). */
export const JENDELA_MAKAN = 20;

/** Waktu makan yang jatuh tempo pada menit ke-sekian hari ini (0 sampai 1439), dari jam "HH:MM[:SS]" atau null. */
export function makanJatuhTempo(jam: Record<WaktuMakan, string | null | undefined>, menit: number): WaktuMakan[] {
  return (["pagi", "siang", "malam"] as WaktuMakan[]).filter((id) => {
    const j = jam[id];
    if (!j) return false;
    const [h, m] = j.split(":").map(Number);
    const mulai = h * 60 + m;
    return menit >= mulai && menit < mulai + JENDELA_MAKAN;
  });
}
