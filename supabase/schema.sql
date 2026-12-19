-- =============================================================================
-- TRÍA Brasil — Schema PostgreSQL completo e idempotente para Supabase
-- Execute este script no SQL Editor do Supabase (pode ser reexecutado com segurança).
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Perfis (Casais, Singles e Trisais no Brasil)
create table if not exists public.profiles (
  id text primary key,
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  ages text not null,
  type text not null check (type in (
    'Casal H+M', 'Casal M+M', 'Casal H+H',
    'Mulher Single', 'Homem Single', 'Pessoa Não-Binária', 'Trisal'
  )),
  city text not null,
  state char(2) not null,
  ddd char(2) not null,
  distance_km integer not null default 5 check (distance_km >= 0),
  image_url text,
  discreet_mode boolean not null default false,
  verified_phone boolean not null default false,
  verified_selfie boolean not null default false,
  verified_age_18 boolean not null default true,
  only_same_state boolean not null default false,
  require_verified_chat boolean not null default true,
  headline text not null default '',
  bio text not null default '',
  looking_for text[] not null default '{}',
  dynamics text[] not null default '{}',
  boundaries text not null default '',
  hosting text not null default '',
  likes_you boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Swipes (Curtidas, Passes e Conexões Prioritárias)
create table if not exists public.swipes (
  id uuid primary key default gen_random_uuid(),
  swiper_id text not null references public.profiles(id) on delete cascade,
  target_id text not null references public.profiles(id) on delete cascade,
  direction text not null check (direction in ('left', 'right', 'super')),
  created_at timestamptz not null default now(),
  unique (swiper_id, target_id)
);

-- 3. Matches mútuos
create table if not exists public.matches (
  id text primary key,
  user_a text not null references public.profiles(id) on delete cascade,
  user_b text not null references public.profiles(id) on delete cascade,
  is_super boolean not null default false,
  photo_unlocked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_a, user_b)
);

-- 4. Mensagens do Chat
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id text not null references public.matches(id) on delete cascade,
  sender_id text not null,
  content text not null,
  created_at timestamptz not null default now()
);

-- 5. Avaliações de Segurança & Credibilidade
create table if not exists public.safety_reviews (
  id uuid primary key default gen_random_uuid(),
  target_profile_id text not null references public.profiles(id) on delete cascade,
  author_profile_id text not null,
  author_name text not null,
  author_type text not null,
  author_city text not null,
  consent_score numeric(2,1) not null check (consent_score between 1 and 5),
  photo_accuracy_score numeric(2,1) not null check (photo_accuracy_score between 1 and 5),
  discretion_score numeric(2,1) not null check (discretion_score between 1 and 5),
  comment text not null,
  highlights text[] not null default '{}',
  verified_interaction boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Bloqueios e Denúncias
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id text not null references public.profiles(id) on delete cascade,
  blocked_id text not null references public.profiles(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id)
);

-- 7. Índices de performance (filtros geográficos, arrays e feed)
create index if not exists idx_profiles_state on public.profiles(state);
create index if not exists idx_profiles_type on public.profiles(type);
create index if not exists idx_profiles_dynamics_gin on public.profiles using gin(dynamics);
create index if not exists idx_profiles_looking_for_gin on public.profiles using gin(looking_for);
create index if not exists idx_swipes_swiper on public.swipes(swiper_id);
create index if not exists idx_swipes_target on public.swipes(target_id);
create index if not exists idx_messages_match on public.messages(match_id, created_at);
create index if not exists idx_reviews_target on public.safety_reviews(target_profile_id, created_at desc);

-- 8. View agregada com notas reais de segurança por perfil
create or replace view public.profile_safety_scores
with (security_invoker = true) as
select
  p.id as profile_id,
  round(coalesce(avg(r.consent_score), 0.0)::numeric, 1) as consent_score,
  round(coalesce(avg(r.photo_accuracy_score), 0.0)::numeric, 1) as photo_accuracy_score,
  round(coalesce(avg(r.discretion_score), 0.0)::numeric, 1) as discretion_score,
  round(coalesce(avg((r.consent_score + r.photo_accuracy_score + r.discretion_score) / 3.0), 0.0)::numeric, 1) as overall_score,
  count(r.id)::integer as total_reviews
from public.profiles p
left join public.safety_reviews r on r.target_profile_id = p.id
group by p.id;

-- 9. Triggers automáticos (updated_at e detecção de match mútuo)
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace function public.handle_mutual_match()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  reciprocal_exists boolean;
  target_discreet boolean;
  ordered_a text;
  ordered_b text;
  computed_match_id text;
begin
  if new.direction not in ('right', 'super') then
    return new;
  end if;

  select exists (
    select 1 from public.swipes s
    where s.swiper_id = new.target_id
      and s.target_id = new.swiper_id
      and s.direction in ('right', 'super')
  ) into reciprocal_exists;

  if reciprocal_exists or new.direction = 'super' then
    ordered_a := least(new.swiper_id, new.target_id);
    ordered_b := greatest(new.swiper_id, new.target_id);
    computed_match_id := ordered_a || '__' || ordered_b;

    select coalesce(discreet_mode, false)
    into target_discreet
    from public.profiles
    where id = new.target_id;

    insert into public.matches (id, user_a, user_b, is_super, photo_unlocked)
    values (computed_match_id, ordered_a, ordered_b, (new.direction = 'super'), not target_discreet)
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_swipes_mutual_match on public.swipes;
create trigger trg_swipes_mutual_match
  after insert or update on public.swipes
  for each row execute function public.handle_mutual_match();

-- 10. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.safety_reviews enable row level security;
alter table public.blocks enable row level security;

drop policy if exists "Perfis públicos visíveis para leitura" on public.profiles;
create policy "Perfis públicos visíveis para leitura"
  on public.profiles for select
  using (true);

drop policy if exists "Usuário autenticado cria seu próprio perfil" on public.profiles;
create policy "Usuário autenticado cria seu próprio perfil"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = auth_user_id);

drop policy if exists "Usuário autenticado atualiza apenas seu próprio perfil" on public.profiles;
create policy "Usuário autenticado atualiza apenas seu próprio perfil"
  on public.profiles for update
  to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

drop policy if exists "Swipes do próprio usuário" on public.swipes;
create policy "Swipes do próprio usuário"
  on public.swipes for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = swipes.swiper_id and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = swipes.swiper_id and p.auth_user_id = auth.uid()
    )
  );

drop policy if exists "Matches visíveis aos participantes" on public.matches;
create policy "Matches visíveis aos participantes"
  on public.matches for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where (p.id = matches.user_a or p.id = matches.user_b)
        and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where (p.id = matches.user_a or p.id = matches.user_b)
        and p.auth_user_id = auth.uid()
    )
  );

drop policy if exists "Mensagens visíveis e enviáveis apenas pelos participantes do match" on public.messages;
create policy "Mensagens visíveis e enviáveis apenas pelos participantes do match"
  on public.messages for all
  to authenticated
  using (
    exists (
      select 1 from public.matches m
      join public.profiles p on (p.id = m.user_a or p.id = m.user_b)
      where m.id = messages.match_id and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.matches m
      join public.profiles p on (p.id = m.user_a or p.id = m.user_b)
      where m.id = messages.match_id and p.auth_user_id = auth.uid()
    )
  );

drop policy if exists "Avaliações públicas para leitura" on public.safety_reviews;
create policy "Avaliações públicas para leitura"
  on public.safety_reviews for select
  using (true);

drop policy if exists "Usuários autenticados podem publicar avaliações" on public.safety_reviews;
create policy "Usuários autenticados podem publicar avaliações"
  on public.safety_reviews for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = safety_reviews.author_profile_id and p.auth_user_id = auth.uid()
    )
  );

drop policy if exists "Bloqueios gerenciados pelo próprio usuário" on public.blocks;
create policy "Bloqueios gerenciados pelo próprio usuário"
  on public.blocks for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = blocks.blocker_id and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = blocks.blocker_id and p.auth_user_id = auth.uid()
    )
  );

-- 11. Supabase Realtime para Matches e Chat ao vivo
do $$
begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

-- 12. Planos, Assinaturas e Avulsos Pix (TRÍA Plus, TRÍA Black e Créditos)
alter table public.profiles
  add column if not exists plan_tier text not null default 'free'
    check (plan_tier in ('free', 'plus', 'black'));

alter table public.profiles
  add column if not exists priority_credits integer not null default 0
    check (priority_credits >= 0);

alter table public.profiles
  add column if not exists boost_credits integer not null default 0
    check (boost_credits >= 0);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id text not null references public.profiles(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  plan_tier text not null check (plan_tier in ('plus', 'black')),
  billing_cycle text not null check (billing_cycle in ('monthly', 'quarterly', 'yearly')),
  amount_brl numeric(10,2) not null check (amount_brl > 0),
  payment_method text not null check (payment_method in ('pix', 'card')),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'active', 'cancelled')),
  provider text not null default 'manual_gateway',
  external_reference text not null unique,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.boost_orders (
  id uuid primary key default gen_random_uuid(),
  profile_id text not null references public.profiles(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete set null,
  item_type text not null check (item_type in (
    'priority_pack', 'local_boost', 'verification_fast_track'
  )),
  quantity integer not null default 1 check (quantity > 0),
  amount_brl numeric(10,2) not null check (amount_brl > 0),
  payment_method text not null check (payment_method in ('pix', 'card')),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'active', 'cancelled')),
  provider text not null default 'manual_gateway',
  external_reference text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_profile on public.subscriptions(profile_id, created_at desc);
create index if not exists idx_boost_orders_profile on public.boost_orders(profile_id, created_at desc);

alter table public.subscriptions enable row level security;
alter table public.boost_orders enable row level security;

drop policy if exists "Usuário vê apenas suas assinaturas" on public.subscriptions;
create policy "Usuário vê apenas suas assinaturas"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = auth_user_id);

drop policy if exists "Usuário cria pedido de assinatura pendente" on public.subscriptions;
create policy "Usuário cria pedido de assinatura pendente"
  on public.subscriptions for insert
  to authenticated
  with check (
    auth.uid() = auth_user_id
    and status = 'pending_payment'
  );

drop policy if exists "Usuário vê apenas seus pedidos avulsos" on public.boost_orders;
create policy "Usuário vê apenas seus pedidos avulsos"
  on public.boost_orders for select
  to authenticated
  using (auth.uid() = auth_user_id);

drop policy if exists "Usuário cria pedido avulso pendente" on public.boost_orders;
create policy "Usuário cria pedido avulso pendente"
  on public.boost_orders for insert
  to authenticated
  with check (
    auth.uid() = auth_user_id
    and status = 'pending_payment'
  );

-- 13. Criador, Fundador e Painel de Controle Total (rosspowdark@gmail.com)
-- (E-mails privados ficam protegidos em auth.users, visíveis apenas via RPC do fundador.)
alter table public.profiles
  add column if not exists role text not null default 'member'
    check (role in ('member', 'founder'));

create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') = 'rosspowdark@gmail.com';
$$;

create or replace function public.enforce_founder_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  linked_email text;
begin
  if new.auth_user_id is not null then
    select lower(u.email)
    into linked_email
    from auth.users u
    where u.id = new.auth_user_id;
  end if;

  if coalesce(linked_email, '') = 'rosspowdark@gmail.com' then
    new.role := 'founder';
  else
    new.role := 'member';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_enforce_founder_role on public.profiles;
create trigger trg_profiles_enforce_founder_role
  before insert or update on public.profiles
  for each row execute function public.enforce_founder_role();

update public.profiles p
set role = 'founder'
from auth.users u
where p.auth_user_id = u.id
  and lower(u.email) = 'rosspowdark@gmail.com';

drop policy if exists "Fundador gerencia todos os perfis" on public.profiles;
create policy "Fundador gerencia todos os perfis"
  on public.profiles for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todos os swipes" on public.swipes;
create policy "Fundador vê e gerencia todos os swipes"
  on public.swipes for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todos os matches" on public.matches;
create policy "Fundador vê e gerencia todos os matches"
  on public.matches for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todas as mensagens" on public.messages;
create policy "Fundador vê e gerencia todas as mensagens"
  on public.messages for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador gerencia todas as avaliações" on public.safety_reviews;
create policy "Fundador gerencia todas as avaliações"
  on public.safety_reviews for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todos os bloqueios" on public.blocks;
create policy "Fundador vê e gerencia todos os bloqueios"
  on public.blocks for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador gerencia todas as assinaturas" on public.subscriptions;
create policy "Fundador gerencia todas as assinaturas"
  on public.subscriptions for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

drop policy if exists "Fundador gerencia todos os pedidos avulsos" on public.boost_orders;
create policy "Fundador gerencia todos os pedidos avulsos"
  on public.boost_orders for all to authenticated
  using (public.is_founder()) with check (public.is_founder());

create or replace function public.founder_list_auth_users()
returns table (
  id uuid,
  email text,
  phone text,
  provider text,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.is_founder() then
    raise exception 'Acesso restrito ao Criador e Fundador.';
  end if;

  return query
  select
    u.id,
    u.email::text,
    u.phone::text,
    coalesce(u.raw_app_meta_data ->> 'provider', 'email')::text as provider,
    u.created_at,
    u.last_sign_in_at
  from auth.users u
  order by u.created_at desc
  limit 200;
end;
$$;

revoke all on function public.founder_list_auth_users() from public, anon;
grant execute on function public.founder_list_auth_users() to authenticated;

-- 14. Limpeza de eventuais registros antigos de teste (sem afetar usuários reais)
delete from public.safety_reviews
where author_profile_id in ('seed_author_01', 'seed_author_02', 'seed_author_03');

delete from public.profiles
where id in (
  'prof_sp_01', 'prof_rj_02', 'prof_sc_03',
  'prof_mg_04', 'prof_pr_05', 'prof_df_06', 'prof_ba_07'
);

