-- =============================================================================
-- ABA 12 — VERIFICAÇÃO FACIAL EM TEMPO REAL + APROVAÇÃO HUMANA (TRÍA Brasil)
-- Guarda a pontuação real de compatibilidade facial (0–100%), prova de vida
-- e data de envio da selfie, visíveis apenas para o dono e o fundador.
-- =============================================================================

alter table public.profiles
  add column if not exists face_match_score numeric(5,2)
    check (face_match_score is null or (face_match_score >= 0 and face_match_score <= 100));

alter table public.profiles
  add column if not exists face_liveness_ok boolean not null default false;

alter table public.profiles
  add column if not exists selfie_submitted_at timestamptz;

-- Reforça o trigger da Aba 11 para impedir auto-aprovação ou manipulação de selo
create or replace function public.guard_selfie_approval()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if public.is_founder() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.verified_selfie := false;
    if new.selfie_status not in ('none', 'pending') then
      new.selfie_status := 'none';
    end if;
    if new.face_match_score is not null then
      new.face_match_score := greatest(0, least(100, new.face_match_score));
    end if;
  elsif tg_op = 'UPDATE' then
    if new.selfie_status = 'approved' and old.selfie_status is distinct from 'approved' then
      new.selfie_status := 'pending';
    end if;
    if new.verified_selfie = true and old.verified_selfie is distinct from true then
      new.verified_selfie := false;
    end if;
    if new.face_match_score is not null then
      new.face_match_score := greatest(0, least(100, new.face_match_score));
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_selfie on public.profiles;
create trigger trg_profiles_guard_selfie
  before insert or update on public.profiles
  for each row execute function public.guard_selfie_approval();

notify pgrst, 'reload schema';

select 'OK - Verificação facial e aprovação humana ativadas' as status;
