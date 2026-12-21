import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flag,
  Heart,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { DiscoveryFilters, Profile, SafetyReview } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

const STATE_NAMES: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
};

const REPORT_REASONS = [
  'Assédio ou desrespeito',
  'Perfil falso ou golpe',
  'Vazamento de foto ou print',
  'Menor de 18 anos / conteúdo ilegal',
  'Outro motivo',
];

interface SwipeDeckProps {
  profiles: Profile[];
  reviews: SafetyReview[];
  hasRealProfiles: boolean;
  showingExample: boolean;
  filters: DiscoveryFilters;
  userCity: string;
  userState: string;
  notifyRegionalNew: boolean;
  onChangeStateFilter: (stateCode: string) => void;
  onEnableRegionalAlerts: () => Promise<void> | void;
  onToggleExample: (show: boolean) => void;
  canUndo: boolean;
  onSwipe: (profile: Profile, direction: 'left' | 'right' | 'super') => void;
  onUndo: () => void;
  onResetDeck: () => void;
  onBlockProfile: (profileId: string, reason?: string) => void;
  onOpenReviewsTab: (profileId: string) => void;
  onOpenFilters: () => void;
}

export const SwipeDeck: React.FC<SwipeDeckProps> = ({
  profiles,
  reviews,
  hasRealProfiles,
  showingExample,
  filters,
  userCity,
  userState,
  notifyRegionalNew,
  onChangeStateFilter,
  onEnableRegionalAlerts,
  onToggleExample,
  canUndo,
  onSwipe,
  onUndo,
  onResetDeck,
  onBlockProfile,
  onOpenReviewsTab,
  onOpenFilters,
}) => {
  const currentProfile = profiles[0] ?? null;
  const nextProfile = profiles[1] ?? null;

  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | 'super' | null>(null);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [blockConfirmId, setBlockConfirmId] = useState<string | null>(null);
  const [reportOpenId, setReportOpenId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [alertBusy, setAlertBusy] = useState(false);

  const regionLabel =
    filters.state !== 'ALL'
      ? `${STATE_NAMES[filters.state] ?? filters.state} (${filters.state})`
      : `${userCity}, ${userState}`;

  const renderQuickFilters = () => (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeStateFilter('ALL')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
            filters.state === 'ALL'
              ? 'bg-white/10 border-white/25 text-white'
              : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-white'
          }`}
        >
          Todo o Brasil
        </button>
        <button
          type="button"
          onClick={() => onChangeStateFilter(filters.state === 'SP' ? 'ALL' : 'SP')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
            filters.state === 'SP'
              ? 'bg-[#FF453A] border-[#FF453A] text-white'
              : 'bg-[#12141A] border-[#FF453A]/35 text-zinc-200 hover:border-[#FF453A]'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>Só SP</span>
        </button>
        {userState && userState !== 'SP' && (
          <button
            type="button"
            onClick={() => onChangeStateFilter(filters.state === userState ? 'ALL' : userState)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              filters.state === userState
                ? 'bg-[#FF453A] border-[#FF453A] text-white'
                : 'bg-[#12141A] border-white/[0.08] text-zinc-300 hover:text-white'
            }`}
          >
            Só {userState}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenFilters}
        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#12141A] hover:bg-[#1B1F2A] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
        <span>Filtros</span>
      </button>
    </div>
  );

  const handleActivateRegionalAlert = async () => {
    setAlertBusy(true);
    try {
      await onEnableRegionalAlerts();
    } finally {
      setAlertBusy(false);
    }
  };

  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const swipeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (swipeTimerRef.current) {
        window.clearTimeout(swipeTimerRef.current);
      }
    };
  }, []);

  // Reset mobile drawer when card changes
  useEffect(() => {
    setMobileDetailsOpen(false);
    setBlockConfirmId(null);
    setReportOpenId(null);
  }, [currentProfile?.id]);

  const triggerSwipe = (direction: 'left' | 'right' | 'super') => {
    if (!currentProfile || exitDirection) return;
    setExitDirection(direction);
    swipeTimerRef.current = window.setTimeout(() => {
      onSwipe(currentProfile, direction);
      setExitDirection(null);
      setDragOffset({ x: 0, y: 0 });
    }, 180);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentProfile || exitDirection) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipe('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipe('right');
      } else if (e.key === ' ') {
        e.preventDefault();
        triggerSwipe('super');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitDirection) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startPosRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPosRef.current) return;
    setDragOffset({
      x: e.clientX - startPosRef.current.x,
      y: e.clientY - startPosRef.current.y,
    });
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    startPosRef.current = null;

    if (dragOffset.x > 95) {
      triggerSwipe('right');
    } else if (dragOffset.x < -95) {
      triggerSwipe('left');
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  if (!currentProfile) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-8">
        {renderQuickFilters()}
        <div className="max-w-2xl mx-auto py-8 sm:py-12 text-center">
          <div className="p-8 sm:p-10 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1B1F2A] border border-[#38BDF8]/25 flex items-center justify-center text-[#38BDF8]">
              <Bell className="w-7 h-7" />
            </div>
            <div className="space-y-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                Você é um dos primeiros de {regionLabel} no TRÍA 💜
              </h2>
              <p className="text-sm text-zinc-300 max-w-md mx-auto leading-relaxed">
                Quer ser avisado quando entrarem novos perfis verificados da sua região?
              </p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Não exibimos perfis falsos. Os avisos são discretos e não mostram conteúdo sensível
                na tela bloqueada.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={alertBusy || notifyRegionalNew}
                onClick={() => void handleActivateRegionalAlert()}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  notifyRegionalNew
                    ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 cursor-default'
                    : 'bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] cursor-pointer'
                }`}
              >
                {notifyRegionalNew ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Aviso regional ativado</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4" />
                    <span>{alertBusy ? 'Ativando...' : 'Ativar aviso discreto'}</span>
                  </>
                )}
              </button>

              {filters.state !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => onChangeStateFilter('ALL')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B1F2A] hover:bg-[#252A38] border border-white/10 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Ver todo o Brasil
                </button>
              )}

              {hasRealProfiles ? (
                <button
                  type="button"
                  onClick={onResetDeck}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B1F2A] hover:bg-[#252A38] border border-white/10 text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  Recarregar perfis
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onToggleExample(true)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B1F2A] hover:bg-[#252A38] border border-white/10 text-zinc-200 text-sm font-medium transition-colors cursor-pointer"
                >
                  Ver 1 perfil de exemplo
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const profileReviews = reviews.filter((r) => r.targetProfileId === currentProfile.id);

  const computedTransform = (() => {
    if (exitDirection === 'right') {
      return 'translate3d(420px, 24px, 0) rotate(14deg)';
    }
    if (exitDirection === 'left') {
      return 'translate3d(-420px, 24px, 0) rotate(-14deg)';
    }
    if (exitDirection === 'super') {
      return 'translate3d(0, -340px, 0) scale(0.96)';
    }
    return `translate3d(${dragOffset.x}px, ${dragOffset.y * 0.22}px, 0) rotate(${dragOffset.x * 0.045}deg)`;
  })();

  const computedOpacity = exitDirection ? 0 : 1;
  const likeStampOpacity =
    exitDirection === 'right' ? 1 : Math.min(1, Math.max(0, (dragOffset.x - 24) / 80));
  const passStampOpacity =
    exitDirection === 'left' ? 1 : Math.min(1, Math.max(0, (-dragOffset.x - 24) / 80));

  const renderCardMedia = (profile: Profile) => {
    const showFallback = !profile.imageUrl || failedImages[profile.id] || profile.discreetMode;

    if (!showFallback && profile.imageUrl) {
      return (
        <img
          src={profile.imageUrl}
          alt={`${profile.name}, ${profile.type} em ${profile.city}`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() =>
            setFailedImages((prev) => ({
              ...prev,
              [profile.id]: true,
            }))
          }
          className="w-full h-full object-cover select-none pointer-events-none"
        />
      );
    }

    const initials = profile.name
      .split(/[\s&]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');

    return (
      <div className="w-full h-full bg-gradient-to-br from-[#191C26] via-[#11131A] to-[#0B0C10] flex flex-col items-center justify-center p-8 text-center select-none">
        <div className="w-24 h-24 rounded-full border border-white/15 bg-[#1E222E] flex items-center justify-center mb-5">
          <span className="font-display text-2xl font-bold text-zinc-200 tracking-wider">
            {initials || 'TR'}
          </span>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 mb-2">
          <EyeOff className="w-4 h-4 text-[#FF453A]" />
          <span>Modo Discreto Ativo</span>
        </div>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-xs leading-relaxed">
          Identidade protegida. Foto original liberada automaticamente após o Match mútuo.
        </p>
      </div>
    );
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-8">
      {renderQuickFilters()}
      {!showingExample && profiles.length <= 3 && !notifyRegionalNew && (
        <div className="mb-5 p-3.5 rounded-xl bg-[#12141A] border border-[#38BDF8]/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-zinc-200">
            Você é um dos primeiros de <strong className="text-white">{regionLabel}</strong> no
            TRÍA 💜 Quer ser avisado quando entrarem novos perfis verificados da sua região?
          </span>
          <button
            type="button"
            disabled={alertBusy}
            onClick={() => void handleActivateRegionalAlert()}
            className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] font-bold whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{alertBusy ? 'Ativando...' : 'Avisar quando chegar'}</span>
          </button>
        </div>
      )}
      {showingExample && currentProfile.isExample && (
        <div className="mb-5 p-3.5 rounded-xl bg-[#161922] border border-amber-400/25 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-zinc-200">
            Visualizando <strong className="text-amber-300">1 perfil de exemplo</strong> para
            demonstrar o layout e as avaliações de segurança.
          </span>
          <button
            type="button"
            onClick={() => onToggleExample(false)}
            className="text-zinc-300 hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Fechar exemplo
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Center: Tinder-style Swipe Card + Action Controls */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full max-w-[420px] h-[500px] sm:h-[540px] select-none touch-none">
            {/* Next card preview underneath */}
            {nextProfile && (
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-3xl overflow-hidden bg-[#12141A] border border-white/[0.06] scale-[0.96] translate-y-2 opacity-60 pointer-events-none"
              >
                {renderCardMedia(nextProfile)}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              </div>
            )}

            {/* Active draggable card */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                transform: computedTransform,
                opacity: computedOpacity,
                transition: isDragging
                  ? 'none'
                  : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease-out',
              }}
              className="absolute inset-0 rounded-3xl overflow-hidden bg-[#12141A] border border-white/10 shadow-2xl cursor-grab active:cursor-grabbing"
            >
              {renderCardMedia(currentProfile)}

              {/* Measured scrim for WCAG AA legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-[#090A0D]/35 to-transparent pointer-events-none" />

              {/* Live Drag Stamp: CURTIR */}
              <div
                style={{ opacity: likeStampOpacity }}
                className="absolute top-7 left-6 px-4 py-1.5 rounded-lg border-2 border-emerald-400 text-emerald-400 font-display text-xl font-bold tracking-wider -rotate-12 pointer-events-none bg-black/40 backdrop-blur-xs"
              >
                CURTIR
              </div>

              {/* Live Drag Stamp: PASSAR */}
              <div
                style={{ opacity: passStampOpacity }}
                className="absolute top-7 right-6 px-4 py-1.5 rounded-lg border-2 border-[#FF453A] text-[#FF453A] font-display text-xl font-bold tracking-wider rotate-12 pointer-events-none bg-black/40 backdrop-blur-xs"
              >
                PASSAR
              </div>

              {/* Card Bottom Content (Zero-Pill Metadata) */}
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 pointer-events-none space-y-2.5">
                {currentProfile.isExample && (
                  <p className="text-[11px] font-semibold text-amber-300">
                    Perfil de exemplo · apenas demonstração visual
                  </p>
                )}
                <div className="flex items-center justify-between gap-3 text-xs font-medium text-zinc-200">
                  {currentProfile.verifiedSelfie ? (
                    <VerifiedBadge
                      label={currentProfile.isExample ? 'Exemplo verificado' : 'Verificado'}
                      size="md"
                    />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-zinc-400">
                      <ShieldCheck className="w-4 h-4 shrink-0 text-zinc-500" />
                      <span>
                        {currentProfile.isExample ? 'Perfil de exemplo' : 'Em verificação'}
                      </span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-white">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span>{currentProfile.safety.overall.toFixed(1)}</span>
                    <span className="text-zinc-400">
                      ({currentProfile.safety.totalReviews} aval.)
                    </span>
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white leading-tight flex flex-wrap items-center gap-2">
                    <span>{currentProfile.name}</span>
                    {currentProfile.verifiedSelfie && (
                      <VerifiedBadge label="" size="md" />
                    )}
                    <span className="font-mono-num font-medium text-zinc-300 text-lg">
                      {currentProfile.ages}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-300 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF453A] shrink-0" />
                    <span>
                      {currentProfile.type} · {currentProfile.city}, {currentProfile.state} (DDD{' '}
                      {currentProfile.ddd}) · {currentProfile.distanceKm} km
                    </span>
                  </p>
                </div>

                <p className="text-sm text-zinc-200 line-clamp-2 leading-snug">
                  {currentProfile.headline}
                </p>
              </div>
            </div>
          </div>

          {/* Tactile Action Bar (48px+ touch targets) */}
          <div className="w-full max-w-[420px] mt-5 flex items-center justify-between gap-3 px-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Desfazer último swipe"
              title="Desfazer"
              className={`min-h-[48px] min-w-[48px] rounded-full border border-white/10 flex items-center justify-center transition-colors ${
                canUndo
                  ? 'bg-[#14171F] hover:bg-[#1D212D] text-amber-400 cursor-pointer'
                  : 'bg-[#101218] text-zinc-600 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => triggerSwipe('left')}
              aria-label="Passar perfil"
              title="Passar (Seta esquerda)"
              className="min-h-[56px] min-w-[56px] rounded-full bg-[#14171F] hover:bg-[#231618] border border-white/10 hover:border-[#FF453A]/60 text-[#FF453A] flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            >
              <X className="w-7 h-7" />
            </button>

            <button
              type="button"
              onClick={() => triggerSwipe('super')}
              aria-label="Conexão Prioritária"
              title="Conexão Prioritária (Espaço)"
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#14171F] hover:bg-[#1C2333] border border-white/10 hover:border-sky-400/60 text-sky-400 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            >
              <Zap className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => triggerSwipe('right')}
              aria-label="Curtir perfil"
              title="Curtir (Seta direita)"
              className="min-h-[56px] min-w-[56px] rounded-full bg-[#FF453A] hover:bg-[#FF5B52] text-white flex items-center justify-center shadow-lg shadow-[#FF453A]/20 transition-all active:scale-95 cursor-pointer"
            >
              <Heart className="w-7 h-7 fill-current" />
            </button>

            <button
              type="button"
              onClick={() => setMobileDetailsOpen((v) => !v)}
              aria-label="Ver detalhes e avaliações"
              className="lg:hidden min-h-[48px] min-w-[48px] rounded-full bg-[#14171F] hover:bg-[#1D212D] border border-white/10 text-zinc-200 flex items-center justify-center cursor-pointer"
            >
              {mobileDetailsOpen ? (
                <ChevronUp className="w-5 h-5" />
              ) : (
                <ChevronDown className="w-5 h-5" />
              )}
            </button>
          </div>

          <p className="hidden lg:block text-[11px] text-zinc-500 mt-3">
            Atalhos: ← Passar · → Curtir · Espaço Conexão Prioritária · Arraste o card
          </p>
        </div>

        {/* Right Column (Desktop Always Visible, Mobile Toggleable): Profile Depth & Safety Proof */}
        <div
          className={`lg:col-span-7 space-y-5 ${
            mobileDetailsOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Bio & Desires */}
          <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-4">
              <div>
                <p className="text-xs text-zinc-400">
                  {currentProfile.type} · {currentProfile.city}, {currentProfile.state}
                </p>
                <h3 className="font-display text-xl font-bold text-white mt-0.5">
                  Sobre {currentProfile.name}
                </h3>
              </div>

              <div className="flex items-center gap-3 text-xs font-medium">
                {currentProfile.verifiedSelfie && (
                  <VerifiedBadge label="Facial aprovada" size="sm" />
                )}
                {currentProfile.verifiedPhone && (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    DDD +{currentProfile.ddd}
                  </span>
                )}
              </div>
            </div>

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
              {currentProfile.bio}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1 text-sm">
              <div>
                <p className="text-xs font-medium text-zinc-400 mb-1">Busca conexões com</p>
                <p className="text-zinc-100">{currentProfile.lookingFor.join(' · ')}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-400 mb-1">Local & Discrição</p>
                <p className="text-zinc-100">{currentProfile.hosting}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-400 mb-1">Dinâmicas abertas</p>
                <p className="text-zinc-100">{currentProfile.dynamics.join(' · ')}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-400 mb-1">Limites combinados</p>
                <p className="text-zinc-100">{currentProfile.boundaries}</p>
              </div>
            </div>
          </div>

          {/* Safety & Credibility Scorecard */}
          <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Índice de Segurança e Credibilidade
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Baseado em {currentProfile.safety.totalReviews} avaliações de encontros reais
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="font-mono-num text-2xl font-bold text-white">
                  {currentProfile.safety.overall.toFixed(1)}
                </span>
                <span className="font-mono-num text-xs text-zinc-400"> / 5.0</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: 'Consentimento & Limites', val: currentProfile.safety.consent },
                { label: 'Fidelidade às Fotos', val: currentProfile.safety.photoAccuracy },
                { label: 'Discrição & Sigilo', val: currentProfile.safety.discretion },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="p-3.5 rounded-xl bg-[#0B0C10] border border-white/[0.06] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">{metric.label}</span>
                    <span className="font-mono-num font-semibold text-white">
                      {metric.val.toFixed(1)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${(metric.val / 5) * 100}%` }}
                      className="h-full bg-emerald-400 rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Verified Reviews Preview */}
            {profileReviews.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-zinc-400">
                    Relatos recentes da comunidade
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenReviewsTab(currentProfile.id)}
                    className="text-xs font-medium text-[#FF453A] hover:underline cursor-pointer"
                  >
                    Ver painel de avaliações
                  </button>
                </div>
                {profileReviews.slice(0, 2).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-[#0B0C10] border border-white/[0.06] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-zinc-200">
                        {rev.authorName} · {rev.authorType} · {rev.authorCity}
                      </span>
                      <span className="font-mono-num text-zinc-400">{rev.createdAt}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Block / Report Action */}
            <div className="pt-3 flex flex-col gap-3 border-t border-white/[0.07]">
              {blockConfirmId === currentProfile.id ? (
                <div className="w-full flex flex-wrap items-center justify-between gap-3 text-xs p-3 rounded-xl bg-[#0B0C10] border border-[#FF453A]/30">
                  <span className="text-zinc-200">
                    Bloquear <strong className="text-white">{currentProfile.name}</strong>? Essa
                    pessoa some da descoberta, dos matches e não pode mandar mensagem.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setBlockConfirmId(null)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBlockProfile(currentProfile.id);
                        setBlockConfirmId(null);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer"
                    >
                      Confirmar bloqueio
                    </button>
                  </div>
                </div>
              ) : reportOpenId === currentProfile.id ? (
                <div className="w-full space-y-2.5 p-3.5 rounded-xl bg-[#0B0C10] border border-[#FF453A]/30 text-xs">
                  <p className="text-zinc-200 font-medium">
                    Denunciar e bloquear <strong className="text-white">{currentProfile.name}</strong>
                  </p>
                  <select
                    aria-label="Motivo da denúncia"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#12141A] border border-white/10 text-zinc-100 text-xs focus:border-[#FF453A] focus:outline-none"
                  >
                    {REPORT_REASONS.map((reason) => (
                      <option key={reason} value={reason} className="bg-[#12141A]">
                        {reason}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReportOpenId(null)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBlockProfile(currentProfile.id, `Denúncia: ${reportReason}`);
                        setReportOpenId(null);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer"
                    >
                      Enviar denúncia e bloquear
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-zinc-500">
                    Viu algo suspeito ou falta de respeito?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBlockConfirmId(null);
                        setReportReason(REPORT_REASONS[0]);
                        setReportOpenId(currentProfile.id);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#191C24] hover:bg-[#2A171A] border border-white/10 hover:border-[#FF453A]/40 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 hover:text-[#FF6961] transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>Denunciar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportOpenId(null);
                        setBlockConfirmId(currentProfile.id);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#191C24] hover:bg-[#2A171A] border border-white/10 hover:border-[#FF453A]/40 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 hover:text-[#FF6961] transition-colors cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Bloquear</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
