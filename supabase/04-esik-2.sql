-- Deneme dönemi: çember 2 kişiyle açılır
alter table public.cemberler alter column esik set default 2;
update public.cemberler set esik = 2;
