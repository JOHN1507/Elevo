-- Elevo: skema awal. Jalankan di Supabase SQL Editor, atau `supabase db push`.
-- Aturan dari docs/01 Fitur.md, docs/07 Streak dan Mood.md, docs/09 Aturan Sesi Sah.md.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Profil -------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nama text not null check (char_length(nama) between 1 and 40),
  peran text not null check (peran in ('teman', 'pemantau')),
  -- Hari jadwal latihan, 0 = Minggu ... 6 = Sabtu.
  jadwal_hari smallint[] not null default '{1,2,3,5,6}',
  jadwal_jam time not null default '06:30',
  zona text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now()
);

-- Pasangan teman-pemantau. Teman membuat kode, pemantau memasukkannya.
create table public.pasangan (
  teman_id uuid primary key references public.profiles on delete cascade,
  pemantau_id uuid unique references public.profiles on delete set null,
  kode text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create or replace function public.pemantau_dari(t uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select pemantau_id from pasangan where teman_id = t
$$;

create or replace function public.teman_dari(p uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select teman_id from pasangan where pemantau_id = p
$$;

-- Pemantau memakai kode untuk tersambung.
create or replace function public.sambungkan(kode_input text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if (select peran from profiles where id = auth.uid()) is distinct from 'pemantau' then
    raise exception 'Hanya pemantau yang bisa memasukkan kode.';
  end if;
  update pasangan set pemantau_id = auth.uid()
    where kode = upper(trim(kode_input)) and pemantau_id is null
    returning teman_id into t;
  if t is null then
    raise exception 'Kode tidak ditemukan atau sudah dipakai.';
  end if;
  return t;
end $$;

-- Sesi -------------------------------------------------------------------

create table public.sesi (
  id uuid primary key default gen_random_uuid(),
  teman_id uuid not null references public.profiles on delete cascade,
  program text not null check (program in ('A', 'B')),
  -- Jam server, bukan jam HP.
  mulai_at timestamptz not null default now(),
  tanggal date not null,
  selesai_gerak_at timestamptz,
  durasi integer,
  berat numeric(5, 1) check (berat between 20 and 250),
  mood_awal text not null,
  mood_akhir text,
  catatan text check (char_length(catatan) <= 140),
  status text not null default 'berjalan'
    check (status in ('berjalan', 'menunggu', 'disetujui', 'diulang', 'tidak_sah')),
  dikirim_at timestamptz,
  dicek_at timestamptz
);
create index on public.sesi (teman_id, tanggal desc);

create table public.foto (
  id uuid primary key default gen_random_uuid(),
  sesi_id uuid not null references public.sesi on delete cascade,
  teman_id uuid not null references public.profiles on delete cascade,
  posisi text not null check (posisi in ('awal', 'depan', 'kiri', 'kanan')),
  path text not null,
  created_at timestamptz not null default now(),
  unique (sesi_id, posisi)
);

-- Durasi minimum per program: jumlah durasi semua gerakan, tanpa istirahat.
create or replace function public.durasi_minimum(p text) returns integer
language sql immutable as $$
  select case p when 'A' then 630 when 'B' then 750 end
$$;

create or replace function public.mulai_sesi(p_program text, p_mood text) returns public.sesi
language plpgsql security definer set search_path = public as $$
declare z text; s sesi;
begin
  select zona into z from profiles where id = auth.uid() and peran = 'teman';
  if z is null then raise exception 'Profil teman belum dibuat.'; end if;
  -- Sesi yang belum selesai hari ini dilanjutkan, bukan dibuat baru.
  select * into s from sesi
    where teman_id = auth.uid() and status = 'berjalan' and tanggal = (now() at time zone z)::date;
  if found then return s; end if;
  insert into sesi (teman_id, program, mood_awal, tanggal)
    values (auth.uid(), p_program, p_mood, (now() at time zone z)::date)
    returning * into s;
  return s;
end $$;

create or replace function public.selesai_gerak(p_sesi uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare s sesi; d integer;
begin
  select * into s from sesi where id = p_sesi and teman_id = auth.uid() for update;
  if not found or s.status <> 'berjalan' then raise exception 'Sesi tidak bisa diubah.'; end if;
  if s.selesai_gerak_at is not null then return s.durasi; end if;
  d := extract(epoch from now() - s.mulai_at)::integer;
  if d < durasi_minimum(s.program) then
    raise exception 'Durasi % detik lebih pendek dari total gerakan program.', d;
  end if;
  update sesi set selesai_gerak_at = now(), durasi = d where id = p_sesi;
  return d;
end $$;

-- Semua syarat dicek di server (docs/09 Aturan Sesi Sah.md).
create or replace function public.kirim_sesi(
  p_sesi uuid, p_mood_akhir text, p_berat numeric, p_catatan text
) returns public.sesi
language plpgsql security definer set search_path = public as $$
declare s sesi; z text; kurang text[] := '{}';
begin
  select * into s from sesi where id = p_sesi and teman_id = auth.uid() for update;
  if not found then raise exception 'Sesi tidak ditemukan.'; end if;
  if s.status <> 'berjalan' then raise exception 'Sesi sudah dikirim.'; end if;
  select zona into z from profiles where id = auth.uid();
  if s.tanggal <> (now() at time zone z)::date then
    raise exception 'Sesi lewat 23.59 dan tidak sah.';
  end if;

  if s.mood_awal is null then kurang := array_append(kurang, 'mood sebelum latihan'); end if;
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
    berat = p_berat,
    catatan = nullif(trim(p_catatan), ''),
    status = 'menunggu',
    dikirim_at = now()
  where id = p_sesi returning * into s;
  return s;
end $$;

create or replace function public.cek_sesi(p_sesi uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('disetujui', 'diulang') then raise exception 'Status tidak dikenal.'; end if;
  update sesi set status = p_status, dicek_at = now()
    where id = p_sesi and status in ('menunggu', 'disetujui', 'diulang')
      and pemantau_dari(teman_id) = auth.uid();
  if not found then raise exception 'Sesi tidak bisa dicek.'; end if;
end $$;

-- Lewat 23.59 belum lengkap: tidak sah. Dijalankan tiap 15 menit.
create or replace function public.tandai_tidak_sah() returns void
language sql security definer set search_path = public as $$
  update sesi s set status = 'tidak_sah'
  from profiles p
  where p.id = s.teman_id and s.status = 'berjalan'
    and s.tanggal < (now() at time zone p.zona)::date;
$$;

-- Push notification --------------------------------------------------------

create table public.push_sub (
  endpoint text primary key,
  user_id uuid not null references public.profiles on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Supaya tiap pengingat hanya terkirim sekali per hari.
create table public.notif_log (
  user_id uuid not null references public.profiles on delete cascade,
  jenis text not null,
  tanggal date not null,
  primary key (user_id, jenis, tanggal)
);

-- RLS ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.pasangan enable row level security;
alter table public.sesi enable row level security;
alter table public.foto enable row level security;
alter table public.push_sub enable row level security;
alter table public.notif_log enable row level security;

create policy "profil sendiri dan pasangan" on public.profiles for select
  using (id = auth.uid() or id = pemantau_dari(auth.uid()) or id = teman_dari(auth.uid()));
create policy "buat profil sendiri" on public.profiles for insert with check (id = auth.uid());
create policy "ubah profil sendiri" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid());

create policy "lihat pasangan" on public.pasangan for select
  using (teman_id = auth.uid() or pemantau_id = auth.uid());
create policy "teman buat kode" on public.pasangan for insert
  with check (teman_id = auth.uid() and pemantau_id is null);
create policy "putus pasangan" on public.pasangan for delete
  using (teman_id = auth.uid());

-- Sesi hanya diubah lewat fungsi di atas. Teman boleh menghapus sesinya sendiri.
create policy "lihat sesi" on public.sesi for select
  using (teman_id = auth.uid() or pemantau_dari(teman_id) = auth.uid());
create policy "hapus sesi sendiri" on public.sesi for delete using (teman_id = auth.uid());

create policy "lihat foto" on public.foto for select
  using (teman_id = auth.uid() or pemantau_dari(teman_id) = auth.uid());
create policy "simpan foto" on public.foto for insert
  with check (teman_id = auth.uid()
    and exists (select 1 from public.sesi where id = sesi_id and teman_id = auth.uid() and status = 'berjalan'));
create policy "hapus foto sendiri" on public.foto for delete using (teman_id = auth.uid());

create policy "push milik sendiri" on public.push_sub for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Storage: bucket privat, path {teman_id}/{sesi_id}/{posisi}.webp ------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto', 'foto', false, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

create policy "upload foto sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'foto' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "lihat foto sendiri atau teman" on storage.objects for select to authenticated
  using (bucket_id = 'foto' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or pemantau_dari(((storage.foldername(name))[1])::uuid) = auth.uid()));
create policy "hapus foto sendiri" on storage.objects for delete to authenticated
  using (bucket_id = 'foto' and (storage.foldername(name))[1] = auth.uid()::text);

-- Jadwal ------------------------------------------------------------------

select cron.schedule('elevo-tidak-sah', '*/15 * * * *', 'select public.tandai_tidak_sah()');
