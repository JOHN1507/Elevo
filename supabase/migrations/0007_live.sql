-- Pantau live: HP yang latihan melaporkan posisinya (gerakan, set, sisa detik, jeda),
-- pemantau menerimanya lewat Supabase Realtime.

alter table public.sesi add column if not exists live jsonb;
alter table public.sesi add column if not exists live_at timestamptz;

create or replace function public.lapor_live(p_sesi uuid, p_live jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_live is null or octet_length(p_live::text) > 2000 then
    raise exception 'Data live tidak valid.';
  end if;
  update sesi set live = p_live, live_at = now()
    where id = p_sesi and teman_id = auth.uid() and status = 'berjalan';
end $$;

grant execute on function public.lapor_live(uuid, jsonb) to authenticated;

-- Perubahan tabel sesi dikirim ke pemantau secara realtime. RLS tetap berlaku:
-- pemantau hanya menerima sesi teman yang dipantaunya.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sesi') then
    alter publication supabase_realtime add table public.sesi;
  end if;
end $$;
