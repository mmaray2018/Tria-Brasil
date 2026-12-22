-- =========================================================================
-- TRISAL BRASIL · Aba 20 (OPCIONAL): Localização aproximada via GPS (LGPD)
-- =========================================================================
-- Armazena apenas coordenadas arredondadas (~5 km), NUNCA endereço exato.
-- O app já funciona sem rodar este arquivo (salva no aparelho); rode no
-- Supabase SQL Editor quando quiser guardar o status também no servidor.
-- 100% idempotente (pode rodar mais de uma vez sem erro).

alter table public.profiles
  add column if not exists gps_verified boolean not null default false,
  add column if not exists gps_in_brazil boolean not null default true,
  add column if not exists gps_state text,
  add column if not exists gps_city text,
  add column if not exists gps_approx_lat numeric(6,2),
  add column if not exists gps_approx_lng numeric(6,2),
  add column if not exists gps_updated_at timestamptz;

create index if not exists idx_profiles_gps_state on public.profiles(gps_state);
