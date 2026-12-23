-- =========================================================================
-- TRISAL BRASIL · Aba 21: Legendas de fotos e Perguntas (Quebra-gelos)
-- =========================================================================
-- Permite que legendas curtas nas fotos e até 3 perguntas do perfil
-- apareçam em tempo real para outros usuários e em qualquer aparelho.
-- 100% idempotente (pode rodar mais de uma vez sem erro).

alter table public.profiles
  add column if not exists photo_captions jsonb not null default '{}'::jsonb,
  add column if not exists profile_prompts jsonb not null default '[]'::jsonb;
