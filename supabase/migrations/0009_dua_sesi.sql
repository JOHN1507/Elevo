-- Boleh latihan dua kali sehari, tidak lebih. Sesi yang diulang atau tidak sah tidak dihitung.
create or replace function public.mulai_sesi(p_program text, p_mood text) returns public.sesi
language plpgsql security definer set search_path = public as $$
declare z text; s sesi; n int;
begin
  select zona into z from profiles where id = auth.uid() and peran = 'teman';
  if z is null then raise exception 'Profil teman belum dibuat.'; end if;
  -- Sesi yang belum selesai hari ini dilanjutkan, bukan dibuat baru.
  select * into s from sesi
    where teman_id = auth.uid() and status = 'berjalan' and tanggal = (now() at time zone z)::date;
  if found then return s; end if;
  select count(*) into n from sesi
    where teman_id = auth.uid() and status in ('menunggu', 'disetujui') and tanggal = (now() at time zone z)::date;
  if n >= 2 then raise exception 'Hari ini sudah dua sesi. Istirahat dulu, lanjut besok.'; end if;
  insert into sesi (teman_id, program, mood_awal, tanggal)
    values (auth.uid(), p_program, p_mood, (now() at time zone z)::date)
    returning * into s;
  return s;
end $$;
