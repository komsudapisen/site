-- Komşu · veritabanı şeması (Supabase / Postgres)
-- Adresler gizlidir: yalnızca sahibi ve o kişinin ilanını ayırmış komşu görür.

create table if not exists public.cemberler (
  id text primary key,
  ad text not null,
  yer text,
  lat double precision not null,
  lon double precision not null,
  yaricap_m int not null default 600,
  esik int not null default 15,
  durum text not null default 'kayit' check (durum in ('kayit','pilot','acik')),
  created_at timestamptz not null default now()
);

create table if not exists public.profiller (
  id uuid primary key references auth.users on delete cascade,
  ad text not null check (char_length(ad) between 2 and 40),
  cember_id text references public.cemberler,
  rol text not null default 'komsu' check (rol in ('komsu','esnaf')),
  esnaf_turu text,
  dukkan_adi text check (char_length(dukkan_adi) <= 60),
  banli boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.adresler (
  profil_id uuid primary key references public.profiller on delete cascade default auth.uid(),
  teslim_noktasi text not null default 'kapi' check (teslim_noktasi in ('kapi','site','diger','dukkan')),
  adres text not null check (char_length(adres) between 5 and 200),
  tarif text check (char_length(tarif) <= 200)
);

create table if not exists public.ilanlar (
  id bigint generated always as identity primary key,
  sahip uuid not null references public.profiller on delete cascade default auth.uid(),
  cember_id text not null references public.cemberler,
  tur text not null check (tur in ('erzak','yemek','esya','esnaf')),
  baslik text not null check (char_length(baslik) between 2 and 80),
  aciklama text check (char_length(aciklama) <= 500),
  malzemeler text[] not null default '{}',
  alerjenler text[] not null default '{}',
  foto_url text,
  teslim_saati time not null default '20:30',
  teslim_gunu date not null default ((now() at time zone 'Europe/Istanbul')::date),
  durum text not null default 'acik' check (durum in ('acik','ayrildi','teslim','iptal')),
  created_at timestamptz not null default now()
);
create index if not exists ilanlar_cember on public.ilanlar(cember_id, durum, created_at desc);

create table if not exists public.ayirmalar (
  id bigint generated always as identity primary key,
  ilan_id bigint not null references public.ilanlar on delete cascade,
  alan uuid not null references public.profiller on delete cascade,
  durum text not null default 'bekliyor' check (durum in ('bekliyor','teslim','gelmedi','iptal')),
  created_at timestamptz not null default now()
);
create unique index if not exists ayirma_tek_aktif on public.ayirmalar(ilan_id) where durum in ('bekliyor','teslim');

create table if not exists public.bildirimler (
  id bigint generated always as identity primary key,
  sikayet_eden uuid not null references public.profiller on delete cascade default auth.uid(),
  hakkinda uuid not null references public.profiller on delete cascade,
  ilan_id bigint references public.ilanlar on delete set null,
  neden text not null check (neden in ('bozuk','kotu_durum','gelmedi','art_niyet','diger')),
  aciklama text check (char_length(aciklama) <= 300),
  created_at timestamptz not null default now(),
  unique (sikayet_eden, hakkinda),
  check (sikayet_eden <> hakkinda)
);

-- Yardımcılar
create or replace function public.benim_cemberim() returns text
language sql stable security definer set search_path = public as
$$ select cember_id from public.profiller where id = auth.uid() $$;

create or replace function public.banli_mi() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select banli from public.profiller where id = auth.uid()), false) $$;

-- Herkese açık sayaç: çember başına kaç komşu/esnaf var (isim yok, sadece sayı)
create or replace function public.cember_sayilari()
returns table(cember_id text, komsu bigint, esnaf bigint)
language sql stable security definer set search_path = public as
$$ select c.id,
          count(p.id) filter (where p.rol = 'komsu'),
          count(p.id) filter (where p.rol = 'esnaf')
     from public.cemberler c left join public.profiller p on p.cember_id = c.id and not p.banli
    group by c.id $$;

-- Ayır: tek adımda, kurallarla (kendi ilanı değil, aynı çember, açık ilan, günde en fazla 2)
create or replace function public.ayir(p_ilan bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare i public.ilanlar; yeni bigint; bugun int;
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
  if public.banli_mi() then raise exception 'Hesabın askıya alınmış'; end if;
  select * into i from public.ilanlar where id = p_ilan for update;
  if not found or i.durum <> 'acik' then raise exception 'Bu ilan artık açık değil'; end if;
  if i.sahip = auth.uid() then raise exception 'Kendi ilanını ayıramazsın'; end if;
  if i.cember_id is distinct from public.benim_cemberim() then raise exception 'Bu ilan senin çemberinde değil'; end if;
  select count(*) into bugun from public.ayirmalar
   where alan = auth.uid() and durum <> 'iptal'
     and (created_at at time zone 'Europe/Istanbul')::date = (now() at time zone 'Europe/Istanbul')::date;
  if bugun >= 2 then raise exception 'Bugün en fazla 2 şey ayırabilirsin'; end if;
  insert into public.ayirmalar(ilan_id, alan) values (p_ilan, auth.uid()) returning id into yeni;
  update public.ilanlar set durum = 'ayrildi' where id = p_ilan;
  return yeni;
end $$;

-- Ayırmayı bırak (alan kişi) ya da ilanı tekrar aç
create or replace function public.ayirma_iptal(p_ayirma bigint) returns void
language plpgsql security definer set search_path = public as $$
declare a public.ayirmalar;
begin
  select * into a from public.ayirmalar where id = p_ayirma for update;
  if not found or a.alan <> auth.uid() or a.durum <> 'bekliyor' then raise exception 'Bu ayırma iptal edilemez'; end if;
  update public.ayirmalar set durum = 'iptal' where id = p_ayirma;
  update public.ilanlar set durum = 'acik' where id = a.ilan_id and durum = 'ayrildi';
end $$;

-- Veren kişi teslimi işaretler: 'teslim' ya da 'gelmedi'
create or replace function public.teslim_sonucu(p_ayirma bigint, p_sonuc text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.ayirmalar; s uuid;
begin
  if p_sonuc not in ('teslim','gelmedi') then raise exception 'Geçersiz sonuç'; end if;
  select * into a from public.ayirmalar where id = p_ayirma for update;
  select sahip into s from public.ilanlar where id = a.ilan_id;
  if not found or s <> auth.uid() or a.durum <> 'bekliyor' then raise exception 'Bu teslim güncellenemez'; end if;
  update public.ayirmalar set durum = p_sonuc where id = p_ayirma;
  update public.ilanlar set durum = case when p_sonuc = 'teslim' then 'teslim' else 'acik' end where id = a.ilan_id;
end $$;

-- 3 farklı komşudan bildirim alan hesap askıya alınır, açık ilanları kapanır
create or replace function public.bildirim_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(distinct sikayet_eden) from public.bildirimler where hakkinda = new.hakkinda) >= 3 then
    update public.profiller set banli = true where id = new.hakkinda;
    update public.ilanlar set durum = 'iptal' where sahip = new.hakkinda and durum = 'acik';
  end if;
  return new;
end $$;
drop trigger if exists bildirim_kontrol on public.bildirimler;
create trigger bildirim_kontrol after insert on public.bildirimler
  for each row execute function public.bildirim_kontrol();

-- Güvenlik kuralları (RLS)
alter table public.cemberler   enable row level security;
alter table public.profiller   enable row level security;
alter table public.adresler    enable row level security;
alter table public.ilanlar     enable row level security;
alter table public.ayirmalar   enable row level security;
alter table public.bildirimler enable row level security;

drop policy if exists "cember herkes okur" on public.cemberler;
create policy "cember herkes okur" on public.cemberler for select using (true);

drop policy if exists "profil cember okur" on public.profiller;
create policy "profil cember okur" on public.profiller for select to authenticated
  using (id = auth.uid() or cember_id = public.benim_cemberim());
drop policy if exists "profil kendini ekler" on public.profiller;
create policy "profil kendini ekler" on public.profiller for insert to authenticated
  with check (id = auth.uid() and banli = false);
drop policy if exists "profil kendini gunceller" on public.profiller;
create policy "profil kendini gunceller" on public.profiller for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiller from authenticated, anon;
grant update (ad, cember_id, rol, esnaf_turu, dukkan_adi) on public.profiller to authenticated;

drop policy if exists "adres sahibi ve ayiran okur" on public.adresler;
create policy "adres sahibi ve ayiran okur" on public.adresler for select to authenticated
  using (profil_id = auth.uid() or exists (
    select 1 from public.ayirmalar a join public.ilanlar i on i.id = a.ilan_id
     where i.sahip = adresler.profil_id and a.alan = auth.uid() and a.durum = 'bekliyor'));
drop policy if exists "adres kendini yazar" on public.adresler;
create policy "adres kendini yazar" on public.adresler for insert to authenticated with check (profil_id = auth.uid());
drop policy if exists "adres kendini gunceller" on public.adresler;
create policy "adres kendini gunceller" on public.adresler for update to authenticated
  using (profil_id = auth.uid()) with check (profil_id = auth.uid());

drop policy if exists "ilan cember okur" on public.ilanlar;
create policy "ilan cember okur" on public.ilanlar for select to authenticated
  using (sahip = auth.uid() or cember_id = public.benim_cemberim());
drop policy if exists "ilan ekle" on public.ilanlar;
create policy "ilan ekle" on public.ilanlar for insert to authenticated
  with check (sahip = auth.uid() and cember_id = public.benim_cemberim() and not public.banli_mi() and durum = 'acik');
drop policy if exists "ilan sahibi gunceller" on public.ilanlar;
create policy "ilan sahibi gunceller" on public.ilanlar for update to authenticated
  using (sahip = auth.uid() and durum = 'acik') with check (sahip = auth.uid() and durum in ('acik','iptal'));

drop policy if exists "ayirma ilgili okur" on public.ayirmalar;
create policy "ayirma ilgili okur" on public.ayirmalar for select to authenticated
  using (alan = auth.uid() or exists (select 1 from public.ilanlar i where i.id = ilan_id and i.sahip = auth.uid()));
revoke insert, update, delete on public.ayirmalar from authenticated, anon;

drop policy if exists "bildirim kendi" on public.bildirimler;
create policy "bildirim kendi" on public.bildirimler for select to authenticated using (sikayet_eden = auth.uid());
drop policy if exists "bildirim yap" on public.bildirimler;
create policy "bildirim yap" on public.bildirimler for insert to authenticated with check (sikayet_eden = auth.uid());

revoke execute on function public.ayir(bigint), public.ayirma_iptal(bigint), public.teslim_sonucu(bigint,text) from anon, public;
grant execute on function public.ayir(bigint), public.ayirma_iptal(bigint), public.teslim_sonucu(bigint,text) to authenticated;
grant execute on function public.cember_sayilari() to anon, authenticated;

-- Fotoğraflar: herkes görür, herkes yalnızca kendi klasörüne yükler
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotolar','fotolar', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "foto kendi klasorune" on storage.objects;
create policy "foto kendi klasorune" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotolar' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "foto kendini siler" on storage.objects;
create policy "foto kendini siler" on storage.objects for delete to authenticated
  using (bucket_id = 'fotolar' and (storage.foldername(name))[1] = auth.uid()::text);

-- İlk çemberler
insert into public.cemberler (id, ad, yer, lat, lon, durum) values
 ('abbasaga','Abbasağa Parkı','Beşiktaş, İstanbul',41.0466,29.0030,'pilot'),
 ('yildiz','Yıldız Parkı','Beşiktaş, İstanbul',41.0490,29.0125,'kayit'),
 ('macka','Maçka Parkı','Şişli / Beşiktaş, İstanbul',41.0440,28.9935,'kayit')
on conflict (id) do nothing;
