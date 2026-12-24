-- Pengingat makan: jam sarapan, makan siang, dan makan malam per orang.
-- Kosong (null) berarti pengingat itu mati. Dikirim oleh app/api/pengingat lewat cron yang sama.
alter table public.profiles
  add column if not exists makan_pagi time,
  add column if not exists makan_siang time,
  add column if not exists makan_malam time;
