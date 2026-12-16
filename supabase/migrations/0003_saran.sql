-- Kotak saran: pengguna mengirim ide atau laporan masalah ke pembuat Elevo.
-- Pembuat membacanya di Supabase (Table Editor > saran) dan bisa mengubah kolom status;
-- pengirim melihat status itu di halaman Kotak saran.

create table public.saran (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jenis text not null check (jenis in ('ide', 'masalah', 'lainnya')),
  isi text not null check (char_length(isi) between 3 and 1000),
  status text not null default 'baru' check (status in ('baru', 'dibaca', 'dikerjakan', 'selesai')),
  dibuat_at timestamptz not null default now()
);

create index saran_user_idx on public.saran (user_id, dibuat_at desc);

alter table public.saran enable row level security;

create policy "kirim saran sendiri" on public.saran for insert to authenticated
  with check (user_id = auth.uid() and status = 'baru');

create policy "lihat saran sendiri" on public.saran for select to authenticated
  using (user_id = auth.uid());

grant select, insert on public.saran to authenticated;
grant all on public.saran to service_role;
