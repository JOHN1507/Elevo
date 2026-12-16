# Elevo

Web app (PWA) untuk latihan bodyweight di rumah, dengan bukti latihan. Satu orang latihan, satu teman memantau.

![Beranda Elevo](docs/screenshot-beranda.png)

## Fitur

- **Login tanpa password**: kode 6 digit dikirim ke email.
- **Pairing**: yang latihan membagikan kode 6 huruf, pemantau memasukkannya.
- **Beranda**: streak api, minggu berjalan (sah, rest day, bolong), sisa kartu bolong, pilihan Program A atau B, riwayat mood. Jadwal hari dan jam bisa diatur.
- **Sesi latihan**, 7 langkah:
  1. Mood sebelum latihan
  2. Foto awal dari kamera, lalu timer mulai dengan jam server
  3. Player gerakan dengan GIF anatomi, timer, istirahat, pause, skip, ulang, dan low impact
  4. Berat hari ini (boleh dilewati, tidak menentukan sah)
  5. Foto bukti depan, kiri, kanan dengan garis panduan posisi dan timer 5 detik
  6. Mood sesudah latihan dan catatan singkat
  7. Daftar syarat sesi sah. Server memeriksa ulang semua syarat sebelum menerima sesi.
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
2. Buka SQL Editor, tempel isi `supabase/migrations/0001_init.sql`, lalu jalankan. File ini membuat tabel, aturan akses (RLS), bucket foto privat, dan cron penanda sesi tidak sah.
3. Authentication > Email Templates > **Magic Link**: ganti isinya supaya memuat kode, misalnya:
   ```html
   <h2>Kode masuk Elevo</h2>
   <p>{{ .Token }}</p>
   ```
   Tanpa langkah ini, email hanya berisi link, padahal app meminta kode.
4. Project Settings > API: salin Project URL, anon key, dan service_role key.

### 2. Kunci notifikasi (VAPID)

```bash
npx web-push generate-vapid-keys
```

### 3. Variabel lingkungan

Salin `.env.example` menjadi `.env.local` dan isi semuanya. Di Vercel, isi variabel yang sama di Project Settings > Environment Variables. `SUPABASE_SERVICE_ROLE_KEY` dan `VAPID_PRIVATE_KEY` adalah rahasia: jangan beri awalan `NEXT_PUBLIC_` dan jangan di-commit.

### 4. Pengingat terjadwal

Pengingat dikirim oleh Edge Function `supabase/functions/pengingat`.

```bash
npx supabase login
```

```bash
npx supabase link --project-ref ID_PROJECT_KAMU
```

```bash
npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:emailmu@contoh.com
```

```bash
npx supabase functions deploy pengingat
```

Lalu di dashboard Supabase, buka Integrations > Cron > Create job: jadwal `*/5 * * * *`, tipe Supabase Edge Function, pilih `pengingat`.

| Kapan | Ke | Isi |
|---|---|---|
| 30 menit sebelum jadwal | Teman | Waktunya WO |
| Lewat 1 jam, belum mulai | Teman | Belum mulai WO |
| Teman mulai | Pemantau | Dia baru mulai |
| Teman kirim sesi | Pemantau | Cek fotonya |
| Pemantau cek | Teman | Disetujui atau diminta ulang |
| 22.00, belum WO | Berdua | Hari ini belum WO |

### 5. Deploy ke Vercel

Import repo ini di [vercel.com/new](https://vercel.com/new), isi variabel lingkungan, lalu Deploy.

### 6. Install di HP

- **Android (Chrome)**: buka web-nya, ketuk menu ⋮ > Install app.
- **iPhone**: butuh iOS 16.4 ke atas. Buka di Safari, ketuk Bagikan > Tambahkan ke Layar Utama, lalu buka Elevo dari Home Screen dan nyalakan notifikasi di Pengaturan.

## Isi folder

| Path | Isi |
|---|---|
| `app/page.tsx` | Beranda |
| `app/latihan/` | Sesi latihan |
| `app/pemantau/` | Dashboard pemantau |
| `app/masuk/` | Login dengan kode email |
| `app/atur/` | Profil, jadwal, pairing, notifikasi, hapus foto |
| `app/api/notif/` | Kirim push ke pasangan saat mulai, kirim, dan cek |
| `components/Player.tsx` | Player gerakan dan timer, progres disimpan untuk dilanjutkan |
| `components/Kamera.tsx` | Kamera `getUserMedia` dengan timestamp di foto |
| `components/Sesi.tsx` | Alur 7 langkah |
| `components/Akun.tsx` | Status login, profil, dan pasangan |
| `lib/repo.ts` | Akses Supabase, kompres dan unggah foto, antrean offline |
| `lib/program.ts` | Daftar gerakan Program A dan B |
| `lib/gif.ts` | Pemetaan gerakan ke GIF ExerciseDB |
| `lib/data.ts` | Tipe data, streak, data demo |
| `public/sw.js` | Service worker: cache offline dan push |
| `supabase/` | Skema database dan Edge Function pengingat |
| `docs/` | Catatan perencanaan (vault Obsidian) |

## GIF gerakan

GIF berasal dari [ExerciseDB V1](https://oss.exercisedb.dev) yang gratis untuk penggunaan non-komersial dengan atribusi. Sumbernya ditulis di bawah setiap gerakan.

- 9 gerakan cocok dengan GIF ExerciseDB, 9 lainnya memakai GIF yang mirip dan diberi label "Gerakan mirip".
- Gerakan yang tidak ada di ExerciseDB tetap memakai figur abu-abu. Sesuai rencana di `docs/06 Animasi Gerakan.md`, GIF-nya bisa dibeli di Gym Visual atau direkam sendiri: Corkscrew, Plank bunny hop, Plank jack, High knees, Reverse lunge, Heisman, Triceps toe touch, Spider-Man plank, Up-and-down plank, Butt kicker, Lunge tap, Squat + oblique crunch, Up and down + 2 jack, Side plank kick, Walking plank, Shuffle crunch, In and out, Standing crunch, Lateral lunge + jump.
- Tambahkan GIF baru di `lib/gif.ts`.

## Tampilan

- Warna: latar abu biru seperti matras (`#e3e9ed`), tinta navy (`#172a3a`), kuning api untuk streak (`#f2a20c`), hijau untuk sah (`#0f7b6c`), merah bata untuk minta ulang (`#b9432f`).
- Huruf: Barlow Condensed untuk angka dan judul, supaya timer terbaca dari jauh saat latihan. Atkinson Hyperlegible untuk teks.
