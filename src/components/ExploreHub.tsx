import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Compass,
  EyeOff,
  Flame,
  Heart,
  MapPin,
  Share2,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { DiscoveryFilters, Profile } from '../types';
import exploreSpImg from '../assets/images/explore_sp_skyline_1797980702597.jpg';
import exploreVerifiedImg from '../assets/images/explore_verified_blue_1797980702983.jpg';
import exploreCasaisHmImg from '../assets/images/profile_casal_sp_1797608662333.jpg';
import exploreCasaisMmImg from '../assets/images/explore_casais_mm_1798013423284.jpg';
import exploreCasaisHhImg from '../assets/images/explore_casais_lgbt_1797980704448.jpg';
import exploreTrisalImg from '../assets/images/profile_trisal_curitiba_1797608661043.jpg';
import exploreSinglesImg from '../assets/images/explore_singles_editorial_1797980703308.jpg';
import exploreDiscreetImg from '../assets/images/explore_discreet_mood_1797980704073.jpg';
import exploreTopRatedImg from '../assets/images/explore_top_rated_1797980704611.jpg';

const SITE_INVITE_URL = 'https://www.trisalbrasil.com/';

interface ExploreHubProps {
  profiles: Profile[];
  blockedIds: string[];
  swipedIds?: string[];
  myProfileId?: string;
  userState?: string;
  isLoadingProfiles?: boolean;
  onRetryLoad?: () => void;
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
  unseen: number;
  emptyHint: string;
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
  swipedIds = [],
  myProfileId,
  isLoadingProfiles = false,
  onRetryLoad,
  onSelectCategory,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [inviteCopied, setInviteCopied] = useState(false);

  const hiddenByBlockCount = profiles.filter(
    (p) => (!myProfileId || p.id !== myProfileId) && blockedIds.includes(p.id)
  ).length;

  const pool = profiles.filter(
    (p) => (!myProfileId || p.id !== myProfileId) && !blockedIds.includes(p.id)
  );

  const countMatching = (fn: (p: Profile) => boolean) => {
    const matched = pool.filter(fn);
    return {
      count: matched.length,
      unseen: matched.filter((p) => !swipedIds.includes(p.id)).length,
    };
  };

  const spStats = countMatching((p) => p.state === 'SP');

  const handleInviteFriends = async () => {
    const text =
      'Conheça o Trisal Brasil (18+ · Beta Gratuito): conexões consensuais com Selo Azul ao vivo, Modo Discreto e foco em respeito.';
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Trisal Brasil',
          text,
          url: SITE_INVITE_URL,
        });
        return;
      }
    } catch {
      // User cancelled native share sheet or unsupported — fall through to copy
    }
    try {
      await navigator.clipboard.writeText(`${text} ${SITE_INVITE_URL}`);
      setInviteCopied(true);
      window.setTimeout(() => setInviteCopied(false), 2600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const formatCategories: ExploreCardItem[] = [
    {
      id: 'casais-hm',
      title: 'Casais H+M',
      subtitle: 'Conexões liberais com sintonia',
      gradient: 'from-[#F97316] via-[#B42318] to-[#1C1214]',
      image: exploreCasaisHmImg,
      imagePosition: 'object-[center_20%]',
      icon: <Heart className="w-5 h-5 text-white fill-white/80" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal H+M'] },
      emptyHint: 'Seja o 1º casal aqui',
      ...countMatching((p) => p.type === 'Casal H+M'),
    },
    {
      id: 'casais-mm',
      title: 'Casais M+M',
      subtitle: 'Duas mulheres em conexão real',
      gradient: 'from-[#EC4899] via-[#A21CAF] to-[#1E0E20]',
      image: exploreCasaisMmImg,
      imagePosition: 'object-[center_55%]',
      icon: <Sparkles className="w-5 h-5 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal M+M'] },
      emptyHint: 'Seja o 1º casal aqui',
      ...countMatching((p) => p.type === 'Casal M+M'),
    },
    {
      id: 'casais-hh',
      title: 'Casais H+H',
      subtitle: 'Dois homens em conexão real',
      gradient: 'from-[#A855F7] via-[#6B21A8] to-[#161024]',
      image: exploreCasaisHhImg,
      imagePosition: 'object-[center_45%]',
      icon: <Sparkles className="w-5 h-5 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Casal H+H'] },
      emptyHint: 'Seja o 1º casal aqui',
      ...countMatching((p) => p.type === 'Casal H+H'),
    },
    {
      id: 'trisal',
      title: 'Trisais',
      subtitle: 'Três pessoas em acordo claro',
      gradient: 'from-[#E11D48] via-[#9D174D] to-[#1D101B]',
      image: exploreTrisalImg,
      imagePosition: 'object-[center_20%]',
      icon: <Flame className="w-5 h-5 text-white" />,
      filters: { ...BASE_RESET, profileTypes: ['Trisal'] },
      emptyHint: 'Seja o 1º trisal aqui',
      ...countMatching((p) => p.type === 'Trisal'),
    },
    {
      id: 'singles',
      title: 'Solteiros & Não-Binários',
      subtitle: 'Pessoas abertas a novas experiências',
      gradient: 'from-[#10B981] via-[#047857] to-[#0D1A16]',
      image: exploreSinglesImg,
      imagePosition: 'object-[center_20%]',
      icon: <Users className="w-5 h-5 text-white" />,
      filters: {
        ...BASE_RESET,
        profileTypes: ['Mulher Single', 'Homem Single', 'Pessoa Não-Binária'],
      },
      emptyHint: 'Seja o 1º perfil aqui',
      ...countMatching((p) =>
        ['Mulher Single', 'Homem Single', 'Pessoa Não-Binária'].includes(p.type)
      ),
    },
  ];

  const filterCategories: ExploreCardItem[] = [
    {
      id: 'verified',
      title: 'Selo Azul Verificado',
      subtitle: 'Identidade facial ao vivo aprovada',
      gradient: 'from-[#0EA5E9] via-[#0369A1] to-[#0E1729]',
      image: exploreVerifiedImg,
      imagePosition: 'object-[center_20%]',
      icon: <BadgeCheck className="w-6 h-6 text-[#38BDF8]" />,
      filters: { ...BASE_RESET, onlyVerified: true },
      emptyHint: 'Em crescimento no beta',
      ...countMatching((p) => p.verifiedSelfie),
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
      emptyHint: 'Em crescimento no beta',
      ...countMatching((p) => p.discreetMode),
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
      emptyHint: 'Liberado após matches reais',
      ...countMatching((p) => p.safety.overall >= 4.5),
    },
  ];

  const renderCountPill = (count: number, regionLabel?: string) => {
    if (isLoadingProfiles) {
      return (
        <span
          title="Carregando perfis…"
          className="font-mono-num text-xs font-bold text-white px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/25 shadow-sm"
        >
          …
        </span>
      );
    }

    if (count === 0) {
      return (
        <span
          title={`Ainda sem perfis em ${regionLabel ?? 'esta categoria'} — espaço aberto para os primeiros cadastros`}
          className="text-[11px] font-semibold text-white/90 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 shadow-sm whitespace-nowrap"
        >
          Em breve
        </span>
      );
    }

    return (
      <span
        title={`${count} ${count === 1 ? 'perfil nesta categoria' : 'perfis nesta categoria'}`}
        className="font-mono-num text-xs font-bold text-white px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/25 shadow-sm"
      >
        {count}
      </span>
    );
  };

  const renderStatusHint = (cat: { count: number; unseen: number; emptyHint: string }) => {
    if (isLoadingProfiles) return null;
    if (cat.count === 0) {
      return (
        <p className="text-[11px] font-medium text-[#FF9EA6]/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {cat.emptyHint}
        </p>
      );
    }
    if (cat.unseen === cat.count) return null;
    if (cat.unseen === 0) {
      return (
        <p className="text-[11px] font-medium text-zinc-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          Todos vistos por você
        </p>
      );
    }
    return (
      <p className="text-[11px] font-medium text-[#FF9EA6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
        {cat.unseen} {cat.unseen === 1 ? 'novo para ver' : 'novos para ver'}
      </p>
    );
  };

  const renderCard = (cat: ExploreCardItem, extraClass = '') => {
    const showPhoto = Boolean(cat.image) && !failedImages[cat.id];
    return (
      <button
        key={cat.id}
        type="button"
        onClick={() => onSelectCategory(cat.filters)}
        className={`group relative rounded-2xl overflow-hidden bg-gradient-to-br ${cat.gradient} border border-white/10 hover:border-white/35 text-left p-3.5 sm:p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer shadow-lg shadow-black/40 ${extraClass}`}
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
              ? 'bg-gradient-to-t from-black/92 via-black/35 to-black/35'
              : 'bg-gradient-to-t from-black/75 via-transparent to-black/15'
          }`}
        />

        <div className="relative flex items-center justify-between gap-2">
          <div className="w-9 h-9 rounded-xl bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-sm shrink-0">
            {cat.icon}
          </div>
          {renderCountPill(cat.count, cat.title)}
        </div>

        <div className="relative space-y-1 pt-4">
          <h3 className="font-display text-base font-bold text-white leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {cat.title}
          </h3>
          <p className="text-[11px] sm:text-xs text-white/85 leading-snug line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {cat.subtitle}
          </p>
          {renderStatusHint(cat)}
        </div>
      </button>
    );
  };

  const showSpPhoto = !failedImages.sp;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:py-8 space-y-7">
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
            Cadastros abertos para todo o Brasil, com destaque de lançamento em São Paulo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectCategory(BASE_RESET)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#161922] hover:bg-[#1E222E] border border-white/10 text-xs font-semibold text-zinc-100 cursor-pointer whitespace-nowrap flex items-center gap-2"
        >
          <span>Ver todo o Brasil</span>
          <span className="font-mono-num px-2 py-0.5 rounded-full bg-white/10 text-white">
            {isLoadingProfiles ? '…' : pool.length}
          </span>
        </button>
      </div>

      {isLoadingProfiles && (
        <div className="px-4 py-2.5 rounded-xl bg-[#12141A] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
          <span>Sincronizando as quantidades reais de perfis…</span>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold cursor-pointer"
            >
              Atualizar agora
            </button>
          )}
        </div>
      )}

      {!isLoadingProfiles && hiddenByBlockCount > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-[#12141A] border border-amber-500/25 text-xs text-amber-200/90">
          {hiddenByBlockCount}{' '}
          {hiddenByBlockCount === 1
            ? 'perfil está oculto pela sua lista de bloqueios neste aparelho.'
            : 'perfis estão ocultos pela sua lista de bloqueios neste aparelho.'}
        </div>
      )}

      {/* Regional spotlight — strictly São Paulo during launch phase */}
      <button
        type="button"
        onClick={() => onSelectCategory({ ...BASE_RESET, state: 'SP' })}
        className="group relative w-full min-h-[148px] sm:min-h-[164px] rounded-2xl overflow-hidden bg-gradient-to-r from-[#FF416C] via-[#9E1C4A] to-[#1A101C] border border-[#FF5864]/45 hover:border-[#FF5864]/80 text-left p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 active:scale-[0.99] cursor-pointer shadow-lg shadow-black/40"
      >
        {showSpPhoto && (
          <img
            src={exploreSpImg}
            alt="Só São Paulo — destaque atual do Trisal Brasil"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedImages((prev) => ({ ...prev, sp: true }))}
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/35 pointer-events-none" />

        <div className="relative flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-[#FF655B]/40 text-xs font-semibold text-[#FF8A80]">
            <MapPin className="w-3.5 h-3.5" />
            <span>Destaque atual · São Paulo</span>
          </div>
          {renderCountPill(spStats.count, 'São Paulo')}
        </div>

        <div className="relative flex items-end justify-between gap-4 pt-6">
          <div className="space-y-1 max-w-xl">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              Só São Paulo
            </h2>
            <p className="text-xs sm:text-sm text-white/85 leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Foco de divulgação nesta fase. Qualquer pessoa de outros estados pode se cadastrar e aparecer em Ver todo o Brasil.
            </p>
            {renderStatusHint({
              ...spStats,
              emptyHint: 'Seja um dos primeiros em São Paulo',
            })}
          </div>
          <div className="w-10 h-10 rounded-xl tria-gradient flex items-center justify-center text-white shrink-0 shadow-md transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowRight className="w-5 h-5" />
          </div>
        </div>
      </button>

      {/* Section 1: Mutually exclusive profile formats */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Por formato de conexão
          </h2>
          <p className="text-xs text-zinc-400">
            Cada perfil entra em apenas um formato
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {formatCategories.map((cat, idx) =>
            renderCard(
              cat,
              idx === 4
                ? 'col-span-2 sm:col-span-2 lg:col-span-1 aspect-[16/9] sm:aspect-[16/9] lg:aspect-[3/4]'
                : 'aspect-[3/4]'
            )
          )}
        </div>
      </div>

      {/* Section 2: Combinable trust & style highlights */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Por segurança e estilo
          </h2>
          <p className="text-xs text-zinc-400">
            Filtros combináveis — um perfil pode estar em mais de um
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
          {filterCategories.map((cat, idx) =>
            renderCard(
              cat,
              idx === 2 ? 'col-span-2 sm:col-span-1 aspect-[16/9] sm:aspect-[3/4]' : 'aspect-[3/4]'
            )
          )}
        </div>
      </div>

      {/* Early-community invite card shown while the real user base is growing */}
      {!isLoadingProfiles && pool.length < 15 && (
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-[#FD297B]/15 via-[#12141A] to-[#12141A] border border-[#FF5864]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <p className="text-xs font-semibold text-[#FF8A80]">
              Fase inicial · Beta Gratuito
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Traga pessoas reais para a comunidade
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Quanto mais casais, trisais e solteiros de confiança entrarem agora, melhores ficam os matches em São Paulo e no resto do Brasil.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleInviteFriends()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl tria-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {inviteCopied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Convite copiado!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Convidar pessoas</span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
};
