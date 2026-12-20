-- =============================================================================
-- ABA 10 — VISITAS, ORIGEM GEOGRÁFICA E DISPOSITIVO (TRÍA Brasil)
-- Registra país, estado/região, cidade, celular/PC, navegador e vínculo com
-- conta cadastrada (sem salvar IP bruto, respeitando privacidade e LGPD).
-- =============================================================================

create table if not exists public.site_visits (
  id uuid primary key default gen_random_uuid(),
  session_key text not null unique,
  country text not null default 'Não identificado',
  country_code text not null default '',
  region text not null default 'Não identificado',
  city text not null default 'Não identificado',
  device_type text not null default 'desktop'
    check (device_type in ('mobile', 'tablet', 'desktop')),
  os text not null default 'Outro',
  browser text not null default 'Outro',
  language text not null default '',
  timezone text not null default '',
  page_path text not null default '/',
  referrer text not null default '',
  auth_user_id uuid references auth.users(id) on delete set null,
  profile_id text references public.profiles(id) on delete set null,
  is_signup boolean not null default false,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_site_visits_last_seen on public.site_visits(last_seen_at desc);
create index if not exists idx_site_visits_country on public.site_visits(country_code, region);
create index if not exists idx_site_visits_device on public.site_visits(device_type);
create index if not exists idx_site_visits_profile on public.site_visits(profile_id);

alter table public.site_visits enable row level security;

-- Somente o Criador e Fundador pode ler ou apagar registros de visitas
drop policy if exists "Somente fundador vê visitas do site" on public.site_visits;
create policy "Somente fundador vê visitas do site"
  on public.site_visits for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

-- Função segura para registrar visita ou vincular visita à conta cadastrada
create or replace function public.record_site_visit(
  p_session_key text,
  p_country text default 'Não identificado',
  p_country_code text default '',
  p_region text default 'Não identificado',
  p_city text default 'Não identificado',
  p_device_type text default 'desktop',
  p_os text default 'Outro',
  p_browser text default 'Outro',
  p_language text default '',
  p_timezone text default '',
  p_page_path text default '/',
  p_referrer text default '',
  p_profile_id text default null,
  p_is_signup boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_key text := left(regexp_replace(coalesce(p_session_key, ''), '[^a-zA-Z0-9_-]', '', 'g'), 80);
  v_device text := case
    when p_device_type in ('mobile', 'tablet', 'desktop') then p_device_type
    else 'desktop'
  end;
  v_country text := left(coalesce(nullif(trim(p_country), ''), 'Não identificado'), 64);
  v_code text := upper(left(regexp_replace(coalesce(p_country_code, ''), '[^a-zA-Z]', '', 'g'), 4));
  v_region text := left(coalesce(nullif(trim(p_region), ''), 'Não identificado'), 64);
  v_city text := left(coalesce(nullif(trim(p_city), ''), 'Não identificado'), 64);
  v_auth_id uuid := auth.uid();
  v_safe_profile_id text := null;
  v_recent_inserts integer;
begin
  if length(v_key) < 8 then
    return false;
  end if;

  -- Verifica se o profile_id realmente pertence ao usuário autenticado
  if v_auth_id is not null and p_profile_id is not null then
    select p.id into v_safe_profile_id
    from public.profiles p
    where p.id = p_profile_id
      and p.auth_user_id = v_auth_id
    limit 1;
  end if;

  -- Limite simples contra excesso de registros anônimos
  select count(*) into v_recent_inserts
  from public.site_visits
  where first_seen_at > now() - interval '60 seconds';

  if v_recent_inserts >= 200 and not exists (
    select 1 from public.site_visits where session_key = v_key
  ) then
    return false;
  end if;

  insert into public.site_visits (
    session_key, country, country_code, region, city,
    device_type, os, browser, language, timezone,
    page_path, referrer, auth_user_id, profile_id, is_signup
  ) values (
    v_key,
    v_country,
    v_code,
    v_region,
    v_city,
    v_device,
    left(coalesce(nullif(trim(p_os), ''), 'Outro'), 40),
    left(coalesce(nullif(trim(p_browser), ''), 'Outro'), 40),
    left(coalesce(trim(p_language), ''), 20),
    left(coalesce(trim(p_timezone), ''), 50),
    left(coalesce(nullif(trim(p_page_path), ''), '/'), 120),
    left(coalesce(trim(p_referrer), ''), 160),
    v_auth_id,
    v_safe_profile_id,
    coalesce(p_is_signup, false)
  )
  on conflict (session_key) do update set
    country = case when excluded.country <> 'Não identificado' then excluded.country else site_visits.country end,
    country_code = case when excluded.country_code <> '' then excluded.country_code else site_visits.country_code end,
    region = case when excluded.region <> 'Não identificado' then excluded.region else site_visits.region end,
    city = case when excluded.city <> 'Não identificado' then excluded.city else site_visits.city end,
    auth_user_id = coalesce(excluded.auth_user_id, site_visits.auth_user_id),
    profile_id = coalesce(excluded.profile_id, site_visits.profile_id),
    is_signup = site_visits.is_signup or excluded.is_signup,
    last_seen_at = now();

  return true;
end;
$$;

revoke all on table public.site_visits from public, anon;
grant select, delete on table public.site_visits to authenticated;

revoke all on function public.record_site_visit(
  text, text, text, text, text, text, text, text, text, text, text, text, text, boolean
) from public;
grant execute on function public.record_site_visit(
  text, text, text, text, text, text, text, text, text, text, text, text, text, boolean
) to anon, authenticated;

notify pgrst, 'reload schema';

select
  'OK - Monitoramento de visitas ativado' as status,
  (select count(*) from public.site_visits) as visitas_registradas;
