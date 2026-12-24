-- =========================================================================
-- TRISAL BRASIL · Aba 22: Todas as formas de amar
-- =========================================================================
-- Campos opcionais de identificação, pronomes e Selo Orgulho discreto.
-- O Selo Orgulho (show_pride_badge) nasce DESLIGADO (false) por padrão.
-- 100% idempotente (pode rodar mais de uma vez sem erro).

alter table public.profiles
  add column if not exists identity_label text,
  add column if not exists pronouns text,
  add column if not exists show_pride_badge boolean not null default false;
