-- 10 · Ayırma hata mesajlarında "ilan" yerine "paylaşım"
CREATE OR REPLACE FUNCTION public.ayir(p_ilan bigint)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare i public.ilanlar; yeni bigint;
begin
  if auth.uid() is null then raise exception 'Giriş yapmalısın'; end if;
  if public.banli_mi() then raise exception 'Hesabın askıya alınmış'; end if;
  select * into i from public.ilanlar where id = p_ilan for update;
  if not found or i.durum <> 'acik' then raise exception 'Bu paylaşım artık açık değil'; end if;
  if i.sahip = auth.uid() then raise exception 'Kendi paylaşımını ayıramazsın'; end if;
  if i.cember_id is distinct from public.benim_cemberim() then raise exception 'Bu paylaşım senin çemberinde değil'; end if;
  insert into public.ayirmalar(ilan_id, alan) values (p_ilan, auth.uid()) returning id into yeni;
  update public.ilanlar set durum = 'ayrildi' where id = p_ilan;
  return yeni;
end $function$;
