-- 13 · Telefona bildirim: abonelikler, hatırlatma (5 dakikada bir) ve hazır mesajların iletilmesi
-- Not: 'komsu_cron_gizli' kasadaki (vault) gizli değerdir; bu dosyada yer almaz, ayrıca eklenir.
create table if not exists public.push_abonelik (
  endpoint text primary key,
  profil_id uuid not null references public.profiller on delete cascade default auth.uid(),
  p256dh text not null, auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_abonelik enable row level security;
drop policy if exists "abonelik kendi" on public.push_abonelik;
create policy "abonelik kendi" on public.push_abonelik for all to authenticated
  using (profil_id = auth.uid()) with check (profil_id = auth.uid());

alter table public.ayirmalar add column if not exists hatirlatildi boolean not null default false;

create or replace function public.bildirim_cagir(govde jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://kwdgnbtqyuwfzhgyptwa.supabase.co/functions/v1/bildirim',
    body := govde,
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-komsu', (select decrypted_secret from vault.decrypted_secrets where name = 'komsu_cron_gizli')));
end $$;
revoke all on function public.bildirim_cagir(jsonb) from public, anon, authenticated;

create or replace function public.mesaj_bildir() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.bildirim_cagir(jsonb_build_object('tur', 'mesaj', 'id', new.id)); return new; end $$;
drop trigger if exists mesaj_bildir on public.mesajlar;
create trigger mesaj_bildir after insert on public.mesajlar for each row execute function public.mesaj_bildir();

select cron.unschedule('hatirlat') where exists (select 1 from cron.job where jobname = 'hatirlat');
select cron.schedule('hatirlat', '*/5 * * * *', $c$select public.bildirim_cagir('{"tur":"hatirlat"}'::jsonb)$c$);
