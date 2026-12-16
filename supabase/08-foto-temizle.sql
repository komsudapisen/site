-- 08 · Teslim edilen ya da kaldırılan paylaşımın fotoğraf adresi temizlenir (dosyayı uygulama siler)
create or replace function public.foto_bosalt() returns trigger language plpgsql as $$
begin
  if new.durum in ('teslim','iptal') then new.foto_url := null; end if;
  return new;
end $$;
drop trigger if exists foto_bosalt on public.ilanlar;
create trigger foto_bosalt before update of durum on public.ilanlar
  for each row execute function public.foto_bosalt();
