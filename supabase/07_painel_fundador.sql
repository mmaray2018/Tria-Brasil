-- =============================================================================
-- ABA 7 — CRIADOR, FUNDADOR E PAINEL DE CONTROLE TOTAL (TRÍA Brasil)
-- Completo e independente: já garante as colunas/tabelas de Planos e Pix (Aba 6)
-- caso você ainda não tenha executado a Aba 6 antes.
-- =============================================================================

-- 0. Garante colunas e tabelas de planos/pedidos (evita erro se a Aba 6 não foi rodada)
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

-- 1. Coluna de papel (role) em public.profiles
alter table public.profiles
  add column if not exists role text not null default 'member'
    check (role in ('member', 'founder'));

-- 2. Função segura que verifica no servidor se quem está logado é o fundador
create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    coalesce(lower(auth.jwt() ->> 'email'), '') = 'rosspowdark@gmail.com'
    or exists (
      select 1
      from auth.users u
      where u.id = auth.uid()
        and lower(u.email) = 'rosspowdark@gmail.com'
    );
$$;

-- 3. Trigger que impede qualquer outro usuário de se promover a fundador
create or replace function public.enforce_founder_role()
returns trigger
language plpgsql
security definer
set search_path = public, auth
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

-- 4. Se o fundador já tiver conta criada, marca automaticamente agora
update public.profiles p
set role = 'founder'
from auth.users u
where p.auth_user_id = u.id
  and lower(u.email) = 'rosspowdark@gmail.com';

-- 5. Garante RLS ativa em todas as tabelas
alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.safety_reviews enable row level security;
alter table public.blocks enable row level security;
alter table public.subscriptions enable row level security;
alter table public.boost_orders enable row level security;

-- 6. Políticas RLS exclusivas do fundador (acesso total de leitura e gestão)
drop policy if exists "Fundador gerencia todos os perfis" on public.profiles;
create policy "Fundador gerencia todos os perfis"
  on public.profiles for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todos os swipes" on public.swipes;
create policy "Fundador vê e gerencia todos os swipes"
  on public.swipes for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todos os matches" on public.matches;
create policy "Fundador vê e gerencia todos os matches"
  on public.matches for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todas as mensagens" on public.messages;
create policy "Fundador vê e gerencia todas as mensagens"
  on public.messages for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador gerencia todas as avaliações" on public.safety_reviews;
create policy "Fundador gerencia todas as avaliações"
  on public.safety_reviews for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador vê e gerencia todos os bloqueios" on public.blocks;
create policy "Fundador vê e gerencia todos os bloqueios"
  on public.blocks for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador gerencia todas as assinaturas" on public.subscriptions;
create policy "Fundador gerencia todas as assinaturas"
  on public.subscriptions for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

drop policy if exists "Fundador gerencia todos os pedidos avulsos" on public.boost_orders;
create policy "Fundador gerencia todos os pedidos avulsos"
  on public.boost_orders for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

-- 7. Função exclusiva do fundador para listar todas as contas (com e-mail e celular privados)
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

-- 8. Permissões explícitas (GRANTs) — corrige erro 42501 "permission denied" em projetos Supabase novos
-- As políticas RLS acima continuam protegendo cada linha por usuário ou fundador.
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table
  public.profiles,
  public.swipes,
  public.matches,
  public.messages,
  public.safety_reviews,
  public.blocks,
  public.subscriptions,
  public.boost_orders
to authenticated;

revoke all on table
  public.swipes,
  public.matches,
  public.messages,
  public.blocks,
  public.subscriptions,
  public.boost_orders
from anon;

revoke all on table public.profiles from anon;
grant select (
  id, name, ages, type, city, state, ddd, distance_km, image_url,
  discreet_mode, verified_phone, verified_selfie, verified_age_18,
  headline, bio, looking_for, dynamics, boundaries, hosting,
  likes_you, created_at
) on table public.profiles to anon;

grant select on table public.safety_reviews to anon;
grant select on table public.profile_safety_scores to anon, authenticated;

revoke all on function public.is_founder() from public, anon;
grant execute on function public.is_founder() to authenticated;

revoke all on function public.founder_list_auth_users() from public, anon;
grant execute on function public.founder_list_auth_users() to authenticated;

-- 9. Recarrega cache do PostgREST imediatamente
notify pgrst, 'reload schema';

-- 10. Verificação rápida exibida no resultado do SQL Editor
select
  'OK - Permissoes liberadas' as status,
  (select count(*) from auth.users) as contas_auth,
  (select count(*) from public.profiles) as perfis,
  (select count(*) from public.subscriptions) as assinaturas,
  (select count(*) from public.boost_orders) as pedidos_pix;
