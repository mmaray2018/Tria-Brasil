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
  round(coalesce(avg(r.consent_score), 5.0)::numeric, 1) as consent_score,
  round(coalesce(avg(r.photo_accuracy_score), 5.0)::numeric, 1) as photo_accuracy_score,
  round(coalesce(avg(r.discretion_score), 5.0)::numeric, 1) as discretion_score,
  round(coalesce(avg((r.consent_score + r.photo_accuracy_score + r.discretion_score) / 3.0), 5.0)::numeric, 1) as overall_score,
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

-- 12. Dados iniciais verificados (Brasil)
insert into public.profiles (
  id, name, ages, type, city, state, ddd, distance_km, image_url,
  discreet_mode, verified_phone, verified_selfie, verified_age_18,
  headline, bio, looking_for, dynamics, boundaries, hosting, likes_you
) values
(
  'prof_sp_01', 'Camila & Rafael', '28 e 31', 'Casal H+M', 'São Paulo', 'SP', '11', 4,
  '/src/assets/images/profile_casal_sp_1797608662333.jpg',
  false, true, true, true,
  'Pinheiros · Química real, drinks antes e liberdade total',
  'Juntos há 4 anos, buscamos uma mulher ou pessoa não-binária para noites intensas em São Paulo, sem pressa e com respeito absoluto.',
  array['Mulher Single', 'Pessoa Não-Binária'],
  array['Menage Feminino (H+M+M)', 'Encontros Casuais Diretos', 'Trisal Contínuo'],
  'Somente com preservativo, zero fotos no encontro e comunicação franca antes.',
  'Apartamento próprio em Pinheiros ou suíte reservada',
  true
),
(
  'prof_rj_02', 'Marina Vasconcelos', '27', 'Mulher Single', 'Rio de Janeiro', 'RJ', '21', 7,
  '/src/assets/images/profile_single_rj_1797608660057.jpg',
  false, true, true, true,
  'Ipanema · Direta ao ponto, bissexual e bem resolvida',
  'Curto casais com sintonia verdadeira e zero insegurança. Adoro tensão sexual construída numa boa conversa com gin tônica.',
  array['Casal H+M', 'Casal M+M', 'Trisal'],
  array['Menage Feminino (H+M+M)', 'Encontros Casuais Diretos'],
  'Exijo verificação por selfie e encontro inicial em bar movimentado ou hotel.',
  'Prefiro hotel na Zona Sul',
  true
),
(
  'prof_sc_03', 'Luana & Thiago', '30 e 33', 'Casal H+M', 'Florianópolis', 'SC', '48', 11,
  '/src/assets/images/profile_casal_floripa_1797608660316.jpg',
  false, true, true, true,
  'Lagoa da Conceição · Abertos a menage masculino ou feminino',
  'Vivemos sem tabus. Procuramos homens ou mulheres confiantes, educados e com energia leve para experiências a três.',
  array['Homem Single', 'Mulher Single'],
  array['Menage Masculino (H+M+H)', 'Menage Feminino (H+M+M)', 'Encontros Casuais Diretos'],
  'Tudo combinado antes em voz alta. Respeito total ao ritmo dos três.',
  'Casa reservada na Lagoa ou Jurerê',
  true
),
(
  'prof_mg_04', 'Bruno Andrade', '32', 'Homem Single', 'Belo Horizonte', 'MG', '31', 6,
  '/src/assets/images/profile_single_bh_1797608662489.jpg',
  false, true, true, true,
  'Savassi · Experiente em dinâmicas H+M+H, discreto e atento',
  'Arquiteto, tranquilo e muito focado no prazer e no conforto do casal. Sei ler o clima e manter sigilo absoluto.',
  array['Casal H+M', 'Trisal'],
  array['Menage Masculino (H+M+H)', 'Experiência para Iniciantes'],
  'Total discrição profissional, zero contato não solicitado após o encontro.',
  'Apartamento discreto no Lourdes',
  true
),
(
  'prof_pr_05', 'Bia, Pedro & Júlia', '28, 31 e 29', 'Trisal', 'Curitiba', 'PR', '41', 9,
  '/src/assets/images/profile_trisal_curitiba_1797608661043.jpg',
  false, true, true, true,
  'Batel · Trisal formado buscando conexões maduras',
  'Estamos juntos há 2 anos e gostamos de expandir a energia em noites especiais com outros casais ou singles.',
  array['Casal H+M', 'Mulher Single', 'Homem Single'],
  array['Troca & Swing Consensual', 'Encontros Casuais Diretos', 'Trisal Contínuo'],
  'Sem celular à vista durante o encontro. Exames recentes obrigatórios.',
  'Cobertura no Batel',
  false
),
(
  'prof_df_06', 'Fernanda & Lucas', '34 e 36', 'Casal H+M', 'Brasília', 'DF', '61', 14,
  null,
  true, true, true, true,
  'Asa Sul · Sigilo máximo, foto liberada após o match',
  'Atuamos no setor público e optamos pelo Modo Discreto no feed. Buscamos terceira pessoa de confiança para encontros envolventes e frequentes em Brasília ou São Paulo.',
  array['Mulher Single', 'Homem Single'],
  array['Menage Feminino (H+M+M)', 'Menage Masculino (H+M+H)'],
  'Sigilo absoluto. Chamada de vídeo rápida antes de marcar presencial.',
  'Hotel 5 estrelas no Setor Hoteleiro',
  true
),
(
  'prof_ba_07', 'Clara & Yasmin', '26 e 28', 'Casal M+M', 'Salvador', 'BA', '71', 8,
  null,
  true, true, true, true,
  'Barra · Casal de mulheres buscando terceira pessoa livre',
  'Queremos explorar novas sensações com uma mulher ou um homem leve, respeitoso e sem preconceitos. Preferimos começar com um café ou drink na Barra para sentir a química.',
  array['Mulher Single', 'Homem Single'],
  array['Encontros Casuais Diretos', 'Experiência para Iniciantes'],
  'Ritmo conduzido por nós duas. Zero pressão.',
  'Apartamento com vista para o mar na Barra',
  true
)
on conflict (id) do nothing;

insert into public.safety_reviews (
  target_profile_id, author_profile_id, author_name, author_type, author_city,
  consent_score, photo_accuracy_score, discretion_score, comment, highlights, verified_interaction
)
select * from (values
  (
    'prof_sp_01', 'seed_author_01', 'Larissa M.', 'Mulher Single', 'São Paulo, SP',
    5.0, 5.0, 5.0,
    'Conversa super objetiva antes do encontro. Chegando lá eram exatamente como nas fotos, deixaram tudo leve e respeitaram cada limite combinado.',
    array['Limites 100% respeitados', 'Fotos fiéis ao encontro', 'Ambiente seguro e confortável'],
    true
  ),
  (
    'prof_rj_02', 'seed_author_02', 'André & Paula', 'Casal H+M', 'Rio de Janeiro, RJ',
    5.0, 5.0, 5.0,
    'Nossa primeira experiência a três e a Marina conduziu com muita naturalidade e clareza. Segurança total do início ao fim.',
    array['Comunicação direta e clara', 'Discrição absoluta', 'Pontualidade e higiene'],
    true
  ),
  (
    'prof_mg_04', 'seed_author_03', 'Renata & Caio', 'Casal H+M', 'Belo Horizonte, MG',
    5.0, 5.0, 5.0,
    'Extremamente educado, elegante e discreto. Soube respeitar nossos sinais sem nenhuma insistência. Repetimos duas vezes.',
    array['Discrição absoluta', 'Limites 100% respeitados', 'Pontualidade e higiene'],
    true
  )
) as v(
  target_profile_id, author_profile_id, author_name, author_type, author_city,
  consent_score, photo_accuracy_score, discretion_score, comment, highlights, verified_interaction
)
where not exists (
  select 1 from public.safety_reviews existing
  where existing.author_profile_id = v.author_profile_id
    and existing.target_profile_id = v.target_profile_id
);
