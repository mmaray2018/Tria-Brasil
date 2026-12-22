import React, { useState } from 'react';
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
import exploreSpImg from '../assets/images/explore_sp_skyline_1797980702597.jpg';
import exploreVerifiedImg from '../assets/images/explore_verified_blue_1797980702983.jpg';
import exploreCasaisHmImg from '../assets/images/profile_casal_sp_1797608662333.jpg';
import exploreCasaisLgbtImg from '../assets/images/explore_casais_lgbt_1797980704448.jpg';
import exploreTrisalImg from '../assets/images/profile_trisal_curitiba_1797608661043.jpg';
import exploreSinglesImg from '../assets/images/explore_singles_editorial_1797980703308.jpg';
import exploreDiscreetImg from '../assets/images/explore_discreet_mood_1797980704073.jpg';
import exploreTopRatedImg from '../assets/images/explore_top_rated_1797980704611.jpg';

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
  image: string;
  imagePosition: string;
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
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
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
      image: exploreSpImg,
      imagePosition: 'object-center',
      icon: <MapPin className="w-6 h-6 text-white" />,
      filters: { ...BASE_RESET, state: 'SP' },
      count: countMatching((p) => p.state === 'SP'),
    },
    {
      id: 'verified',
      title: 'Selo Azul Verificado',
      subtitle: 'Identidade facial ao vivo aprovada',
      gradient: 'from-[#0EA5E9] via-[#0369A1] to-[#0E1729]',
      image: exploreVerifiedImg,
      imagePosition: 'object-[center_20%]',
      icon: <BadgeCheck className="w-6 h-6 text-[#38BDF8]" />,
      filters: { ...BASE_RESET, onlyVerified: true },
      count: countMatching((p) => p.verifiedSelfie),
    },
    {
      id: 'casais-hm',
      title: 'Casais H+M',
      subtitle: 'Conexões liberais com sintonia',
      gradient: 'from-[#F97316] via-[#B42318] to-[#1C1214]',
      image: exploreCasaisHmImg,
      imagePosition: 'object-[center_20%]',
      icon: <Heart className="w-6 h-6 text-white fill-white/80" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal H+M'] },
      count: countMatching((p) => p.type === 'Casal H+M'),
    },
    {
      id: 'casais-lgbt',
      title: 'Casais M+M e H+H',
      subtitle: 'Todos os gêneros e formatos',
      gradient: 'from-[#A855F7] via-[#6B21A8] to-[#161024]',
      image: exploreCasaisLgbtImg,
      imagePosition: 'object-[center_20%]',
      icon: <Sparkles className="w-6 h-6 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal M+M', 'Casal H+H'] },
      count: countMatching((p) => p.type === 'Casal M+M' || p.type === 'Casal H+H'),
    },
    {
      id: 'trisal',
      title: 'Trisais',
      subtitle: 'Três pessoas em acordo claro',
      gradient: 'from-[#EC4899] via-[#9D174D] to-[#1D101B]',
      image: exploreTrisalImg,
      imagePosition: 'object-[center_20%]',
      icon: <Flame className="w-6 h-6 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Trisal'] },
      count: countMatching((p) => p.type === 'Trisal'),
    },
    {
      id: 'singles',
      title: 'Solteiros & Não-Binários',
      subtitle: 'Pessoas abertas a novas experiências',
      gradient: 'from-[#10B981] via-[#047857] to-[#0D1A16]',
      image: exploreSinglesImg,
      imagePosition: 'object-[center_20%]',
      icon: <Users className="w-6 h-6 text-white" />,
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
      image: exploreDiscreetImg,
      imagePosition: 'object-center',
      icon: <EyeOff className="w-6 h-6 text-white" />,
      filters: { ...BASE_RESET, discreetOnly: true },
      count: countMatching((p) => p.discreetMode),
    },
    {
      id: 'top-rated',
      title: 'Nota Alta 4.5+',
      subtitle: 'Bem avaliados pela comunidade',
      gradient: 'from-[#F59E0B] via-[#B45309] to-[#1E150A]',
      image: exploreTopRatedImg,
      imagePosition: 'object-center',
      icon: <Star className="w-6 h-6 text-amber-300 fill-amber-300/80" />,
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
            Toque em qualquer bloco para abrir os cards já filtrados no Trisal Brasil.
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
        {categories.map((cat) => {
          const showPhoto = Boolean(cat.image) && !failedImages[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.filters)}
              className={`group relative aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br ${cat.gradient} border border-white/10 hover:border-white/35 text-left p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer shadow-lg shadow-black/40`}
            >
              {showPhoto && (
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [cat.id]: true }))
                  }
                  className={`absolute inset-0 w-full h-full object-cover ${cat.imagePosition} transition-transform duration-300 ease-out group-hover:scale-105`}
                />
              )}

              <div
                className={`absolute inset-0 pointer-events-none ${
                  showPhoto
                    ? 'bg-gradient-to-t from-black/90 via-black/35 to-black/35'
                    : 'bg-gradient-to-t from-black/75 via-transparent to-black/15'
                }`}
              />

              <div className="relative flex items-center justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-sm">
                  {cat.icon}
                </div>
                <span className="font-mono-num text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  {cat.count}
                </span>
              </div>

              <div className="relative space-y-1">
                <h2 className="font-display text-base sm:text-lg font-bold text-white leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {cat.title}
                </h2>
                <p className="text-xs text-white/85 leading-snug line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  {cat.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
