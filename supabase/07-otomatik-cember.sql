-- 07 · Otomatik çember, elle askı, fotoğraf izinleri
-- 1) Hazır örnek çemberler kalkar; çember artık en yakın parktan kendiliğinden kurulur.
alter table public.cemberler add column if not exists kuran uuid default auth.uid();
alter table public.cemberler alter column esik set default 2;
delete from public.cemberler c where c.id in ('abbasaga','yildiz','macka')
  and not exists (select 1 from public.profiller p where p.cember_id = c.id);

-- Yakındaki kurulmuş çemberler (üye sayısıyla)
create or replace function public.yakin_cemberler(p_lat float8, p_lon float8)
returns table(id text, ad text, yer text, lat float8, lon float8, durum text, uye bigint, uzaklik float8)
language sql stable security definer set search_path = public as $$
  select * from (
    select c.id, c.ad, c.yer, c.lat, c.lon, c.durum,
      (select count(*) from public.profiller p where p.cember_id = c.id and not p.banli) as uye,
      2*6371000*asin(sqrt(power(sin(radians(c.lat-p_lat)/2),2)
        + cos(radians(p_lat))*cos(radians(c.lat))*power(sin(radians(c.lon-p_lon)/2),2))) as uzaklik
    from public.cemberler c
    where c.lat between p_lat-0.03 and p_lat+0.03 and c.lon between p_lon-0.04 and p_lon+0.04
  ) x where x.uzaklik <= 2500 order by x.uzaklik limit 8 $$;

-- Çember kur (varsa dokunmaz). id: osm-w123 (park) ya da k-41.05-29.00 (parksız bölge)
create or replace function public.cember_kur(p_id text, p_ad text, p_yer text, p_lat float8, p_lon float8)
returns text language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  if p_id !~ '^(osm-[nwr][0-9]{1,15}|k-[0-9]{1,3}\.[0-9]{2}-[0-9]{1,3}\.[0-9]{2})$' then raise exception 'geçersiz çember'; end if;
  if char_length(coalesce(btrim(p_ad),'')) not between 2 and 80 then raise exception 'geçersiz çember adı'; end if;
  if p_lat not between -90 and 90 or p_lon not between -180 and 180 then raise exception 'geçersiz konum'; end if;
  if exists (select 1 from public.cemberler where id = p_id) then return p_id; end if;
  if (select count(*) from public.cemberler where kuran = auth.uid() and created_at > now() - interval '1 day') >= 5
    then raise exception 'bugün yeterince çember kurdun, yarın tekrar dene'; end if;
  insert into public.cemberler (id, ad, yer, lat, lon, esik, durum, kuran)
    values (p_id, btrim(p_ad), left(btrim(coalesce(p_yer,'')), 80), p_lat, p_lon, 2, 'kayit', auth.uid())
    on conflict (id) do nothing;
  return p_id;
end $$;
revoke all on function public.yakin_cemberler(float8,float8) from public, anon;
revoke all on function public.cember_kur(text,text,text,float8,float8) from public, anon;
grant execute on function public.yakin_cemberler(float8,float8) to authenticated;
grant execute on function public.cember_kur(text,text,text,float8,float8) to authenticated;

-- 2) Otomatik ban kalkar: bildirimler bize gelir, gerekirse elle askıya alırız.
drop trigger if exists bildirim_kontrol on public.bildirimler;
alter table public.bildirimler add column if not exists incelendi boolean not null default false;

-- 3) Kişi kendi fotoğraflarını listeleyip silebilsin (teslimden sonra / hesap silerken)
drop policy if exists "foto kendini gorur" on storage.objects;
create policy "foto kendini gorur" on storage.objects for select to authenticated
  using (bucket_id = 'fotolar' and (storage.foldername(name))[1] = auth.uid()::text);
