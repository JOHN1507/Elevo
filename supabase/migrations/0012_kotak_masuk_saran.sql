-- Kotak masuk saran untuk pembuat Elevo, di dalam aplikasi.
-- Daftar pengembang tidak bisa dibaca atau diubah dari aplikasi; diisi lewat SQL.
create table if not exists public.pengembang (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.pengembang enable row level security;
revoke all on public.pengembang from anon, authenticated;
grant all on public.pengembang to service_role;

create or replace function public.saya_pengembang() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from pengembang where user_id = auth.uid());
$$;

-- Semua saran dengan nama pengirimnya. Hanya untuk pengembang.
create or replace function public.kotak_masuk_saran()
returns table (id uuid, jenis text, isi text, status text, dibuat_at timestamptz, nama text, peran text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not saya_pengembang() then raise exception 'Hanya untuk pembuat Elevo.'; end if;
  return query
    select s.id, s.jenis, s.isi, s.status, s.dibuat_at, p.nama, p.peran
    from saran s left join profiles p on p.id = s.user_id
    order by s.dibuat_at desc
    limit 200;
end $$;

create or replace function public.ubah_status_saran(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not saya_pengembang() then raise exception 'Hanya untuk pembuat Elevo.'; end if;
  if p_status not in ('baru', 'dibaca', 'dikerjakan', 'selesai') then raise exception 'Status tidak dikenal.'; end if;
  update saran set status = p_status where id = p_id;
  if not found then raise exception 'Saran tidak ditemukan.'; end if;
end $$;

revoke execute on function public.saya_pengembang(), public.kotak_masuk_saran(), public.ubah_status_saran(uuid, text) from public, anon;
grant execute on function public.saya_pengembang(), public.kotak_masuk_saran(), public.ubah_status_saran(uuid, text) to authenticated;
