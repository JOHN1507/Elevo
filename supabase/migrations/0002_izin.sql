-- Izin tabel dan fungsi. Project Supabase baru tidak memberikannya otomatis.
-- RLS di 0001_init.sql tetap membatasi baris mana yang boleh dilihat atau diubah.

grant usage on schema public to authenticated, service_role;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.pasangan to authenticated;
grant select, delete on public.sesi to authenticated;
grant select, insert, update, delete on public.foto to authenticated;
grant select, insert, update, delete on public.push_sub to authenticated;

grant all on all tables in schema public to service_role;

grant execute on function
  public.sambungkan(text),
  public.mulai_sesi(text, text),
  public.selesai_gerak(uuid),
  public.kirim_sesi(uuid, text, numeric, text),
  public.cek_sesi(uuid, text),
  public.pemantau_dari(uuid),
  public.teman_dari(uuid),
  public.durasi_minimum(text)
to authenticated;

grant execute on all functions in schema public to service_role;

-- Foto yang diambil ulang menimpa foto lama selama sesi masih berjalan.
create policy "ganti foto" on public.foto for update
  using (teman_id = auth.uid()
    and exists (select 1 from public.sesi where id = sesi_id and teman_id = auth.uid() and status = 'berjalan'))
  with check (teman_id = auth.uid());

create policy "ganti foto sendiri" on storage.objects for update to authenticated
  using (bucket_id = 'foto' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'foto' and (storage.foldername(name))[1] = auth.uid()::text);
