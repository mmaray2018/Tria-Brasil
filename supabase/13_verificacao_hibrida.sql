-- =============================================================================
-- ABA 13 — VERIFICAÇÃO FACIAL HÍBRIDA (AUTOMÁTICA ≥80% + REVISÃO HUMANA)
-- Se compatibilidade facial >= 80% E prova de vida confirmada:
--   -> libera o selo azul automaticamente via função protegida no servidor
--   -> não mantém selfie privada armazenada (mais sigilo)
-- Caso contrário (< 80%, sem prova de vida ou dúvida):
--   -> mantém selfie privada na fila para revisão humana do Fundador.
-- =============================================================================

create or replace function public.guard_selfie_approval()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_auto_flag text := current_setting('tria.allow_auto_selfie', true);
begin
  -- Permite fundador ou a função protegida de auto-aprovação híbrida
  if public.is_founder() or v_auto_flag = '1' then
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

create or replace function public.submit_facial_verification(
  p_profile_id text,
  p_score numeric,
  p_liveness boolean,
  p_selfie_path text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_score numeric;
  v_auto_approved boolean := false;
begin
  if v_uid is null then
    raise exception 'Autenticação necessária.';
  end if;

  select auth_user_id into v_owner
  from public.profiles
  where id = p_profile_id;

  if v_owner is null or v_owner <> v_uid then
    raise exception 'Perfil não pertence ao usuário autenticado.';
  end if;

  if p_score is not null then
    v_score := round(greatest(0, least(100, p_score))::numeric, 2);
  else
    v_score := null;
  end if;

  -- Regra híbrida: aprovação automática apenas com compatibilidade >= 80% + prova de vida
  if v_score is not null and v_score >= 80 and coalesce(p_liveness, false) = true then
    v_auto_approved := true;
    perform set_config('tria.allow_auto_selfie', '1', true);

    update public.profiles
    set
      verified_selfie = true,
      selfie_status = 'approved',
      selfie_path = null,
      face_match_score = v_score,
      face_liveness_ok = true,
      selfie_submitted_at = now(),
      updated_at = now()
    where id = p_profile_id;
  else
    update public.profiles
    set
      verified_selfie = false,
      selfie_status = 'pending',
      selfie_path = p_selfie_path,
      face_match_score = v_score,
      face_liveness_ok = coalesce(p_liveness, false),
      selfie_submitted_at = now(),
      updated_at = now()
    where id = p_profile_id;
  end if;

  return jsonb_build_object(
    'approved', v_auto_approved,
    'status', case when v_auto_approved then 'approved' else 'pending' end,
    'score', v_score,
    'liveness', coalesce(p_liveness, false)
  );
end;
$$;

revoke all on function public.submit_facial_verification(text, numeric, boolean, text) from public;
grant execute on function public.submit_facial_verification(text, numeric, boolean, text) to authenticated;

notify pgrst, 'reload schema';

select 'OK - Verificação facial híbrida ativada' as status;
