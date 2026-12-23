-- Berat badan wajib di setiap sesi, diisi sebelum latihan.
-- berat_kira = true kalau tidak ada timbangan dan angkanya perkiraan.

alter table public.sesi add column if not exists berat_kira boolean not null default false;

-- Simpan berat sesi yang sedang berjalan. Dipanggil sebelum latihan.
create or replace function public.isi_berat(p_sesi uuid, p_berat numeric, p_kira boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_berat is null or p_berat < 20 or p_berat > 250 then
    raise exception 'Isi berat badan antara 20 dan 250 kg.';
  end if;
  update sesi set berat = round(p_berat, 1), berat_kira = coalesce(p_kira, false)
    where id = p_sesi and teman_id = auth.uid() and status = 'berjalan';
  if not found then raise exception 'Sesi tidak ditemukan atau sudah dikirim.'; end if;
end $$;

grant execute on function public.isi_berat(uuid, numeric, boolean) to authenticated;

-- Kirim sesi: sama seperti sebelumnya, ditambah syarat berat badan.
create or replace function public.kirim_sesi(
  p_sesi uuid, p_mood_akhir text, p_berat numeric, p_catatan text
) returns public.sesi
language plpgsql security definer set search_path = public as $$
declare s sesi; z text; kurang text[] := '{}'; b numeric;
begin
  select * into s from sesi where id = p_sesi and teman_id = auth.uid() for update;
  if not found then raise exception 'Sesi tidak ditemukan.'; end if;
  if s.status <> 'berjalan' then raise exception 'Sesi sudah dikirim.'; end if;
  select zona into z from profiles where id = auth.uid();
  if s.tanggal <> (now() at time zone z)::date then
    raise exception 'Sesi lewat 23.59 dan tidak sah.';
  end if;

  b := coalesce(p_berat, s.berat);
  if s.mood_awal is null then kurang := array_append(kurang, 'mood sebelum latihan'); end if;
  if b is null or b < 20 or b > 250 then kurang := array_append(kurang, 'berat badan'); end if;
  if not exists (select 1 from foto where sesi_id = p_sesi and posisi = 'awal') then
    kurang := array_append(kurang, 'foto awal'); end if;
  if s.selesai_gerak_at is null then kurang := array_append(kurang, 'semua gerakan'); end if;
  if (select count(*) from foto where sesi_id = p_sesi and posisi in ('depan', 'kiri', 'kanan')) < 3 then
    kurang := array_append(kurang, 'foto bukti depan, kiri, kanan'); end if;
  if coalesce(p_mood_akhir, '') = '' then kurang := array_append(kurang, 'mood sesudah latihan'); end if;
  if array_length(kurang, 1) > 0 then
    raise exception 'Masih kurang: %', array_to_string(kurang, ', ');
  end if;

  update sesi set
    mood_akhir = p_mood_akhir,
    berat = round(b, 1),
    catatan = nullif(trim(p_catatan), ''),
    status = 'menunggu',
    dikirim_at = now()
  where id = p_sesi returning * into s;
  return s;
end $$;
