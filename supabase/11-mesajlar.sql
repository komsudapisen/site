-- 11 · Numarasız hazır mesajlar: ayıran ile paylaşan, yalnızca hazır cümlelerle haberleşir
create table if not exists public.mesajlar (
  id bigint generated always as identity primary key,
  ayirma_id bigint not null references public.ayirmalar on delete cascade,
  gonderen uuid not null references public.profiller on delete cascade,
  kod text not null check (kod in ('yoldayim','gecikecegim','kapidayim','gelemiyorum','iniyorum','hazirim','olmuyor')),
  created_at timestamptz not null default now()
);
create index if not exists mesajlar_ayirma on public.mesajlar(ayirma_id, created_at);
alter table public.mesajlar enable row level security;

-- bu ayırmanın iki tarafından biri miyim?
create or replace function public.ayirma_tarafi(p_ayirma bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ayirmalar a join public.ilanlar i on i.id = a.ilan_id
                 where a.id = p_ayirma and auth.uid() in (a.alan, i.sahip))
$$;
drop policy if exists "mesaj taraflar gorur" on public.mesajlar;
create policy "mesaj taraflar gorur" on public.mesajlar for select to authenticated using (public.ayirma_tarafi(ayirma_id));

create or replace function public.mesaj_gonder(p_ayirma bigint, p_kod text) returns void
language plpgsql security definer set search_path = public as $$
declare a public.ayirmalar; sahip uuid;
begin
  if public.banli_mi() then raise exception 'Hesabın askıya alınmış'; end if;
  select * into a from public.ayirmalar where id = p_ayirma;
  select i.sahip into sahip from public.ilanlar i where i.id = a.ilan_id;
  if a.id is null or a.durum <> 'bekliyor' then raise exception 'Bu buluşma artık sürmüyor'; end if;
  if auth.uid() = a.alan then
    if p_kod not in ('yoldayim','gecikecegim','kapidayim','gelemiyorum') then raise exception 'Geçersiz mesaj'; end if;
  elsif auth.uid() = sahip then
    if p_kod not in ('iniyorum','gecikecegim','hazirim','olmuyor') then raise exception 'Geçersiz mesaj'; end if;
  else raise exception 'Bu buluşmanın tarafı değilsin'; end if;
  if (select count(*) from public.mesajlar where ayirma_id = p_ayirma and gonderen = auth.uid()) >= 12 then
    raise exception 'Bu buluşma için yeterince mesaj gönderdin'; end if;
  if exists (select 1 from public.mesajlar where ayirma_id = p_ayirma and gonderen = auth.uid() and kod = p_kod
             and created_at > now() - interval '1 minute') then raise exception 'Bu mesajı az önce gönderdin'; end if;
  insert into public.mesajlar (ayirma_id, gonderen, kod) values (p_ayirma, auth.uid(), p_kod);
  -- ayıran "bugün gelemiyorum" derse ayırma bırakılır, paylaşım vitrine döner
  if p_kod = 'gelemiyorum' then
    update public.ayirmalar set durum = 'iptal' where id = p_ayirma;
    update public.ilanlar set durum = 'acik' where id = a.ilan_id and durum = 'ayrildi';
  end if;
end $$;
revoke all on function public.mesaj_gonder(bigint, text) from public, anon;
grant execute on function public.mesaj_gonder(bigint, text) to authenticated;
revoke all on function public.ayirma_tarafi(bigint) from public, anon;
grant execute on function public.ayirma_tarafi(bigint) to authenticated;

-- uygulama açıkken anında görünsün
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'mesajlar') then
    alter publication supabase_realtime add table public.mesajlar;
  end if;
end $$;
