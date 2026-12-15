-- Çember 15 kişiye ulaşıp "açık" olmadan ilan verilemez
create or replace function public.cember_acik_mi() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select c.durum = 'acik' from public.cemberler c where c.id = public.benim_cemberim()), false) $$;
grant execute on function public.cember_acik_mi() to authenticated;

drop policy if exists "ilan ekle" on public.ilanlar;
create policy "ilan ekle" on public.ilanlar for insert to authenticated
  with check (sahip = auth.uid() and cember_id = public.benim_cemberim() and not public.banli_mi()
              and durum = 'acik' and public.cember_acik_mi());
