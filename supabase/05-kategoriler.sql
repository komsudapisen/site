-- Kategoriler: sofrada çanaklar (sıcak yemek, atıştırmalık, içecek, erzak) ve çuvalda eşya
alter table public.ilanlar drop constraint if exists ilanlar_tur_check;
update public.ilanlar set tur = 'sicak' where tur = 'yemek';
update public.ilanlar set tur = 'erzak' where tur = 'esnaf';
alter table public.ilanlar add constraint ilanlar_tur_check
  check (tur in ('sicak','atistirmalik','icecek','erzak','esya'));
