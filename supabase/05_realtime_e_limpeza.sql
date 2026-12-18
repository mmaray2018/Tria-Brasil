-- =============================================================================
-- ABA 5 — REALTIME E LIMPEZA DE TESTES (TRÍA Brasil)
-- Ativa tempo real para matches/chat e remove eventuais perfis fake antigos.
-- =============================================================================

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

-- Remove registros antigos de teste (se existirem) sem afetar usuários reais
delete from public.safety_reviews
where author_profile_id in ('seed_author_01', 'seed_author_02', 'seed_author_03');

delete from public.profiles
where id in (
  'prof_sp_01', 'prof_rj_02', 'prof_sc_03',
  'prof_mg_04', 'prof_pr_05', 'prof_df_06', 'prof_ba_07'
);
