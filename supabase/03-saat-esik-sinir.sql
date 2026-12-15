-- Çember 5 komşuyla açılır; günlük ayırma sınırı yok; teslim saatini paylaşan seçer
alter table public.cemberler alter column esik set default 5;
update public.cemberler set esik = 5;

create or replace function public.ayir(p_ilan bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare i public.ilanlar; yeni bigint;
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
  if public.banli_mi() then raise exception 'Hesabın askıya alınmış'; end if;
  select * into i from public.ilanlar where id = p_ilan for update;
  if not found or i.durum <> 'acik' then raise exception 'Bu ilan artık açık değil'; end if;
  if i.sahip = auth.uid() then raise exception 'Kendi ilanını ayıramazsın'; end if;
  if i.cember_id is distinct from public.benim_cemberim() then raise exception 'Bu ilan senin çemberinde değil'; end if;
  insert into public.ayirmalar(ilan_id, alan) values (p_ilan, auth.uid()) returning id into yeni;
  update public.ilanlar set durum = 'ayrildi' where id = p_ilan;
  return yeni;
end $$;

-- Çember eşiğe ulaşınca kendiliğinden açılır
create or replace function public.cember_ac() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.cemberler c set durum = 'acik'
   where c.id = new.cember_id and c.durum <> 'acik'
     and (select count(*) from public.profiller p where p.cember_id = c.id and not p.banli) >= c.esik;
  return new;
end $$;
drop trigger if exists cember_ac on public.profiller;
create trigger cember_ac after insert or update of cember_id on public.profiller
  for each row execute function public.cember_ac();
