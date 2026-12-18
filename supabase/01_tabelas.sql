-- =============================================================================
-- ABA 1 — TABELAS PRINCIPAIS (TRÍA Brasil)
-- Execute primeiro no SQL Editor do Supabase.
-- =============================================================================

create extension if not exists "pgcrypto";

-- Perfis (Casais, Singles e Trisais no Brasil)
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

-- Swipes (Curtidas, Passes e Conexões Prioritárias)
create table if not exists public.swipes (
  id uuid primary key default gen_random_uuid(),
  swiper_id text not null references public.profiles(id) on delete cascade,
  target_id text not null references public.profiles(id) on delete cascade,
  direction text not null check (direction in ('left', 'right', 'super')),
  created_at timestamptz not null default now(),
  unique (swiper_id, target_id)
);

-- Matches mútuos
create table if not exists public.matches (
  id text primary key,
  user_a text not null references public.profiles(id) on delete cascade,
  user_b text not null references public.profiles(id) on delete cascade,
  is_super boolean not null default false,
  photo_unlocked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_a, user_b)
);

-- Mensagens do Chat
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id text not null references public.matches(id) on delete cascade,
  sender_id text not null,
  content text not null,
  created_at timestamptz not null default now()
);

-- Avaliações de Segurança & Credibilidade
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

-- Bloqueios e Denúncias
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id text not null references public.profiles(id) on delete cascade,
  blocked_id text not null references public.profiles(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id)
);
