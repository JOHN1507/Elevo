-- Program D: Lengan, 12 menit (3 set x 6 gerakan x 30 detik).
-- Durasi minimum = jumlah durasi semua gerakan tanpa istirahat = 18 x 30 = 540 detik.

alter table public.sesi drop constraint if exists sesi_program_check;
alter table public.sesi add constraint sesi_program_check check (program in ('A', 'B', 'C', 'D'));

create or replace function public.durasi_minimum(p text) returns integer
language sql immutable as $$
  select case p when 'A' then 630 when 'B' then 750 when 'C' then 720 when 'D' then 540 end
$$;
