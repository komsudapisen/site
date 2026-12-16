-- 12 · Saatinden 2 saat sonra hâlâ bekleyen buluşmalar ve kimsenin ayırmadığı paylaşımlar kendiliğinden kapanır
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.eskileri_kapat() returns void
language plpgsql security definer set search_path = public as $$
begin
  -- teslim edildi sayılmaz: ayırma bırakılmış, paylaşım kaldırılmış olur (fotoğraf adresi de temizlenir)
  with eski as (
    select a.id, a.ilan_id from public.ayirmalar a join public.ilanlar i on i.id = a.ilan_id
    where a.durum = 'bekliyor'
      and ((i.teslim_gunu + i.teslim_saati) at time zone 'Europe/Istanbul') < now() - interval '2 hours'
  ), k as (update public.ayirmalar set durum = 'iptal' where id in (select id from eski) returning ilan_id)
  update public.ilanlar set durum = 'iptal' where id in (select ilan_id from k) and durum = 'ayrildi';
  update public.ilanlar set durum = 'iptal'
   where durum = 'acik' and ((teslim_gunu + teslim_saati) at time zone 'Europe/Istanbul') < now() - interval '2 hours';
end $$;
revoke all on function public.eskileri_kapat() from public, anon, authenticated;

select cron.unschedule('eskileri-kapat') where exists (select 1 from cron.job where jobname = 'eskileri-kapat');
select cron.schedule('eskileri-kapat', '*/10 * * * *', 'select public.eskileri_kapat()');
