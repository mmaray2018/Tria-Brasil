-- =============================================================================
-- ABA 2 — ÍNDICES E VIEW DE AVALIAÇÕES (TRÍA Brasil)
-- Execute em seguida no SQL Editor do Supabase.
-- =============================================================================

create index if not exists idx_profiles_state on public.profiles(state);
create index if not exists idx_profiles_type on public.profiles(type);
create index if not exists idx_profiles_dynamics_gin on public.profiles using gin(dynamics);
create index if not exists idx_profiles_looking_for_gin on public.profiles using gin(looking_for);
create index if not exists idx_swipes_swiper on public.swipes(swiper_id);
create index if not exists idx_swipes_target on public.swipes(target_id);
create index if not exists idx_messages_match on public.messages(match_id, created_at);
create index if not exists idx_reviews_target on public.safety_reviews(target_profile_id, created_at desc);

-- View agregada com médias reais de segurança por perfil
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
