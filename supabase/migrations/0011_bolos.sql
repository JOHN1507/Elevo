-- Alasan tidak latihan di hari jadwal. Diisi teman, dilihat juga oleh pemantaunya.
create table if not exists public.bolos (
  teman_id uuid not null references public.profiles on delete cascade,
  tanggal date not null,
  alasan text not null check (alasan in ('sakit', 'sibuk', 'capek', 'lupa', 'mood', 'lainnya')),
  catatan text check (char_length(catatan) <= 200),
  dibuat_at timestamptz not null default now(),
  primary key (teman_id, tanggal)
);

alter table public.bolos enable row level security;

create policy "lihat bolos" on public.bolos for select
  using (teman_id = auth.uid() or pemantau_dari(teman_id) = auth.uid());
-- Hanya untuk seminggu terakhir, supaya tidak mengisi alasan untuk tanggal yang jauh.
create policy "isi bolos sendiri" on public.bolos for insert
  with check (teman_id = auth.uid() and tanggal <= current_date and tanggal >= current_date - 7);
create policy "ubah bolos sendiri" on public.bolos for update
  using (teman_id = auth.uid()) with check (teman_id = auth.uid());

grant select, insert, update on public.bolos to authenticated;
grant all on public.bolos to service_role;
