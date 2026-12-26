-- ============================================================================
-- Trisal Brasil — Aba 24: Lembretes ao vivo do Fundador (Entradas, Saídas e Cadastros)
-- ============================================================================
-- Execute uma única vez no SQL Editor do Supabase. É 100% idempotente.
--
-- O que este script faz:
--   1. Adiciona `last_logout_at` em `public.profiles` para registrar quando uma
--      pessoa encerra a sessão (sai do app), permitindo o alerta ao vivo.
--   2. Cria a função segura `record_my_logout(p_profile_id text)` que só permite
--      que o próprio usuário atualize o próprio `last_logout_at`.
--   3. Habilita Supabase Realtime nas tabelas `profiles`, `site_visits` e
--      `security_events` para que os avisos apareçam instantaneamente na tela
--      do fundador.
-- ============================================================================

alter table public.profiles
  add column if not exists last_logout_at timestamptz;

create or replace function public.record_my_logout(p_profile_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  update public.profiles
  set last_logout_at = now()
  where id = p_profile_id
    and auth_user_id = auth.uid();
end;
$$;

grant execute on function public.record_my_logout(text) to authenticated;

-- Habilita Realtime (idempotente)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
    ) then
      alter publication supabase_realtime add table public.profiles;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'site_visits'
    ) then
      alter publication supabase_realtime add table public.site_visits;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'security_events'
    ) then
      alter publication supabase_realtime add table public.security_events;
    end if;
  end if;
end $$;
