-- =============================================================================
-- ABA 17 — MATCH REAL, CURTIDAS RECEBIDAS ("QUEM TE CURTIU") E CHAT EM TEMPO REAL
-- Pode executar com segurança no SQL Editor do Supabase (idempotente).
-- Não apaga nem altera nenhum dado existente.
-- =============================================================================

-- 1) Índice rápido para buscar quem curtiu cada perfil
create index if not exists idx_swipes_target_direction
  on public.swipes(target_id, direction, created_at desc);

-- 2) Garante que o trigger de match mútuo existe e ignora pares bloqueados
create or replace function public.handle_mutual_match()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  reciprocal_exists boolean;
  is_blocked boolean;
  target_discreet boolean;
  ordered_a text;
  ordered_b text;
  computed_match_id text;
begin
  if new.direction not in ('right', 'super') then
    return new;
  end if;

  -- Nunca criar match se houver bloqueio em qualquer direção
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = new.swiper_id and b.blocked_id = new.target_id)
       or (b.blocker_id = new.target_id and b.blocked_id = new.swiper_id)
  ) into is_blocked;

  if is_blocked then
    return new;
  end if;

  -- Verifica curtida recíproca real ('right' ou 'super')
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
    values (
      computed_match_id,
      ordered_a,
      ordered_b,
      (new.direction = 'super'),
      not target_discreet
    )
    on conflict (id) do update
      set is_super = public.matches.is_super or excluded.is_super;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_swipes_mutual_match on public.swipes;
create trigger trg_swipes_mutual_match
  after insert or update on public.swipes
  for each row execute function public.handle_mutual_match();

-- 3) Cria matches que já eram recíprocos antes desta atualização (retroativo seguro)
insert into public.matches (id, user_a, user_b, is_super, photo_unlocked)
select distinct
  least(s1.swiper_id, s1.target_id) || '__' || greatest(s1.swiper_id, s1.target_id) as id,
  least(s1.swiper_id, s1.target_id) as user_a,
  greatest(s1.swiper_id, s1.target_id) as user_b,
  (s1.direction = 'super' or s2.direction = 'super') as is_super,
  not (coalesce(pa.discreet_mode, false) or coalesce(pb.discreet_mode, false)) as photo_unlocked
from public.swipes s1
join public.swipes s2
  on s1.swiper_id = s2.target_id
 and s1.target_id = s2.swiper_id
join public.profiles pa on pa.id = least(s1.swiper_id, s1.target_id)
join public.profiles pb on pb.id = greatest(s1.swiper_id, s1.target_id)
where s1.direction in ('right', 'super')
  and s2.direction in ('right', 'super')
  and not exists (
    select 1 from public.blocks b
    where (b.blocker_id = s1.swiper_id and b.blocked_id = s1.target_id)
       or (b.blocker_id = s1.target_id and b.blocked_id = s1.swiper_id)
  )
on conflict (id) do nothing;

-- 4) Função segura para o usuário ver APENAS quem curtiu o próprio perfil
-- (sem abrir a tabela swipes para ninguém ver curtidas de outras pessoas)
drop function if exists public.get_incoming_likes();
create or replace function public.get_incoming_likes()
returns table (
  swiper_id text,
  direction text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  with me as (
    select id from public.profiles where auth_user_id = auth.uid() limit 1
  )
  select s.swiper_id, s.direction, s.created_at
  from public.swipes s
  cross join me
  where s.target_id = me.id
    and s.swiper_id <> me.id
    and s.direction in ('right', 'super')
    -- Esconde quem já virou match
    and not exists (
      select 1 from public.matches m
      where m.id = least(me.id, s.swiper_id) || '__' || greatest(me.id, s.swiper_id)
    )
    -- Esconde quem você já passou ('left') ou curtiu
    and not exists (
      select 1 from public.swipes mine
      where mine.swiper_id = me.id
        and mine.target_id = s.swiper_id
        and mine.direction = 'left'
    )
    -- Esconde pares bloqueados em qualquer direção
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = me.id and b.blocked_id = s.swiper_id)
         or (b.blocker_id = s.swiper_id and b.blocked_id = me.id)
    )
  order by (s.direction = 'super') desc, s.created_at desc
  limit 100;
$$;

revoke all on function public.get_incoming_likes() from public;
grant execute on function public.get_incoming_likes() to authenticated;

-- 5) Ativa leitura segura para o usuário ver os próprios swipes já feitos
-- (evita reaparecer perfil já curtido ao trocar de celular)
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;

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

-- 6) Garante atualização em tempo real no chat e nos matches (seguro se já estiver ativo)
do $$
begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object or undefined_object then
  null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object or undefined_object then
  null;
end $$;
