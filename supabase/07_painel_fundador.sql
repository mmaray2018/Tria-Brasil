-- =============================================================================
-- ABA 7 — CRIADOR, FUNDADOR E PAINEL DE CONTROLE TOTAL (TRÍA Brasil)
-- Acesso exclusivo para rosspowdark@gmail.com validado pelo JWT do Supabase Auth.
-- =============================================================================

-- 1. Coluna de papel (role) em public.profiles
-- (E-mails privados ficam protegidos em auth.users, visíveis apenas via RPC do fundador.)
alter table public.profiles
  add column if not exists role text not null default 'member'
    check (role in ('member', 'founder'));

-- 2. Função segura que verifica no servidor se quem está logado é o fundador
create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') = 'rosspowdark@gmail.com';
$$;

-- 3. Trigger que impede qualquer outro usuário de se promover a fundador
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

-- 4. Se o fundador já tiver conta criada, marca automaticamente agora
update public.profiles p
set role = 'founder'
from auth.users u
where p.auth_user_id = u.id
  and lower(u.email) = 'rosspowdark@gmail.com';

-- 5. Políticas RLS exclusivas do fundador (acesso total de leitura e gestão)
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

-- 6. Função exclusiva do fundador para listar todas as contas (com e-mail e celular privados)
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
