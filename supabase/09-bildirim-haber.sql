-- 09 · Şikâyet bildirimi yönetim deposuna bir kez iletilir
alter table public.bildirimler add column if not exists haber_verildi boolean not null default false;
