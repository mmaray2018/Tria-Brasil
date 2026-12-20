-- =============================================================================
-- ABA 9 — DEFESA AUTOMÁTICA, MONITORAMENTO E BLOQUEIO (TRÍA Brasil)
-- Detecta tentativas de manipulação, spam/bots e textos suspeitos no servidor,
-- registra no Painel do Fundador e bloqueia automaticamente contas abusivas.
-- =============================================================================

-- 1. Registro de eventos de segurança (visível somente para o fundador)
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high', 'critical')),
  actor_auth_id uuid,
  actor_profile_id text,
  details text not null,
  action_taken text not null default 'registrado',
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_security_events_created on public.security_events(created_at desc);
create index if not exists idx_security_events_resolved on public.security_events(resolved, created_at desc);

-- 2. Contas bloqueadas (automático ou manual pelo fundador)
create table if not exists public.blocked_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  profile_id text unique,
  reason text not null,
  severity text not null default 'high'
    check (severity in ('low', 'medium', 'high', 'critical')),
  auto_blocked boolean not null default true,
  active boolean not null default true,
  blocked_at timestamptz not null default now(),
  unblocked_at timestamptz
);

create index if not exists idx_blocked_accounts_active on public.blocked_accounts(active, blocked_at desc);

alter table public.security_events enable row level security;
alter table public.blocked_accounts enable row level security;

drop policy if exists "Somente fundador acessa eventos de segurança" on public.security_events;
create policy "Somente fundador acessa eventos de segurança"
  on public.security_events for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Somente fundador gerencia contas bloqueadas" on public.blocked_accounts;
create policy "Somente fundador gerencia contas bloqueadas"
  on public.blocked_accounts for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

-- 3. Verifica se a conta autenticada está bloqueada (fundador nunca é bloqueado automaticamente)
create or replace function public.is_blocked_user()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    not public.is_founder()
    and exists (
      select 1
      from public.blocked_accounts b
      where b.active = true
        and (
          (b.auth_user_id is not null and b.auth_user_id = auth.uid())
          or exists (
            select 1
            from public.profiles p
            where p.id = b.profile_id
              and p.auth_user_id = auth.uid()
          )
        )
    );
$$;

-- 4. Funções internas de registro e bloqueio automático (não acessíveis diretamente pelo navegador)
create or replace function public.log_security_event(
  p_event_type text,
  p_severity text,
  p_profile_id text,
  p_details text,
  p_action_taken text
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.security_events (
    event_type, severity, actor_auth_id, actor_profile_id, details, action_taken
  ) values (
    p_event_type,
    case when p_severity in ('low', 'medium', 'high', 'critical') then p_severity else 'medium' end,
    auth.uid(),
    p_profile_id,
    left(coalesce(p_details, ''), 500),
    left(coalesce(p_action_taken, 'registrado'), 120)
  );
end;
$$;

create or replace function public.auto_block_account(
  p_profile_id text,
  p_reason text,
  p_severity text default 'high'
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_auth_id uuid := auth.uid();
begin
  if public.is_founder() then
    return;
  end if;

  if v_auth_id is null and p_profile_id is not null then
    select p.auth_user_id into v_auth_id
    from public.profiles p
    where p.id = p_profile_id
    limit 1;
  end if;

  if v_auth_id is not null then
    insert into public.blocked_accounts (
      auth_user_id, profile_id, reason, severity, auto_blocked, active, blocked_at, unblocked_at
    ) values (
      v_auth_id,
      p_profile_id,
      left(coalesce(p_reason, 'Atividade abusiva detectada'), 300),
      case when p_severity in ('low', 'medium', 'high', 'critical') then p_severity else 'high' end,
      true,
      true,
      now(),
      null
    )
    on conflict (auth_user_id) do update set
      active = true,
      reason = excluded.reason,
      severity = excluded.severity,
      auto_blocked = true,
      blocked_at = now(),
      unblocked_at = null;
  elsif p_profile_id is not null then
    insert into public.blocked_accounts (
      profile_id, reason, severity, auto_blocked, active, blocked_at, unblocked_at
    ) values (
      p_profile_id,
      left(coalesce(p_reason, 'Atividade abusiva detectada'), 300),
      case when p_severity in ('low', 'medium', 'high', 'critical') then p_severity else 'high' end,
      true,
      true,
      now(),
      null
    )
    on conflict (profile_id) do update set
      active = true,
      reason = excluded.reason,
      severity = excluded.severity,
      auto_blocked = true,
      blocked_at = now(),
      unblocked_at = null;
  end if;
end;
$$;

-- 5. Detector de códigos maliciosos (scripts ou links perigosos)
create or replace function public.has_suspicious_payload(p_text text)
returns boolean
language sql
immutable
as $$
  select coalesce(p_text, '') ~* '(<script|</script|javascript:|data:text/html|onerror\s*=|onload\s*=|<iframe)';
$$;

-- 6. Proteção de perfis contra alteração indevida de plano/créditos/papel e código malicioso
create or replace function public.guard_profile_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if public.is_founder() then
    return new;
  end if;

  if public.is_blocked_user() then
    perform public.log_security_event(
      'conta_bloqueada_tentativa',
      'high',
      new.id,
      'Conta bloqueada tentou alterar perfil.',
      'bloqueado'
    );
    return null;
  end if;

  if public.has_suspicious_payload(new.name)
     or public.has_suspicious_payload(new.bio)
     or public.has_suspicious_payload(new.headline) then
    perform public.log_security_event(
      'codigo_suspeito_perfil',
      'high',
      new.id,
      'Tentativa de enviar código malicioso no perfil; texto perigoso removido.',
      'sanitizado'
    );
    new.name := regexp_replace(coalesce(new.name, ''), '<[^>]*>', '', 'gi');
    new.bio := regexp_replace(coalesce(new.bio, ''), '<[^>]*>', '', 'gi');
    new.headline := regexp_replace(coalesce(new.headline, ''), '<[^>]*>', '', 'gi');
    new.name := regexp_replace(new.name, '(javascript:|data:text/html|onerror\s*=|onload\s*=)', '', 'gi');
    new.bio := regexp_replace(new.bio, '(javascript:|data:text/html|onerror\s*=|onload\s*=)', '', 'gi');
    new.headline := regexp_replace(new.headline, '(javascript:|data:text/html|onerror\s*=|onload\s*=)', '', 'gi');
  end if;

  if new.image_url is not null
     and new.image_url !~* '^(https://|http://|/$)'
     and not (new.image_url like '/%') then
    perform public.log_security_event(
      'url_imagem_suspeita',
      'medium',
      new.id,
      'Endereço de imagem com formato inválido foi removido.',
      'sanitizado'
    );
    new.image_url := null;
  end if;

  if tg_op = 'INSERT' then
    new.plan_tier := 'free';
    new.priority_credits := 0;
    new.boost_credits := 0;
  elsif tg_op = 'UPDATE' then
    if new.plan_tier is distinct from old.plan_tier
       or new.priority_credits is distinct from old.priority_credits
       or new.boost_credits is distinct from old.boost_credits then
      perform public.log_security_event(
        'tentativa_alterar_plano_ou_creditos',
        'high',
        old.id,
        'Tentativa de alterar plano ou créditos sem confirmação do servidor.',
        'revertido'
      );
      new.plan_tier := old.plan_tier;
      new.priority_credits := old.priority_credits;
      new.boost_credits := old.boost_credits;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_sensitive on public.profiles;
create trigger trg_profiles_guard_sensitive
  before insert or update on public.profiles
  for each row execute function public.guard_profile_sensitive_fields();

-- 7. Proteção de mensagens contra spam/bots e códigos maliciosos
create or replace function public.guard_messages_security()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  recent_count integer;
begin
  if public.is_founder() then
    return new;
  end if;

  if public.is_blocked_user() then
    perform public.log_security_event(
      'conta_bloqueada_mensagem',
      'high',
      new.sender_id,
      'Conta bloqueada tentou enviar mensagem.',
      'bloqueado'
    );
    return null;
  end if;

  if public.has_suspicious_payload(new.content) then
    perform public.log_security_event(
      'codigo_suspeito_mensagem',
      'high',
      new.sender_id,
      'Tentativa de enviar código suspeito no chat.',
      'rejeitado'
    );
    return null;
  end if;

  select count(*) into recent_count
  from public.messages m
  where m.sender_id = new.sender_id
    and m.created_at > now() - interval '60 seconds';

  if recent_count >= 20 then
    perform public.auto_block_account(
      new.sender_id,
      'Spam automático: mais de 20 mensagens em 60 segundos.',
      'critical'
    );
    perform public.log_security_event(
      'spam_mensagens',
      'critical',
      new.sender_id,
      'Conta enviou mais de 20 mensagens em 60 segundos.',
      'conta_bloqueada'
    );
    return null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_messages_guard_security on public.messages;
create trigger trg_messages_guard_security
  before insert on public.messages
  for each row execute function public.guard_messages_security();

-- 8. Proteção de swipes contra bots automatizados
create or replace function public.guard_swipes_security()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  recent_count integer;
begin
  if public.is_founder() then
    return new;
  end if;

  if public.is_blocked_user() then
    return null;
  end if;

  select count(*) into recent_count
  from public.swipes s
  where s.swiper_id = new.swiper_id
    and s.created_at > now() - interval '60 seconds';

  if recent_count >= 80 then
    perform public.auto_block_account(
      new.swiper_id,
      'Atividade de robô detectada: mais de 80 swipes em 60 segundos.',
      'high'
    );
    perform public.log_security_event(
      'bot_swipes',
      'high',
      new.swiper_id,
      'Mais de 80 swipes em menos de 1 minuto.',
      'conta_bloqueada'
    );
    return null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_swipes_guard_security on public.swipes;
create trigger trg_swipes_guard_security
  before insert on public.swipes
  for each row execute function public.guard_swipes_security();

-- 9. Proteção de avaliações contra flood e códigos maliciosos
create or replace function public.guard_reviews_security()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  recent_count integer;
begin
  if public.is_founder() then
    return new;
  end if;

  if public.is_blocked_user() then
    return null;
  end if;

  if public.has_suspicious_payload(new.comment)
     or public.has_suspicious_payload(new.author_name) then
    perform public.log_security_event(
      'codigo_suspeito_avaliacao',
      'high',
      new.author_profile_id,
      'Tentativa de enviar código suspeito em avaliação.',
      'rejeitado'
    );
    return null;
  end if;

  select count(*) into recent_count
  from public.safety_reviews r
  where r.author_profile_id = new.author_profile_id
    and r.created_at > now() - interval '10 minutes';

  if recent_count >= 5 then
    perform public.auto_block_account(
      new.author_profile_id,
      'Spam de avaliações: mais de 5 avaliações em 10 minutos.',
      'high'
    );
    perform public.log_security_event(
      'spam_avaliacoes',
      'high',
      new.author_profile_id,
      'Mais de 5 avaliações publicadas em 10 minutos.',
      'conta_bloqueada'
    );
    return null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_reviews_guard_security on public.safety_reviews;
create trigger trg_reviews_guard_security
  before insert on public.safety_reviews
  for each row execute function public.guard_reviews_security();

-- 10. Proteção de assinaturas e pedidos Pix contra adulteração de status/valor
create or replace function public.guard_orders_tampering()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if public.is_founder() then
    return new;
  end if;

  perform public.auto_block_account(
    old.profile_id,
    'Tentativa de fraude em pedido ou assinatura.',
    'critical'
  );
  perform public.log_security_event(
    'tentativa_fraude_pedido',
    'critical',
    old.profile_id,
    'Tentativa de alterar status ou valor de pedido sem autorização.',
    'rejeitado_e_bloqueado'
  );
  return null;
end;
$$;

drop trigger if exists trg_subscriptions_guard_tampering on public.subscriptions;
create trigger trg_subscriptions_guard_tampering
  before update on public.subscriptions
  for each row execute function public.guard_orders_tampering();

drop trigger if exists trg_boost_orders_guard_tampering on public.boost_orders;
create trigger trg_boost_orders_guard_tampering
  before update on public.boost_orders
  for each row execute function public.guard_orders_tampering();

-- 11. Permissões explícitas (RLS restringe tudo estritamente ao fundador)
revoke all on table public.security_events, public.blocked_accounts from public, anon;
grant select, insert, update, delete on table public.security_events, public.blocked_accounts to authenticated;

revoke all on function public.log_security_event(text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.auto_block_account(text, text, text) from public, anon, authenticated;
revoke all on function public.is_blocked_user() from public, anon;
grant execute on function public.is_blocked_user() to authenticated;

notify pgrst, 'reload schema';

select
  'OK - Defesa automatica ativada' as status,
  (select count(*) from public.security_events) as eventos_registrados,
  (select count(*) from public.blocked_accounts where active = true) as contas_bloqueadas;
