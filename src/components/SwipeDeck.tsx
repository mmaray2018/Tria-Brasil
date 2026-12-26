import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Flag,
  Heart,
  Info,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
  Zap,
} from 'lucide-react';
import {
  getPublicIdentityLabel,
  INCLUSION_STATEMENT,
  QUICK_DISCOVERY_TYPES,
  sanitizePronouns,
  STANDARD_REPORT_REASONS,
} from '../lib/inclusion';
import { getReciprocalPresenceBadge, isNoteActive } from '../lib/presence';
import {
  DiscoveryFilters,
  PresenceMode,
  Profile,
  ProfileType,
  SafetyReview,
} from '../types';
import { FounderVipBadge } from './FounderVipBadge';
import { PrideBadge } from './PrideBadge';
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

const REPORT_REASONS = STANDARD_REPORT_REASONS;

function getProfilePhotos(profile: Profile | null): string[] {
  if (!profile) return [];
  const raw = Array.isArray(profile.photos) ? profile.photos.filter(Boolean) : [];
  if (raw.length > 0) return raw.slice(0, 6);
  return profile.imageUrl ? [profile.imageUrl] : [];
}

interface SwipeDeckProps {
  profiles: Profile[];
  reviews: SafetyReview[];
  hasRealProfiles: boolean;
  showingExample: boolean;
  filters: DiscoveryFilters;
  userName?: string;
  userPhotoUrl?: string | null;
  userCity: string;
  userState: string;
  notifyRegionalNew: boolean;
  viewerPresenceMode?: PresenceMode;
  onChangeStateFilter: (stateCode: string) => void;
  onChangeProfileTypes?: (types: ProfileType[]) => void;
  onEnableRegionalAlerts: () => Promise<void> | void;
  onToggleExample: (show: boolean) => void;
  canUndo: boolean;
  onSwipe: (profile: Profile, direction: 'left' | 'right' | 'super') => void;
  onUndo: () => void;
  onResetDeck: () => void;
  onBoostClick?: () => void;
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
  userName = 'Você',
  userPhotoUrl = null,
  userCity,
  userState,
  notifyRegionalNew,
  viewerPresenceMode = 'active_today',
  onChangeStateFilter,
  onChangeProfileTypes,
  onEnableRegionalAlerts,
  onToggleExample,
  canUndo,
  onSwipe,
  onUndo,
  onResetDeck,
  onBoostClick,
  onBlockProfile,
  onOpenReviewsTab,
  onOpenFilters,
}) => {
  const currentProfile = profiles[0] ?? null;
  const nextProfile = profiles[1] ?? null;
  const thirdProfile = profiles[2] ?? null;

  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | 'super' | null>(null);
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [blockConfirmId, setBlockConfirmId] = useState<string | null>(null);
  const [reportOpenId, setReportOpenId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [alertBusy, setAlertBusy] = useState(false);

  const startPosRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const swipeTimerRef = useRef<number | null>(null);

  const currentPhotos = useMemo(() => getProfilePhotos(currentProfile), [currentProfile]);
  const safePhotoIndex = currentPhotos.length > 0 ? Math.min(photoIndex, currentPhotos.length - 1) : 0;
  const profileReviews = useMemo(
    () => (currentProfile ? reviews.filter((r) => r.targetProfileId === currentProfile.id) : []),
    [reviews, currentProfile?.id]
  );

  const regionLabel =
    filters.state !== 'ALL'
      ? `${STATE_NAMES[filters.state] ?? filters.state} (${filters.state})`
      : `${userCity}, ${userState}`;

  useEffect(() => {
    return () => {
      if (swipeTimerRef.current) {
        window.clearTimeout(swipeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setProfileExpanded(false);
    setPhotoIndex(0);
    setBlockConfirmId(null);
    setReportOpenId(null);
    setReportDetails('');
  }, [currentProfile?.id]);

  const triggerSwipe = (direction: 'left' | 'right' | 'super') => {
    if (!currentProfile || exitDirection) return;
    setProfileExpanded(false);
    setExitDirection(direction);
    swipeTimerRef.current = window.setTimeout(() => {
      onSwipe(currentProfile, direction);
      setExitDirection(null);
      setDragOffset({ x: 0, y: 0 });
    }, 200);
  };

  const stepPhoto = (delta: 1 | -1) => {
    if (currentPhotos.length <= 1) return;
    setPhotoIndex((prev) => {
      const next = prev + delta;
      if (next < 0) return currentPhotos.length - 1;
      if (next >= currentPhotos.length) return 0;
      return next;
    });
  };

  // Full Tinder Web keyboard shortcuts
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
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (profileExpanded) {
          setProfileExpanded(false);
        } else {
          triggerSwipe('super');
        }
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setProfileExpanded((v) => !v);
      } else if (e.key === 'Escape' && profileExpanded) {
        e.preventDefault();
        setProfileExpanded(false);
      } else if (e.key === ' ') {
        e.preventDefault();
        if (currentPhotos.length > 1) {
          stepPhoto(1);
        } else {
          triggerSwipe('super');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitDirection || profileExpanded) return;
    const tag = (e.target as HTMLElement).closest('button');
    if (tag) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startPosRef.current = { x: e.clientX, y: e.clientY, moved: false };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPosRef.current) return;
    const dx = e.clientX - startPosRef.current.x;
    const dy = e.clientY - startPosRef.current.y;
    if (Math.hypot(dx, dy) > 8) {
      startPosRef.current.moved = true;
    }
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPosRef.current) return;
    const { moved } = startPosRef.current;
    setIsDragging(false);
    startPosRef.current = null;

    if (!moved) {
      // Tap left/right side of card to cycle photo carousel (classic Tinder gesture)
      if (currentPhotos.length > 1) {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = e.clientX - rect.left;
        if (relX < rect.width * 0.42) {
          stepPhoto(-1);
        } else if (relX > rect.width * 0.58) {
          stepPhoto(1);
        } else {
          setProfileExpanded(true);
        }
      }
      setDragOffset({ x: 0, y: 0 });
      return;
    }

    if (dragOffset.x > 95) {
      triggerSwipe('right');
    } else if (dragOffset.x < -95) {
      triggerSwipe('left');
    } else if (dragOffset.y < -115 && Math.abs(dragOffset.x) < 100) {
      triggerSwipe('super');
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const handleActivateRegionalAlert = async () => {
    setAlertBusy(true);
    try {
      await onEnableRegionalAlerts();
    } finally {
      setAlertBusy(false);
    }
  };

  const toggleQuickProfileType = (profileType: ProfileType) => {
    if (!onChangeProfileTypes) return;
    const exists = filters.profileTypes.includes(profileType);
    const next = exists
      ? filters.profileTypes.filter((t) => t !== profileType)
      : [...filters.profileTypes, profileType];
    onChangeProfileTypes(next);
  };

  const renderQuickFilters = () => (
    <div className="w-full max-w-[440px] mx-auto mb-2 lg:mb-3 shrink-0">
      {/* Mobile / tablet: single clean scrollable row (no duplicate Filtros button, no scrollbar) */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 lg:hidden"
        aria-label="Filtrar descoberta"
      >
        <button
          type="button"
          onClick={() => onChangeStateFilter('ALL')}
          className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
            filters.state === 'ALL'
              ? 'bg-white/15 border-white/25 text-white'
              : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-white'
          }`}
        >
          <MapPin className="w-3 h-3 shrink-0 text-[#FF5864]" />
          <span>Todo o Brasil</span>
        </button>
        {filters.state !== 'ALL' && (
          <button
            type="button"
            onClick={() => onChangeStateFilter('ALL')}
            title="Limpar filtro de estado e voltar para todo o Brasil"
            className="min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold border border-[#FF5864]/50 bg-[#FF5864]/15 text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {STATE_NAMES[filters.state] ?? filters.state} ×
          </button>
        )}
        {onChangeProfileTypes && (
          <>
            <span aria-hidden="true" className="w-px h-4 bg-white/12 shrink-0 mx-0.5" />
            <button
              type="button"
              onClick={() => onChangeProfileTypes([])}
              className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.profileTypes.length === 0
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-white'
              }`}
            >
              Todos
            </button>
            {QUICK_DISCOVERY_TYPES.map((item) => {
              const active = filters.profileTypes.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => toggleQuickProfileType(item.value)}
                  className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF5864]/20 border-[#FF5864] text-white'
                      : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </>
        )}
      </div>

      {/* Desktop (lg+): 2 neat rows since top Header is hidden */}
      <div className="hidden lg:block space-y-2">
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeStateFilter('ALL')}
              className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                filters.state === 'ALL'
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-white'
              }`}
            >
              <MapPin className="w-3 h-3 shrink-0 text-[#FF5864]" />
              <span>Todo o Brasil</span>
            </button>
            {filters.state !== 'ALL' && (
              <button
                type="button"
                onClick={() => onChangeStateFilter('ALL')}
                title="Limpar filtro de estado e voltar para todo o Brasil"
                className="min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold border border-[#FF5864]/50 bg-[#FF5864]/15 text-white whitespace-nowrap cursor-pointer"
              >
                {STATE_NAMES[filters.state] ?? filters.state} ×
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenFilters}
            className="min-h-[34px] px-3 py-1 rounded-full bg-[#12141A] hover:bg-[#1B1F2A] border border-white/[0.08] text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF5864]" />
            <span>Filtros</span>
          </button>
        </div>

        {onChangeProfileTypes && (
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            aria-label="Filtrar por tipo de perfil ou casal"
          >
            <button
              type="button"
              onClick={() => onChangeProfileTypes([])}
              className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.profileTypes.length === 0
                  ? 'bg-white/15 border-white/25 text-white'
                  : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-white'
              }`}
            >
              Todos
            </button>
            {QUICK_DISCOVERY_TYPES.map((item) => {
              const active = filters.profileTypes.includes(item.value);
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => toggleQuickProfileType(item.value)}
                  className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FF5864]/20 border-[#FF5864] text-white'
                      : 'bg-[#12141A] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  // Tinder-style Radar Pulse Empty State
  if (!currentProfile) {
    const userInitials = userName
      .split(/[\s&]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');

    return (
      <section className="h-full min-h-[calc(100vh-7rem)] lg:min-h-screen flex flex-col justify-center px-4 pt-4 pb-24 lg:py-8">
        {renderQuickFilters()}

        <div className="max-w-md mx-auto w-full text-center space-y-6">
          {/* Animated Radar Ring around user avatar */}
          <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-4 rounded-full border border-[#FF5864]/45 bg-[#FF5864]/10 animate-tria-radar"
            />
            <span
              aria-hidden="true"
              className="absolute inset-4 rounded-full border border-[#FD297B]/40 bg-[#FD297B]/10 animate-tria-radar-delayed"
            />
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-white/25 bg-[#191C26] shadow-2xl flex items-center justify-center">
              {userPhotoUrl && !failedImages['radar_me'] ? (
                <img
                  src={userPhotoUrl}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((p) => ({ ...p, radar_me: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-xl font-bold text-white">
                  {userInitials || 'TR'}
                </span>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-7 rounded-3xl bg-[#12141A] border border-white/[0.08] space-y-4">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-white leading-snug">
                Você é um dos primeiros de {regionLabel} no Trisal Brasil
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                Quer ser avisado quando entrarem novos perfis verificados da sua região?
              </p>
              <p className="text-xs text-zinc-500">
                Não criamos perfis falsos. Os avisos são discretos (no máximo 1 por dia).
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                disabled={alertBusy || notifyRegionalNew}
                onClick={() => void handleActivateRegionalAlert()}
                className={`w-full min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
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

              <div className="flex flex-wrap items-center justify-center gap-2">
                {filters.state !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => onChangeStateFilter('ALL')}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#1B1F2A] hover:bg-[#252A38] border border-white/10 text-white text-xs font-semibold cursor-pointer"
                  >
                    Ver todo o Brasil
                  </button>
                )}

                {hasRealProfiles ? (
                  <button
                    type="button"
                    onClick={onResetDeck}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#1B1F2A] hover:bg-[#252A38] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
                  >
                    Recarregar perfis
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleExample(true)}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#1B1F2A] hover:bg-[#252A38] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
                  >
                    Ver 1 perfil de exemplo
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-zinc-400 text-center leading-relaxed px-2">
            {INCLUSION_STATEMENT}
          </p>
        </div>
      </section>
    );
  }

  // Real-time card drag math (next cards smoothly rise up as active card moves!)
  const dragMagnitude = Math.min(1, Math.hypot(dragOffset.x, dragOffset.y) / 140);
  const nextScale = 0.965 + dragMagnitude * 0.035;
  const nextTranslateY = 6 - dragMagnitude * 6;
  const thirdScale = 0.93 + dragMagnitude * 0.035;
  const thirdTranslateY = 12 - dragMagnitude * 6;

  const computedTransform = (() => {
    if (exitDirection === 'right') {
      return 'translate3d(520px, 32px, 0) rotate(18deg)';
    }
    if (exitDirection === 'left') {
      return 'translate3d(-520px, 32px, 0) rotate(-18deg)';
    }
    if (exitDirection === 'super') {
      return 'translate3d(0, -480px, 0) scale(0.94)';
    }
    return `translate3d(${dragOffset.x}px, ${dragOffset.y * 0.65}px, 0) rotate(${dragOffset.x * 0.048}deg)`;
  })();

  const likeStampOpacity =
    exitDirection === 'right' ? 1 : Math.min(1, Math.max(0, (dragOffset.x - 28) / 80));
  const passStampOpacity =
    exitDirection === 'left' ? 1 : Math.min(1, Math.max(0, (-dragOffset.x - 28) / 80));
  const superStampOpacity =
    exitDirection === 'super'
      ? 1
      : Math.min(1, Math.max(0, (-dragOffset.y - 36) / 85 - Math.abs(dragOffset.x) / 160));

  const renderCardMedia = (
    profile: Profile,
    photoUrlOverride?: string | null,
    priority: 'eager' | 'lazy' = 'eager'
  ) => {
    const src = photoUrlOverride ?? profile.imageUrl;
    const key = src ? `${profile.id}:${src}` : profile.id;
    const showFallback = !src || failedImages[key] || profile.discreetMode;

    if (!showFallback && src) {
      return (
        <img
          src={src}
          alt={`${profile.name}, ${profile.type} em ${profile.city}`}
          referrerPolicy="no-referrer"
          draggable={false}
          decoding="async"
          loading={priority}
          onError={() =>
            setFailedImages((prev) => ({
              ...prev,
              [key]: true,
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
      <div className="w-full h-full bg-gradient-to-br from-[#211526] via-[#12141B] to-[#0B0C10] flex flex-col items-center justify-center px-6 pt-6 pb-32 sm:pb-36 text-center select-none">
        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border border-white/15 bg-[#1D202C] flex items-center justify-center mb-4">
          <span className="font-display text-xl sm:text-2xl font-bold text-zinc-200 tracking-wider">
            {initials || 'TR'}
          </span>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 mb-1.5">
          <EyeOff className="w-4 h-4 text-[#FF5864]" />
          <span>Modo Discreto Ativo</span>
        </div>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-xs leading-relaxed">
          Foto protegida até o Match mútuo confirmado.
        </p>
      </div>
    );
  };

  return (
    <section className="h-[calc(100dvh-52px-56px)] md:h-[calc(100dvh-64px)] lg:h-screen min-h-[500px] flex flex-col items-center px-3 sm:px-6 pt-2 pb-2.5 md:py-4 lg:py-5">
      {renderQuickFilters()}

      {!showingExample && profiles.length <= 3 && !notifyRegionalNew && (
        <div className="w-full max-w-[440px] mb-2 px-3 py-2 rounded-2xl bg-[#12141A] border border-[#38BDF8]/25 flex items-center justify-between gap-2.5 text-[11px] shrink-0">
          <span className="text-zinc-200 leading-snug">
            Poucos perfis em <strong className="text-white">{regionLabel}</strong>. Quer aviso
            discreto quando entrarem novos?
          </span>
          <button
            type="button"
            disabled={alertBusy}
            onClick={() => void handleActivateRegionalAlert()}
            className="min-h-[28px] px-2.5 py-1 rounded-full bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] font-bold whitespace-nowrap cursor-pointer shrink-0"
          >
            {alertBusy ? '...' : 'Ativar'}
          </button>
        </div>
      )}

      {showingExample && currentProfile.isExample && (
        <div className="w-full max-w-[440px] mb-2 px-3.5 py-1.5 rounded-2xl bg-[#161922] border border-amber-400/30 flex items-center justify-between gap-3 text-xs shrink-0">
          <span className="text-zinc-200">
            Visualizando <strong className="text-amber-300">perfil de exemplo</strong>
          </span>
          <button
            type="button"
            onClick={() => onToggleExample(false)}
            className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Main Centered Tinder Stage */}
      <div className="relative w-full max-w-[420px] sm:max-w-[440px] flex-1 min-h-0 flex flex-col">
        <div className="relative w-full flex-1 min-h-[280px] lg:max-h-[640px] select-none touch-none mb-1">
          {/* 3rd card peeking at bottom */}
          {thirdProfile && (
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(0, ${thirdTranslateY}px, 0) scale(${thirdScale})`,
                transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="absolute inset-0 rounded-[26px] overflow-hidden bg-[#101218] border border-white/[0.05] opacity-40 pointer-events-none will-change-transform"
            />
          )}

          {/* 2nd card preview underneath */}
          {nextProfile && (
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(0, ${nextTranslateY}px, 0) scale(${nextScale})`,
                transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="absolute inset-0 rounded-[26px] overflow-hidden bg-[#12141A] border border-white/[0.07] opacity-85 pointer-events-none will-change-transform"
            >
              {renderCardMedia(nextProfile, undefined, 'lazy')}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
            </div>
          )}

          {/* Active Card */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              transform: profileExpanded ? 'none' : computedTransform,
              opacity: exitDirection ? 0 : 1,
              transition: isDragging
                ? 'none'
                : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 190ms ease-out',
            }}
            className={`absolute inset-0 rounded-[26px] overflow-hidden bg-[#12141A] border border-white/10 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] will-change-transform ${
              profileExpanded ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            {!profileExpanded ? (
              <>
                {renderCardMedia(currentProfile, currentPhotos[safePhotoIndex] ?? currentProfile.imageUrl)}

                {/* Top gradient + Tinder Story Progress Bars */}
                <div className="absolute top-0 left-0 right-0 pt-2.5 px-3 pb-10 bg-gradient-to-b from-black/65 via-black/20 to-transparent pointer-events-none">
                  {currentPhotos.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      {currentPhotos.map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-[3.5px] flex-1 rounded-full transition-colors ${
                            idx === safePhotoIndex ? 'bg-white shadow-sm' : 'bg-white/35'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick-tap confidential report button right on the card */}
                {!currentProfile.isExample && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setBlockConfirmId(null);
                      setReportReason(REPORT_REASONS[0]);
                      setReportDetails('');
                      setReportOpenId(currentProfile.id);
                    }}
                    title="Denunciar este perfil (sigiloso · não é não)"
                    aria-label="Denunciar este perfil"
                    className="absolute top-5 right-3 z-20 min-h-[34px] px-3 rounded-full bg-[#1C1216]/85 hover:bg-[#FF453A] border border-[#FF5864]/60 text-[11px] font-bold text-white shadow-lg backdrop-blur-sm inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Flag className="w-3.5 h-3.5 text-[#FF6961]" />
                    <span>Denunciar</span>
                  </button>
                )}

                {/* Inline confidential report modal directly over the card */}
                {reportOpenId === currentProfile.id && (
                  <div
                    role="dialog"
                    aria-label="Denúncia confidencial"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-0 z-30 bg-[#090A0D]/92 backdrop-blur-md p-5 flex flex-col justify-center gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-display text-base font-extrabold text-white inline-flex items-center gap-2">
                        <Flag className="w-4 h-4 text-[#FF5864]" />
                        <span>Não é não · Denúncia confidencial</span>
                      </p>
                      <p className="text-[11px] text-zinc-300 leading-snug">
                        Não toleramos nenhum tipo de desconforto ou desrespeito. Sua denúncia é
                        totalmente sigilosa, levada muito a sério e o perfil deixa de aparecer para você.
                      </p>
                    </div>
                    <select
                      aria-label="Motivo da denúncia"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[#12141A] border border-white/15 text-zinc-100 text-xs focus:border-[#FF5864] focus:outline-none"
                    >
                      {REPORT_REASONS.map((r) => (
                        <option key={r} value={r} className="bg-[#12141A]">
                          {r}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={3}
                      maxLength={220}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder="Conte em poucas palavras o que aconteceu (opcional)..."
                      className="w-full px-3 py-2 rounded-xl bg-[#12141A] border border-white/15 text-zinc-100 text-xs focus:border-[#FF5864] focus:outline-none resize-none"
                    />
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setReportOpenId(null);
                          setReportDetails('');
                        }}
                        className="flex-1 min-h-[40px] rounded-xl bg-[#1A1E27] hover:bg-white/10 text-zinc-200 font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const detail = reportDetails.trim();
                          onBlockProfile(
                            currentProfile.id,
                            detail
                              ? `Denúncia: ${reportReason} — ${detail}`
                              : `Denúncia: ${reportReason}`
                          );
                          setReportOpenId(null);
                          setReportDetails('');
                        }}
                        className="flex-1 min-h-[40px] rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white font-bold cursor-pointer"
                      >
                        Denunciar e bloquear
                      </button>
                    </div>
                  </div>
                )}

                {/* Desktop Photo Arrows (appear cleanly when profile has 2+ photos) */}
                {currentPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepPhoto(-1);
                      }}
                      aria-label="Foto anterior"
                      className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepPhoto(1);
                      }}
                      aria-label="Próxima foto"
                      className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {/* Bottom Measured Scrim */}
                <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-[#07080B] via-[#07080B]/75 to-transparent pointer-events-none" />

                {/* Live Drag Stamps */}
                <div
                  style={{ opacity: likeStampOpacity }}
                  className="absolute top-11 left-6 px-4 py-1 rounded-lg border-[3px] border-emerald-400 text-emerald-400 font-display text-2xl font-extrabold tracking-widest -rotate-12 pointer-events-none bg-black/30"
                >
                  CURTIR
                </div>
                <div
                  style={{ opacity: passStampOpacity }}
                  className="absolute top-11 right-6 px-4 py-1 rounded-lg border-[3px] border-[#FF453A] text-[#FF453A] font-display text-2xl font-extrabold tracking-widest rotate-12 pointer-events-none bg-black/30"
                >
                  PASSAR
                </div>
                <div
                  style={{ opacity: superStampOpacity }}
                  className="absolute bottom-40 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-lg border-[3px] border-[#38BDF8] text-[#38BDF8] font-display text-2xl font-extrabold tracking-widest -rotate-6 pointer-events-none bg-black/40 whitespace-nowrap"
                >
                  SUPER LIKE
                </div>

                {/* Card Bottom Info */}
                <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-5 pb-4 sm:pb-5 pt-6 flex items-end justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5 pointer-events-none">
                    {currentProfile.isExample && (
                      <p className="text-[11px] font-semibold text-amber-300">
                        Perfil de exemplo
                      </p>
                    )}

                    {currentProfile.photoCaptions?.[safePhotoIndex] && !currentProfile.discreetMode && (
                      <span className="inline-block px-3 py-1 rounded-full bg-[#FD297B]/85 backdrop-blur-sm text-[11px] font-bold text-white shadow mb-0.5 max-w-full truncate">
                        {currentProfile.photoCaptions[safePhotoIndex]}
                      </span>
                    )}
                    {(() => {
                      const presence = getReciprocalPresenceBadge(
                        viewerPresenceMode,
                        currentProfile
                      );
                      if (!presence) return null;
                      return (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-[#12141A] text-xs font-bold shadow-[0_4px_14px_rgba(0,0,0,0.35)] w-fit mb-0.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="leading-none whitespace-nowrap">{presence.label}</span>
                        </div>
                      );
                    })()}
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="font-display text-[26px] sm:text-3xl font-extrabold text-white leading-none truncate">
                        {currentProfile.name}
                      </h2>
                      <span className="font-mono-num text-xl sm:text-2xl font-normal text-zinc-200 shrink-0">
                        {currentProfile.ages}
                      </span>
                      {currentProfile.verifiedSelfie && (
                        <VerifiedBadge label="" size="md" className="shrink-0" />
                      )}
                      <FounderVipBadge record={currentProfile} size="sm" className="shrink-0" />
                      {currentProfile.showPrideBadge && (
                        <PrideBadge size="md" className="shrink-0" />
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-zinc-200 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#FF5864] shrink-0" />
                      <span className="truncate">
                        {currentProfile.type}
                        {sanitizePronouns(currentProfile.pronouns)
                          ? ` · ${sanitizePronouns(currentProfile.pronouns)}`
                          : ''}
                        {' · '}
                        {currentProfile.city}, {currentProfile.state} ·{' '}
                        {currentProfile.distanceKm} km
                      </span>
                    </p>

                    {(() => {
                      const subtext = isNoteActive(currentProfile.dailyNote, currentProfile.dailyNoteAt)
                        ? `“${currentProfile.dailyNote}”`
                        : (currentProfile.headline || currentProfile.bio || '').trim();
                      return (
                        <div className="flex items-center gap-2 text-xs text-zinc-300 flex-nowrap min-w-0">
                          <span className="inline-flex items-center gap-1 font-mono-num shrink-0">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            <span>{currentProfile.safety.overall.toFixed(1)}</span>
                          </span>
                          {subtext && (
                            <>
                              <span aria-hidden="true" className="shrink-0">
                                ·
                              </span>
                              <span className="truncate min-w-0 flex-1">{subtext}</span>
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Classic Tinder "i" / Expand Profile button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setProfileExpanded(true);
                    }}
                    aria-label="Abrir perfil completo"
                    title="Ver perfil completo (↓ ou i)"
                    className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                  >
                    <Info className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              /* Expanded Full Profile View right inside the card frame */
              <div className="h-full flex flex-col bg-[#12141A] animate-tria-sheet-up">
                <div className="relative h-56 shrink-0 bg-[#090A0D]">
                  {renderCardMedia(currentProfile, currentPhotos[safePhotoIndex] ?? currentProfile.imageUrl)}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#12141A] via-transparent to-black/35 pointer-events-none" />
                  {currentPhotos.length > 1 && (
                    <div className="absolute top-2.5 inset-x-3 flex items-center gap-1.5">
                      {currentPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPhotoIndex(idx)}
                          aria-label={`Ver foto ${idx + 1}`}
                          className={`h-1 flex-1 rounded-full cursor-pointer ${
                            idx === safePhotoIndex ? 'bg-white' : 'bg-white/35'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setProfileExpanded(false)}
                    aria-label="Voltar para a foto"
                    className="absolute bottom-3 right-4 w-11 h-11 rounded-full tria-gradient text-white flex items-center justify-center shadow-xl cursor-pointer"
                  >
                    <ChevronDown className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 pb-6 pt-2 space-y-5">
                  <div className="space-y-1.5">
                    {(() => {
                      const presence = getReciprocalPresenceBadge(
                        viewerPresenceMode,
                        currentProfile
                      );
                      if (!presence) return null;
                      return (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-[#12141A] text-xs font-bold shadow w-fit">
                          <span
                            className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="leading-none whitespace-nowrap">{presence.label}</span>
                        </div>
                      );
                    })()}
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-2xl font-extrabold text-white">
                        {currentProfile.name}
                      </h2>
                      <span className="font-mono-num text-xl text-zinc-300">
                        {currentProfile.ages}
                      </span>
                      {currentProfile.verifiedSelfie && <VerifiedBadge label="Selo Azul" size="sm" />}
                      <FounderVipBadge record={currentProfile} size="md" showNumber />
                      {currentProfile.showPrideBadge && <PrideBadge size="sm" showLabel />}
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FF5864] shrink-0" />
                      <span>
                        {currentProfile.type}
                        {getPublicIdentityLabel(currentProfile.identityLabel)
                          ? ` · ${getPublicIdentityLabel(currentProfile.identityLabel)}`
                          : ''}
                        {sanitizePronouns(currentProfile.pronouns)
                          ? ` · ${sanitizePronouns(currentProfile.pronouns)}`
                          : ''}
                        {' · '}
                        {currentProfile.city}, {currentProfile.state} (DDD{' '}
                        {currentProfile.ddd}) · {currentProfile.distanceKm} km
                      </span>
                    </p>
                  </div>

                  {currentProfile.isFounderVip && currentProfile.founderVipPhrase && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-1">
                      <p className="text-[11px] font-bold text-amber-300">
                        Passaporte VIP Fundador
                        {currentProfile.founderVipNumber
                          ? ` · #${currentProfile.founderVipNumber} de 100`
                          : ''}
                      </p>
                      <p className="text-xs text-amber-100/95 leading-snug">
                        “{currentProfile.founderVipPhrase}”
                      </p>
                    </div>
                  )}

                  {currentProfile.bio && (
                    <div className="space-y-1.5 pt-3 border-t border-white/[0.07]">
                      <p className="text-xs font-semibold text-zinc-400">Sobre</p>
                      <p className="text-sm text-zinc-200 leading-relaxed">{currentProfile.bio}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3.5 pt-3 border-t border-white/[0.07] text-xs">
                    <div>
                      <p className="text-zinc-400 mb-0.5">Busca conexões com</p>
                      <p className="text-zinc-100">{currentProfile.lookingFor.join(' · ') || 'Aberto a conversar'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 mb-0.5">Dinâmicas abertas</p>
                      <p className="text-zinc-100">{currentProfile.dynamics.join(' · ') || 'Definir no chat'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 mb-0.5">Local & Discrição</p>
                      <p className="text-zinc-100">{currentProfile.hosting || 'A combinar'}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 mb-0.5">Limites combinados</p>
                      <p className="text-zinc-100">{currentProfile.boundaries || 'Respeito e consentimento'}</p>
                    </div>
                  </div>

                  {Array.isArray(currentProfile.profilePrompts) &&
                    currentProfile.profilePrompts.length > 0 && (
                      <div className="space-y-2">
                        {currentProfile.profilePrompts.map((pr) => (
                          <div
                            key={pr.id}
                            className="p-3.5 rounded-2xl bg-[#0B0C10] border border-white/[0.07] space-y-1"
                          >
                            <p className="text-[11px] font-semibold text-[#FF8A80]">
                              {pr.question}
                            </p>
                            <p className="font-display text-sm font-bold text-white leading-snug">
                              “{pr.answer}”
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Safety Scorecard */}
                  <div className="p-4 rounded-2xl bg-[#0B0C10] border border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>Confiança Trisal</span>
                      </span>
                      <span className="font-mono-num text-sm font-bold text-white">
                        {currentProfile.safety.overall.toFixed(1)} / 5.0
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        { label: 'Consent.', val: currentProfile.safety.consent },
                        { label: 'Fotos', val: currentProfile.safety.photoAccuracy },
                        { label: 'Sigilo', val: currentProfile.safety.discretion },
                      ].map((m) => (
                        <div key={m.label} className="p-2 rounded-xl bg-[#14171F]">
                          <p className="font-mono-num text-sm font-bold text-emerald-400">
                            {m.val.toFixed(1)}
                          </p>
                          <p className="text-[10px] text-zinc-400">{m.label}</p>
                        </div>
                      ))}
                    </div>
                    {profileReviews.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                        {profileReviews.slice(0, 2).map((rev) => (
                          <p key={rev.id} className="text-xs text-zinc-300 leading-relaxed">
                            "{rev.comment}" — <span className="text-zinc-500">{rev.authorName}</span>
                          </p>
                        ))}
                        <button
                          type="button"
                          onClick={() => onOpenReviewsTab(currentProfile.id)}
                          className="text-xs font-semibold text-[#FF5864] hover:underline cursor-pointer"
                        >
                          Ver avaliações
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Report & Block */}
                  <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                    {blockConfirmId === currentProfile.id ? (
                      <div className="p-3 rounded-xl bg-[#1C1216] border border-[#FF453A]/35 space-y-2 text-xs">
                        <p className="text-zinc-200">
                          Bloquear <strong>{currentProfile.name}</strong>? Não aparecerá mais para você.
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setBlockConfirmId(null)}
                            className="flex-1 min-h-[36px] rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onBlockProfile(currentProfile.id);
                              setBlockConfirmId(null);
                            }}
                            className="flex-1 min-h-[36px] rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer"
                          >
                            Confirmar
                          </button>
                        </div>
                      </div>
                    ) : reportOpenId === currentProfile.id ? (
                      <div className="p-3.5 rounded-xl bg-[#1C1216] border border-[#FF453A]/35 space-y-2 text-xs">
                        <p className="font-bold text-white">Não é não · Denúncia confidencial</p>
                        <p className="text-[11px] text-zinc-300 leading-snug">
                          Todas as denúncias são sigilosas e analisadas com prioridade.
                        </p>
                        <select
                          aria-label="Motivo da denúncia"
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#090A0D] border border-white/10 text-zinc-100 text-xs"
                        >
                          {REPORT_REASONS.map((r) => (
                            <option key={r} value={r} className="bg-[#12141A]">
                              {r}
                            </option>
                          ))}
                        </select>
                        <textarea
                          rows={2}
                          maxLength={220}
                          value={reportDetails}
                          onChange={(e) => setReportDetails(e.target.value)}
                          placeholder="Detalhes opcionais..."
                          className="w-full px-3 py-2 rounded-lg bg-[#090A0D] border border-white/10 text-zinc-100 text-xs resize-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReportOpenId(null);
                              setReportDetails('');
                            }}
                            className="flex-1 min-h-[36px] rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const detail = reportDetails.trim();
                              onBlockProfile(
                                currentProfile.id,
                                detail
                                  ? `Denúncia: ${reportReason} — ${detail}`
                                  : `Denúncia: ${reportReason}`
                              );
                              setReportOpenId(null);
                              setReportDetails('');
                            }}
                            className="flex-1 min-h-[36px] rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer"
                          >
                            Denunciar e bloquear
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setBlockConfirmId(null);
                            setReportOpenId(currentProfile.id);
                          }}
                          className="min-h-[40px] rounded-xl bg-[#191C24] hover:bg-[#2A171A] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5 text-[#FF5864]" />
                          <span>Denunciar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReportOpenId(null);
                            setBlockConfirmId(currentProfile.id);
                          }}
                          className="min-h-[40px] rounded-xl bg-[#191C24] hover:bg-[#2A171A] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5 text-[#FF5864]" />
                          <span>Bloquear</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Iconic 5-Button Action Bar cleanly below card (never overlaps text or clips behind bottom nav) */}
        <div className="relative z-10 mt-3 shrink-0 w-full max-w-[360px] mx-auto px-1 flex items-center justify-between">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Voltar último perfil"
            title="Voltar"
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border shadow-xl flex items-center justify-center transition-all active:scale-90 ${
              canUndo
                ? 'bg-[#12141A] hover:bg-[#1D212D] border-amber-400/50 text-amber-400 cursor-pointer'
                : 'bg-[#101218] border-white/10 text-zinc-600 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => triggerSwipe('left')}
            aria-label="Passar"
            title="Passar (←)"
            className="w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full bg-[#12141A] hover:bg-[#261418] border border-[#FF453A]/60 text-[#FF453A] shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-90 cursor-pointer"
          >
            <X className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => triggerSwipe('super')}
            aria-label="Super Like"
            title="Super Like (↑)"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#12141A] hover:bg-[#142333] border border-[#38BDF8]/60 text-[#38BDF8] shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-90 cursor-pointer"
          >
            <Star className="w-5 h-5 fill-[#38BDF8]" />
          </button>

          <button
            type="button"
            onClick={() => triggerSwipe('right')}
            aria-label="Curtir"
            title="Curtir (→)"
            className="w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full bg-[#12141A] hover:bg-[#10261F] border border-emerald-400/65 text-emerald-400 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-90 cursor-pointer"
          >
            <Heart className="w-7 h-7 sm:w-8 sm:h-8 fill-emerald-400" />
          </button>

          <button
            type="button"
            onClick={() => onBoostClick?.()}
            aria-label="Boost"
            title="Boost (em breve no pós-Beta)"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#12141A] hover:bg-[#211531] border border-purple-400/55 text-purple-400 shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-90 cursor-pointer"
          >
            <Zap className="w-5 h-5 fill-purple-400" />
          </button>
        </div>

        {/* Classic Tinder Web Keyboard Shortcuts Legend */}
        <div className="hidden lg:flex items-center justify-center gap-3.5 text-[11px] text-zinc-500 mt-3 shrink-0">
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.04] text-zinc-300 font-mono-num">
              ←
            </kbd>{' '}
            Passar
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.04] text-zinc-300 font-mono-num">
              →
            </kbd>{' '}
            Curtir
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.04] text-zinc-300 font-mono-num">
              ↑
            </kbd>{' '}
            Super
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.04] text-zinc-300 font-mono-num">
              ↓
            </kbd>{' '}
            Perfil
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.04] text-zinc-300 font-mono-num">
              Espaço
            </kbd>{' '}
            Foto
          </span>
        </div>
        <p className="hidden lg:block text-[11px] text-zinc-400 text-center leading-relaxed mt-2 px-2 shrink-0">
          {INCLUSION_STATEMENT}
        </p>
      </div>
    </section>
  );
};
