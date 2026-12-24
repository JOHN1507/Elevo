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
