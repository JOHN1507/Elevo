-- Program E: Endurance, 26 menit (3 set x 8 gerakan x 45 detik, jeda 5 detik).
-- Durasi minimum = jumlah durasi semua gerakan inti tanpa istirahat = 24 x 45 = 1080 detik.

alter table public.sesi drop constraint if exists sesi_program_check;
alter table public.sesi add constraint sesi_program_check check (program in ('A', 'B', 'C', 'D', 'E'));

create or replace function public.durasi_minimum(p text) returns integer
language sql immutable as $$
  select case p when 'A' then 630 when 'B' then 750 when 'C' then 720 when 'D' then 540 when 'E' then 1080 end
$$;
