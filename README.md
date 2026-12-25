# Elevo

Web app (PWA) untuk latihan bodyweight di rumah, dengan bukti latihan. Satu orang latihan, satu teman memantau.

![Beranda Elevo](docs/screenshot-beranda.png)

## Fitur

- **Landing page**: pengunjung yang belum masuk melihat penjelasan Elevo, cara kerja, keempat program, dan aturannya di halaman depan. Halaman yang sama ada di `/tentang` untuk yang sudah masuk.
- **Login dengan email dan password**: daftar sekali, konfirmasi lewat link di email, lalu masuk. Ada juga Lupa password.
- **Pairing**: yang latihan membagikan kode 6 huruf, pemantau memasukkannya.
- **Beranda**: streak api, minggu berjalan (sah, rest day, bolong), sisa kartu bolong, pilihan Program A (Full Body), B (Fat Burn), C (Legs & Glutes), atau D (Lengan), riwayat mood. Jadwal hari dan jam bisa diatur.
- **Sesi latihan**, 7 langkah:
  1. Mood sebelum latihan
  2. Berat badan, wajib. Timbang dulu; kalau tidak ada timbangan, isi perkiraan (ditandai ≈ untuk pemantau). Server menolak sesi tanpa berat.
  3. Foto awal dari kamera, lalu timer mulai dengan jam server
  4. Player gerakan dengan GIF anatomi, timer, istirahat, pause, skip, ulang, low impact, dan suara instruktur (suara bawaan HP berbahasa Indonesia, bip hitung mundur; bisa dimatikan dengan tombol speaker)
  5. Foto bukti depan, kiri, kanan dengan garis panduan posisi dan timer 5 detik
  6. Mood sesudah latihan dan catatan singkat
  7. Daftar syarat sesi sah. Server memeriksa ulang semua syarat sebelum menerima sesi.
  Setelah sesi terkirim: layar kemenangan. Api juara mendarat di podium #1 sambil mengangkat piala, konfeti berjatuhan, fanfare berbunyi, dan angka streak naik (misalnya 5 jadi 6, +1). Tombol "Lihat ringkasan" membuka layar Terkirim. Di akhir layar Terkirim ada "Pesan dari developer", kata penyemangat yang berganti tiap hari (lib/saran.ts).
  Saat Elevo dibuka: layar sambutan sekitar 2 detik. Latar diburamkan, Nyala melambai, dan sapaan sesuai jam (Good morning, Good afternoon, Good evening). Tampil sekali setiap aplikasi dibuka, bukan setiap pindah halaman; ketuk atau tekan Escape untuk melewati (components/Sambutan.tsx).
  Setiap program dibuka dengan pemanasan 3 menit tanpa lompat dan ditutup peregangan 2 menit (lib/program.ts, `bagian`). Program D diperberat (Inchworm, Pike-to-cobra push-up, Mountain climber). Beranda menampilkan rencana minggu ini (programHari di lib/program.ts): di hari jadwal, hari kaki (A, B, C) dan Program D bergantian, dan urutan program kaki bergeser tiap minggu. Program hari ini dipilih otomatis, ikut disebut di Menu dan di notifikasi "Waktunya WO". Dasar perubahannya ada di reports/Efektivitas latihan Elevo dan pantangan.md, dan ringkasannya tampil di halaman About.
  Menu Food (/makan, lib/makan.ts): piring Isi Piringku, daftar tukar makanan, batas harian gula, garam, dan minyak (G4 G1 L5), pantangan keras, dan tips seputar latihan. Kartu "Food tip of the day" di Menu berganti tiap hari.
  Pengingat makan: di Settings > Meal reminders, tiap orang bisa menyalakan pengingat sarapan, makan siang, dan makan malam dengan jamnya sendiri (kolom profiles.makan_pagi, makan_siang, makan_malam; migrasi 0008). app/api/pengingat mengirimnya dalam 20 menit pertama setelah jam itu, isinya tips makan yang berganti tiap hari, dan ketukannya membuka halaman Food.
  Perkiraan kalori (lib/kalori.ts): rumus Compendium, kkal = MET × 3,5 × kg ÷ 200 × menit, dengan MET per jenis gerakan dan berat badan terakhir. Tampil sebagai rentang ±20% di kartu program, ringkasan setelah latihan, Progress, dan About.
  Dua sesi sehari: setelah sesi pertama terkirim, beranda menawarkan sesi kedua dengan program yang ganti bagian tubuh (programKedua di lib/program.ts). Maksimal dua sesi sah per hari; mulai_sesi menolak yang ketiga (migrasi 0009, sudah diterapkan).
  Halaman Food interaktif: piring yang bisa diketuk per bagian, ceklis "Today's score" harian (disimpan di perangkat, kunci elevo.cekmakan.TANGGAL), dan kartu tukar yang dibalik dengan ketukan. Shell punya opsi lebar untuk tata letak dua kolom di iPad tegak. Halaman About dirombak dengan lintasan lari, papan skor, dan kartu program bergaya nomor dada.
  Cek kesehatan (lib/kesehatan.ts, components/CekKesehatan.tsx): langkah pertama tiap sesi. Skrining 8 pertanyaan (7 pertanyaan umum PAR-Q+ dan kehamilan) diisi sekali setahun; yang disimpan hanya tanggal dan ada jawaban ya atau tidak (profiles.kesehatan_at, kesehatan_ya; migrasi 0010, sudah diterapkan). Lalu cek hari ini: nyeri dada menghentikan sesi, demam menyarankan istirahat, nyeri sendi atau pusing memulai versi tanpa lompat. Isi ulang lewat Settings > Health check.
  Bolos (lib/bolos.ts, components/KartuBolos.tsx): sehari setelah hari jadwal yang terlewat, beranda menampilkan Nyala sedih yang bertanya "Kenapa kemarin gak workout?" dengan pilihan alasan. Alasannya disimpan di tabel bolos (migrasi 0011, sudah diterapkan) dan muncul di Monitor sebagai "Missed days". Notifikasi jam 22.00 kalau belum latihan, dan jam 08.00 besoknya kalau ternyata bolos, memakai gambar public/notif/nyala-sedih*.png (gambar lebar hanya tampil di Android).
  Kotak masuk saran (migrasi 0012, sudah diterapkan): akun di tabel pengembang melihat semua saran di halaman Feedback, lengkap dengan nama pengirim, dan bisa mengubah statusnya lewat fungsi kotak_masuk_saran dan ubah_status_saran. Saran baru mengirim notifikasi ke pengembang, dan perubahan status mengirim notifikasi ke pengirimnya (app/api/notif). Tambah pengembang lewat SQL: insert into pengembang (user_id) values (...).
  Crop foto (components/CropFoto.tsx): setelah foto diambil, tombol Crop membuka bingkai 3:4 yang bisa digeser dan di-zoom sampai 2 kali. Crop memakai foto asli tanpa timestamp, lalu timestamp dicetak ulang dengan jam ambil aslinya dan tanda "crop".
  Nyala Beat, prototipe (app/beat, lib/beat.ts, lib/mesinBeat.ts, lib/musikBeat.ts): game dance cardio. Kamera depan membaca posisi badan langsung di perangkat dengan MediaPipe Pose Landmarker (model lite dan wasm disimpan di public/mediapipe/1.5.0, video tidak dikirim). Pemain menyentuh bola api tepat di ketukan, menahan pose, dan mendapat skor, combo, serta peringkat. Musiknya disintesis dengan Web Audio, jadi tanpa file lagu. Ada 5 lagu dengan BPM sendiri-sendiri, dari yang santai sampai paling laju: Pop Nyala (pop, 116), Lari Api (house, 128), Gas Pol (dance, 140), Turbo Nyala (hard dance, 150), dan Kilat 174 (drum and bass, 174). Rekor disimpan per lagu. Ada mode sentuh layar kalau kamera tidak bisa dipakai. Skor dan rekor baru disimpan di browser, belum masuk streak. Untuk uji otomatis, localStorage "elevo.beat-palsu" = "1" memainkan lagu tanpa kamera.
  Api di kartu streak hidup: wajahnya makin gembira seiring streak (tidur di 0, mata bintang di 30 hari ke atas), berkedip-kedip, dan sesekali menyembur dengan percikan, makin sering kalau streak makin panjang. Bisa diketuk untuk menyemburkannya. Api punya tangan, kaki, dan kostum: ikat kepala, sarung tangan, dan sepatu mulai streak 1; kacamata hitam dan jubah mulai 30 hari.
  Kartu streak berlatar pemandangan yang ikut jam di HP: pagi (05.00) matahari terbit, siang (10.00) langit biru, sore (15.00) jingga, malam (18.30) bulan, bintang, dan jendela rumah menyala.
  Selama latihan: lintasan lari, maskot Nyala berlari dari Start ke Finish sesuai kemajuan, dengan checkpoint di akhir tiap set (Program B: tiga checkpoint sama rata). Lintasan yang sama tampil di panel Live pemantau.
  Setelah terkirim: kata penyemangat dari maskot (dibacakan instruktur) dan 3 saran pemulihan yang disesuaikan dengan program, mood, jam latihan, dan berat perkiraan.
- **Menu**: sapaan, satu kartu aksi utama (mulai atau lanjutkan latihan, atau sesi yang perlu dicek), streak dengan titik minggu ini, perubahan berat 30 hari, menit latihan bulan ini, dan pintasan berwarna ke setiap fitur.
- **Kotak saran**: pengguna mengirim ide fitur, laporan masalah, atau saran lain, lalu melihat statusnya (Terkirim, Sudah dibaca, Sedang dikerjakan, Selesai). Saran dibaca di Supabase, Table Editor > `saran`, dan statusnya diubah di kolom `status`.
- **Mode terang dan gelap**: pilih Terang, Gelap, atau Ikuti HP di Menu, Pengaturan, atau sidebar laptop. Pilihan tersimpan di perangkat.
- **Tampilan laptop**: dari lebar 1024 px muncul sidebar, dari 1280 px halaman utama terbagi dua kolom.
- **Riwayat**: semua sesi beserta statusnya, total sesi sah, dan total menit latihan. Pemantau melihat riwayat temannya.
- **Pantau live**: selama teman latihan, halaman Pemantau menampilkan gerakan yang sedang dikerjakan (dengan animasinya), set, hitung mundur yang berjalan bersamaan, istirahat atau jeda, jumlah gerakan yang di-skip, dan tahap setelah latihan. HP yang latihan melapor tiap ada perubahan dan tiap 10 detik; pemantau menerimanya lewat Supabase Realtime, dengan polling 10 detik sebagai cadangan. Tanpa kabar lebih dari 35 detik, pemantau mendapat peringatan.
- **Dashboard pemantau**: sesi yang perlu dicek beserta 4 foto, tombol Setujui atau Minta ulang, grafik rata-rata berat mingguan, riwayat.
- **Notifikasi**: pengingat jadwal, pemberitahuan saat teman mulai atau selesai, dan hasil cek pemantau.
- **PWA**: bisa di-install ke Home Screen dan halaman tetap terbuka saat offline.

Aturan sesi yang ditegakkan di server:

- Durasi dihitung dari jam server, dan tidak boleh lebih pendek dari total durasi gerakan program.
- Gerakan yang di-skip masuk antrean lagi di akhir sesi.
- Keluar di tengah jalan: sesi berstatus Belum selesai dan bisa dilanjutkan sampai 23.59 hari itu.
- Lewat 23.59 belum terkirim: status jadi Tidak sah.
- Foto disimpan di bucket privat, hanya bisa dibuka pemilik dan pemantaunya lewat signed URL 5 menit, dan dihapus otomatis setelah 6 bulan.
- Foto yang gagal terunggah disimpan di perangkat (IndexedDB) dan dikirim ulang otomatis saat online.

## Mode demo

Tanpa variabel Supabase, Elevo berjalan dalam mode demo: tanpa login, data dummy, dan semua tersimpan di browser. Di mode ini ada tombol ×10 di player untuk mempercepat waktu.

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:3000. Kamera butuh HTTPS atau localhost. Kalau kamera tidak bisa dibuka, ada tombol "Foto contoh".

## Setup produksi

### 1. Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Buka SQL Editor, lalu jalankan isi `supabase/migrations/0001_init.sql`, `0002_izin.sql`, `0003_saran.sql`, `0004_program_c.sql`, `0005_program_d.sql`, `0006_berat_wajib.sql`, dan `0007_live.sql` berurutan. File ini membuat tabel, aturan akses (RLS), bucket foto privat, dan cron penanda sesi tidak sah.
3. Authentication > URL Configuration: isi Site URL dengan alamat situs (misalnya `https://elevo-coral.vercel.app`), supaya link konfirmasi dan atur ulang password mengarah ke Elevo.
4. Project Settings > API: salin Project URL, anon key, dan service_role key.

### 2. Variabel lingkungan di Vercel

Project Vercel sudah berisi `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, dan `CRON_SECRET`. Tambahkan tiga variabel dari Supabase di Project Settings > Environment Variables:

| Nama | Isi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (rahasia) |

Lalu buka tab Deployments dan pilih Redeploy pada deployment terakhir, supaya variabel baru terpakai.

Untuk menjalankan di komputer, salin `.env.example` menjadi `.env.local` dan isi variabel yang sama. Kunci VAPID baru bisa dibuat dengan `npx web-push generate-vapid-keys`.

### 3. Pengingat terjadwal

Pengingat dikirim oleh `app/api/pengingat`, dipanggil Supabase Cron tiap 5 menit. Di dashboard Supabase, buka Integrations > Cron > Create job:

- Schedule: `*/5 * * * *`
- Type: HTTP Request, method POST
- URL: `https://elevo-coral.vercel.app/api/pengingat`
- Header: `Authorization` dengan isi `Bearer ` diikuti nilai `CRON_SECRET` dari Vercel

Endpoint yang sama juga menghapus foto yang lebih tua dari 6 bulan.

| Kapan | Ke | Isi |
|---|---|---|
| 30 menit sebelum jadwal | Teman | Waktunya WO |
| Lewat 1 jam, belum mulai | Teman | Belum mulai WO |
| Teman mulai | Pemantau | Dia baru mulai |
| Teman kirim sesi | Pemantau | Cek fotonya |
| Pemantau cek | Teman | Disetujui atau diminta ulang |
| 22.00, belum WO | Berdua | Hari ini belum WO |

### 4. Deploy otomatis dari GitHub

Project Vercel `elevo` belum tersambung ke repo karena aplikasi Vercel belum punya akses ke JOHN1507/Elevo. Di Vercel buka Project Settings > Git > Connect Git Repository, izinkan akses ke repo ini, lalu pilih `main` sebagai Production Branch.

### 5. Install di HP

- **Android (Chrome)**: buka web-nya, ketuk menu ⋮ > Install app.
- **iPhone**: butuh iOS 16.4 ke atas. Buka di Safari, ketuk Bagikan > Tambahkan ke Layar Utama, lalu buka Elevo dari Home Screen dan nyalakan notifikasi di Pengaturan.

## Isi folder

| Path | Isi |
|---|---|
| `app/page.tsx` | Beranda, atau landing page untuk yang belum masuk |
| `app/menu/` | Menu dan ringkasan |
| `app/riwayat/` | Riwayat semua sesi |
| `app/saran/` | Kotak saran |
| `app/tentang/` | Landing page untuk yang sudah masuk |
| `components/Landing.tsx` | Isi landing page |
| `app/latihan/` | Sesi latihan |
| `app/pemantau/` | Dashboard pemantau |
| `app/masuk/` | Masuk, daftar, dan lupa password |
| `app/atur/` | Profil, jadwal, pairing, notifikasi, hapus foto |
| `app/api/notif/` | Kirim push ke pasangan saat mulai, kirim, dan cek |
| `components/Player.tsx` | Player gerakan dan timer, progres disimpan untuk dilanjutkan |
| `components/Kamera.tsx` | Kamera `getUserMedia` dengan timestamp di foto |
| `components/Sesi.tsx` | Alur 7 langkah |
| `components/Akun.tsx` | Status login, profil, dan pasangan |
| `lib/repo.ts` | Akses Supabase, kompres dan unggah foto, antrean offline |
| `lib/program.ts` | Daftar gerakan Program A, B, C, dan D |
| `lib/gif.ts` | Pemetaan gerakan ke GIF ExerciseDB |
| `lib/data.ts` | Tipe data, streak, data demo |
| `public/sw.js` | Service worker: cache offline dan push |
| `app/api/pengingat/` | Pengingat terjadwal dan hapus foto lama |
| `supabase/` | Skema database |
| `docs/` | Catatan perencanaan (vault Obsidian) |

## GIF gerakan

GIF berasal dari [ExerciseDB V1](https://oss.exercisedb.dev) yang gratis untuk penggunaan non-komersial dengan atribusi. Sumbernya ditulis di bawah setiap gerakan.

- Semua gerakan, termasuk versi tanpa lompat, punya GIF. 9 gerakan cocok persis dengan GIF ExerciseDB. Sisanya tidak ada di ExerciseDB, jadi memakai gerakan terdekat dan diberi label "Gerakan mirip".
- Figur abu-abu hanya muncul kalau GIF gagal dimuat, misalnya saat offline.
- Untuk GIF yang persis sama, sesuai rencana di `docs/06 Animasi Gerakan.md`, GIF bisa dibeli di Gym Visual atau direkam sendiri.
- Tambahkan GIF baru di `lib/gif.ts`.

## Tampilan

- Warna: latar abu biru seperti matras (`#e3e9ed`), tinta navy (`#172a3a`), kuning api untuk streak (`#f2a20c`), hijau untuk sah (`#0f7b6c`), merah bata untuk minta ulang (`#b9432f`).
- Huruf: Barlow Condensed untuk angka dan judul, supaya timer terbaca dari jauh saat latihan. Atkinson Hyperlegible untuk teks.
