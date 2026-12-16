# Elevo

Web app (PWA) untuk latihan bodyweight di rumah, dengan bukti latihan. Satu orang latihan, satu teman memantau.

![Beranda Elevo](docs/screenshot-beranda.png)

## Yang sudah ada

Tahap 1 dari urutan pengerjaan: UI dengan data dummy.

- **Beranda**: streak api, minggu berjalan (sah, rest day, bolong), sisa kartu bolong, pilihan Program A atau B, riwayat mood.
- **Sesi latihan**, 7 langkah berurutan:
  1. Mood sebelum latihan
  2. Foto awal dari kamera (timer mulai setelah foto)
  3. Player gerakan: satu gerakan per layar, timer, istirahat, pause, skip, ulang, low impact
  4. Berat hari ini (boleh dilewati, tidak menentukan sah)
  5. Foto bukti depan, kiri, kanan dengan panduan posisi dan timer 5 detik
  6. Mood sesudah latihan dan catatan singkat
  7. Daftar syarat sesi sah, tombol kirim terkunci sampai semua terpenuhi
- **Dashboard pemantau**: sesi yang perlu dicek (durasi, berat, 4 foto, perubahan mood), Setujui atau Minta ulang, grafik rata-rata berat mingguan, riwayat.

Gerakan yang di-skip masuk antrean lagi di akhir sesi. Tombol ×10 di player mempercepat waktu untuk demo.

Data disimpan di `localStorage` browser. Login, database, upload foto, jam server, dan notifikasi belum ada; rencananya ada di [`docs/`](docs/00%20Home.md).

## Cara menjalankan di komputer

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:3000. Kamera butuh HTTPS atau localhost. Kalau kamera tidak bisa dibuka, ada tombol "Foto contoh" untuk mencoba alurnya.

## Isi folder

| Path | Isi |
|---|---|
| `app/page.tsx` | Beranda |
| `app/latihan/` | Sesi latihan |
| `app/pemantau/` | Dashboard pemantau |
| `components/Player.tsx` | Player gerakan dan timer |
| `components/Kamera.tsx` | Kamera `getUserMedia`, kompres ke WebP 1080px, timestamp di foto |
| `components/Sesi.tsx` | Alur 7 langkah dan syarat sesi sah |
| `lib/program.ts` | Daftar gerakan Program A dan B |
| `lib/data.ts` | Data dummy, streak, penyimpanan lokal |
| `docs/` | Catatan perencanaan (vault Obsidian) |

## Warna, huruf, dan figur

- Warna: latar abu biru seperti matras (`#e3e9ed`), tinta navy (`#172a3a`), kuning api untuk streak (`#f2a20c`), hijau untuk sah (`#0f7b6c`), merah bata untuk minta ulang (`#b9432f`).
- Huruf: Barlow Condensed untuk angka dan judul, supaya timer terbaca dari jauh saat latihan. Atkinson Hyperlegible untuk teks.
- Figur gerakan masih placeholder abu-abu sampai GIF ExerciseDB dipasang.

## Langkah berikutnya

Lihat [`docs/05 To Do.md`](docs/05%20To%20Do.md): setup Supabase, login dan pairing pemantau-teman, upload foto, PWA dan reminder, deploy ke Vercel.
