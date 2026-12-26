-- ============================================================================
-- Trisal Brasil — Aba 25: Blindagem de Privacidade + Alerta Imediato de Denúncias
-- ============================================================================
-- Execute uma única vez no SQL Editor do Supabase. É 100% idempotente.
--
-- O que este script protege:
--   1. Impede que visitantes não logados (anon) leiam colunas sensíveis de
--      public.profiles (auth_user_id, selfie_path, notas faciais, GPS aprox.,
--      last_logout_at, créditos, plano e papel). O app continua funcionando
--      normalmente porque os cards usam apenas colunas públicas.
--   2. Toda denúncia enviada em public.blocks (reason começando com "Denúncia")
--      gera automaticamente um evento HIGH ou CRITICAL em public.security_events
--      para alertar o fundador imediatamente no sino ao vivo e na aba Moderação.
--   3. Habilita Realtime em public.blocks (idempotente).
-- ============================================================================

-- 1. Restringe colunas sensíveis de public.profiles para visitantes anônimos (anon)
do $$
declare
  v_col text;
  v_cols text[] := array[
    'auth_user_id',
    'selfie_path',
    'selfie_status',
    'face_match_score',
    'face_liveness_ok',
    'selfie_submitted_at',
    'gps_approx_lat',
    'gps_approx_lng',
    'last_logout_at',
    'role',
    'plan_tier',
    'priority_credits',
    'boost_credits',
    'founder_vip_seen_at',
    'notify_regional_new'
  ];
  v_grant_list text := '';
begin
  -- Primeiro garante que authenticated mantém leitura necessária para o app/fundador
  grant select on table public.profiles to authenticated;

  -- Monta apenas as colunas públicas existentes para anon
  select string_agg(quote_ident(c.column_name), ', ')
    into v_grant_list
  from information_schema.columns c
  where c.table_schema = 'public'
    and c.table_name = 'profiles'
    and not (c.column_name = any(v_cols));

  if v_grant_list is not null and length(v_grant_list) > 0 then
    revoke select on table public.profiles from anon;
    execute format('grant select (%s) on table public.profiles to anon', v_grant_list);
  end if;
end $$;

-- 2. Dispara alerta automático em security_events toda vez que alguém envia uma denúncia
create or replace function public.notify_founder_on_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reason text := coalesce(new.reason, '');
  v_lower text := lower(v_reason);
  v_severity text := 'high';
  v_reporter_name text;
  v_reported_name text;
begin
  if v_lower not like '%denúncia%' and v_lower not like '%denuncia%' then
    return new;
  end if;

  -- Eleva para CRÍTICO em casos graves (não é não, menor de 18, vazamento, preconceito, assédio)
  if v_lower like '%menor de 18%'
     or v_lower like '%ilegal%'
     or v_lower like '%vazamento%'
     or v_lower like '%preconceito%'
     or v_lower like '%discrimina%'
     or v_lower like '%assédio%'
     or v_lower like '%assedio%'
     or v_lower like '%não respeitou%'
     or v_lower like '%nao respeitou%' then
    v_severity := 'critical';
  end if;

  select name into v_reporter_name from public.profiles where id = new.blocker_id limit 1;
  select name into v_reported_name from public.profiles where id = new.blocked_id limit 1;

  insert into public.security_events (
    event_type,
    severity,
    actor_auth_id,
    actor_profile_id,
    details,
    action_taken
  ) values (
    'denuncia_usuario',
    v_severity,
    auth.uid(),
    new.blocked_id,
    left(
      format(
        'Denúncia contra %s (feita por %s): %s',
        coalesce(v_reported_name, new.blocked_id),
        coalesce(v_reporter_name, 'usuário'),
        v_reason
      ),
      500
    ),
    'aguardando_revisao'
  );

  return new;
end;
$$;

drop trigger if exists trg_blocks_notify_founder_on_report on public.blocks;
create trigger trg_blocks_notify_founder_on_report
  after insert or update of reason on public.blocks
  for each row execute function public.notify_founder_on_report();

-- 3. Habilita Realtime na tabela public.blocks (idempotente)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'blocks'
    ) then
      alter publication supabase_realtime add table public.blocks;
    end if;
  end if;
end $$;

notify pgrst, 'reload schema';

select 'OK - Blindagem de privacidade e alerta de denuncias ativados' as status;
