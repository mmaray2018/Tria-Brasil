import React from 'react';
import {
  BadgeCheck,
  Compass,
  EyeOff,
  Flame,
  Heart,
  MapPin,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { DiscoveryFilters, Profile } from '../types';

interface ExploreHubProps {
  profiles: Profile[];
  blockedIds: string[];
  myProfileId?: string;
  userState: string;
  onSelectCategory: (filters: DiscoveryFilters) => void;
}

interface ExploreCardItem {
  id: string;
  title: string;
  subtitle: string;
  gradient: string;
  icon: React.ReactNode;
  filters: DiscoveryFilters;
  count: number;
}

const BASE_RESET: DiscoveryFilters = {
  state: 'ALL',
  profileTypes: [],
  maxDistanceKm: 200,
  onlyVerified: false,
  discreetOnly: false,
  minRating: 0,
};

export const ExploreHub: React.FC<ExploreHubProps> = ({
  profiles,
  blockedIds,
  myProfileId,
  userState,
  onSelectCategory,
}) => {
  const pool = profiles.filter(
    (p) => (!myProfileId || p.id !== myProfileId) && !blockedIds.includes(p.id)
  );

  const countMatching = (fn: (p: Profile) => boolean) => pool.filter(fn).length;

  const categories: ExploreCardItem[] = [
    {
      id: 'sp',
      title: 'Só São Paulo',
      subtitle: 'Perfis ativos em SP hoje',
      gradient: 'from-[#FF416C] via-[#9E1C4A] to-[#1A101C]',
      icon: <MapPin className="w-7 h-7 text-white" />,
      filters: { ...BASE_RESET, state: 'SP' },
      count: countMatching((p) => p.state === 'SP'),
    },
    {
      id: 'verified',
      title: 'Selo Azul Verificado',
      subtitle: 'Identidade facial ao vivo aprovada',
      gradient: 'from-[#0EA5E9] via-[#0369A1] to-[#0E1729]',
      icon: <BadgeCheck className="w-7 h-7 text-white" />,
      filters: { ...BASE_RESET, onlyVerified: true },
      count: countMatching((p) => p.verifiedSelfie),
    },
    {
      id: 'casais-hm',
      title: 'Casais H+M',
      subtitle: 'Conexões liberais com sintonia',
      gradient: 'from-[#F97316] via-[#B42318] to-[#1C1214]',
      icon: <Heart className="w-7 h-7 text-white fill-white/80" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal H+M'] },
      count: countMatching((p) => p.type === 'Casal H+M'),
    },
    {
      id: 'casais-lgbt',
      title: 'Casais M+M e H+H',
      subtitle: 'Todos os gêneros e formatos',
      gradient: 'from-[#A855F7] via-[#6B21A8] to-[#161024]',
      icon: <Sparkles className="w-7 h-7 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal M+M', 'Casal H+H'] },
      count: countMatching((p) => p.type === 'Casal M+M' || p.type === 'Casal H+H'),
    },
    {
      id: 'trisal',
      title: 'Trisais',
      subtitle: 'Três pessoas em acordo claro',
      gradient: 'from-[#EC4899] via-[#9D174D] to-[#1D101B]',
      icon: <Flame className="w-7 h-7 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Trisal'] },
      count: countMatching((p) => p.type === 'Trisal'),
    },
    {
      id: 'singles',
      title: 'Solteiros & Não-Binários',
      subtitle: 'Pessoas abertas a novas experiências',
      gradient: 'from-[#10B981] via-[#047857] to-[#0D1A16]',
      icon: <Users className="w-7 h-7 text-white" />,
      filters: {
        ...BASE_RESET,
        profileTypes: ['Mulher Single', 'Homem Single', 'Pessoa Não-Binária'],
      },
      count: countMatching((p) =>
        ['Mulher Single', 'Homem Single', 'Pessoa Não-Binária'].includes(p.type)
      ),
    },
    {
      id: 'discreet',
      title: 'Modo Discreto',
      subtitle: 'Foto protegida até match mútuo',
      gradient: 'from-[#475569] via-[#1E293B] to-[#0C1017]',
      icon: <EyeOff className="w-7 h-7 text-white" />,
      filters: { ...BASE_RESET, discreetOnly: true },
      count: countMatching((p) => p.discreetMode),
    },
    {
      id: 'top-rated',
      title: 'Nota Alta 4.5+',
      subtitle: 'Bem avaliados pela comunidade',
      gradient: 'from-[#F59E0B] via-[#B45309] to-[#1E150A]',
      icon: <Star className="w-7 h-7 text-white fill-white/80" />,
      filters: { ...BASE_RESET, minRating: 4.5 },
      count: countMatching((p) => p.safety.overall >= 4.5),
    },
  ];

  const featuredState = userState && userState !== 'SP' ? userState : null;
  const featuredCount = featuredState ? countMatching((p) => p.state === featuredState) : 0;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FF655B]">
            <Compass className="w-4 h-4" />
            <span>Explorar por vibe</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Escolha quem você quer conhecer hoje
          </h1>
          <p className="text-sm text-zinc-400">
            Toque em qualquer bloco para abrir os cards já filtrados no TRÍA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectCategory(BASE_RESET)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#161922] hover:bg-[#1E222E] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer whitespace-nowrap"
        >
          Ver todo o Brasil ({pool.length})
        </button>
      </div>

      {featuredState && (
        <button
          type="button"
          onClick={() => onSelectCategory({ ...BASE_RESET, state: featuredState })}
          className="w-full p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-[#FD297B]/25 via-[#1C1420] to-[#12141A] border border-white/10 hover:border-[#FF5864]/50 text-left flex items-center justify-between gap-4 transition-all active:scale-[0.99] cursor-pointer"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#FF655B]">Sua região</p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Perfis em {featuredState}
            </h2>
            <p className="text-xs text-zinc-300">
              {featuredCount} {featuredCount === 1 ? 'perfil disponível' : 'perfis disponíveis'} no
              seu estado agora
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl tria-gradient flex items-center justify-center text-white shrink-0">
            <MapPin className="w-6 h-6" />
          </div>
        </button>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.filters)}
            className={`group relative aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br ${cat.gradient} border border-white/10 hover:border-white/30 text-left p-4 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer`}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10 pointer-events-none" />

            <div className="relative flex items-center justify-between gap-2">
              <div className="w-11 h-11 rounded-2xl bg-black/25 backdrop-blur-sm border border-white/15 flex items-center justify-center">
                {cat.icon}
              </div>
              <span className="font-mono-num text-xs font-bold text-white/90">
                {cat.count}
              </span>
            </div>

            <div className="relative space-y-1">
              <h2 className="font-display text-base sm:text-lg font-bold text-white leading-tight group-hover:text-white">
                {cat.title}
              </h2>
              <p className="text-xs text-white/75 leading-snug line-clamp-2">
                {cat.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
