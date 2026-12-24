-- Cek kesehatan awal (PAR-Q+): kapan terakhir diisi, dan apakah ada jawaban "ya".
-- Isi jawabannya tidak disimpan, hanya hasilnya, supaya data kesehatan sesedikit mungkin.
alter table public.profiles
  add column if not exists kesehatan_at timestamptz,
  add column if not exists kesehatan_ya boolean;
