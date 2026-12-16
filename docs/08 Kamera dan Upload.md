# Kamera dan Upload
Foto diambil di dalam Elevo dan langsung dikirim, tidak masuk galeri HP.

## Alur
1. Kamera terbuka di dalam app, ada panduan posisi (depan / kiri / kanan)
2. Timer 5 detik supaya bisa foto sendiri
3. Preview: Ulang atau Pakai
4. Kompres ke WebP 1080px (+-200 KB)
5. Upload langsung ke Supabase Storage (private)
6. Simpan path foto ke database

## Teknis
- Kamera: `getUserMedia`, frame diambil lewat canvas
- Jangan pakai `<input type="file">`, karena bisa pilih dari galeri
- Butuh HTTPS dan izin kamera
- Upload gagal: simpan sementara di IndexedDB, retry otomatis, hapus setelah sukses

## Storage
- Bucket private + Row Level Security
- Tampilkan pakai signed URL (expire +-5 menit)
- Auto-hapus foto setelah 6 bulan
- Free plan: 1 GB storage, 500 MB database, project di-pause setelah 1 minggu tidak aktif
