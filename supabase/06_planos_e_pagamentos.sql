-- =============================================================================
-- ABA 6 — PLANOS, ASSINATURAS E AVULSOS PIX (TRÍA Brasil)
-- Prepara o banco para monetização via Mercado Pago, Asaas ou Stripe (Pix/Cartão).
-- =============================================================================

alter table public.profiles
  add column if not exists plan_tier text not null default 'free'
    check (plan_tier in ('free', 'plus', 'black'));

alter table public.profiles
  add column if not exists priority_credits integer not null default 0
    check (priority_credits >= 0);

alter table public.profiles
  add column if not exists boost_credits integer not null default 0
    check (boost_credits >= 0);

-- Assinaturas recorrentes (TRÍA Plus e TRÍA Black)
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

-- Compras avulsas (Conexões Prioritárias, Destaque 24h, Verificação Prioritária)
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

-- Políticas RLS: cada usuário lê e cria apenas seus próprios pedidos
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
