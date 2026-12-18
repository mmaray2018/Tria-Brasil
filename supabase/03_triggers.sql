-- =============================================================================
-- ABA 3 — TRIGGERS AUTOMÁTICOS (TRÍA Brasil)
-- Atualiza updated_at e cria matches mútuos automaticamente.
-- =============================================================================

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
