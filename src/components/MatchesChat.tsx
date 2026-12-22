import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flag,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  UserX,
  X,
} from 'lucide-react';
import { IncomingLikeRecord, MatchRecord, Profile } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

const CHAT_REPORT_REASONS = [
  'Assédio ou desrespeito',
  'Perfil falso ou golpe',
  'Vazamento de foto ou print',
  'Menor de 18 anos / conteúdo ilegal',
  'Outro motivo',
];

const QUICK_STARTERS = [
  'Vamos combinar limites e desejos antes?',
  'Vocês preferem local próprio ou hotel discreto?',
  'Topam tomar um drink em local neutro antes?',
];

const QUICK_EMOJIS = ['😉', '🔥', '❤️', '😍', '😊', '🥂', '🙌', '💬', '✨', '😈'];

function getProfilePhotos(profile: Profile | null): string[] {
  if (!profile) return [];
  const raw = Array.isArray(profile.photos) ? profile.photos.filter(Boolean) : [];
  if (raw.length > 0) return raw.slice(0, 6);
  return profile.imageUrl ? [profile.imageUrl] : [];
}

interface MatchesChatProps {
  matches: MatchRecord[];
  profiles: Profile[];
  incomingLikes?: IncomingLikeRecord[];
  blockedIds?: string[];
  selectedProfileId: string | null;
  onSelectMatch: (profileId: string) => void;
  onLikeBack?: (profile: Profile) => void;
  onPassLike?: (profile: Profile) => void;
  onSendMessage: (profileId: string, text: string) => void;
  onToggleMessageLike?: (profileId: string, messageId: string) => void;
  onTogglePhotoUnlock: (profileId: string) => void;
  onUnmatchProfile?: (profileId: string) => void;
  onBlockProfile: (profileId: string, reason?: string) => void;
  onOpenReviewForProfile: (profileId: string) => void;
  onGoToDiscover: () => void;
  compactDesktopSidebar?: boolean;
}

export const MatchesChat: React.FC<MatchesChatProps> = ({
  matches,
  profiles,
  incomingLikes = [],
  blockedIds = [],
  selectedProfileId,
  onSelectMatch,
  onLikeBack,
  onPassLike,
  onSendMessage,
  onToggleMessageLike,
  onTogglePhotoUnlock,
  onUnmatchProfile,
  onBlockProfile,
  onOpenReviewForProfile,
  onGoToDiscover,
  compactDesktopSidebar = false,
}) => {
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [safetyAction, setSafetyAction] = useState<'none' | 'block' | 'report' | 'unmatch'>('none');
  const [reportReason, setReportReason] = useState<string>(CHAT_REPORT_REASONS[0]);
  const [selectedLikeId, setSelectedLikeId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panelPhotoIdx, setPanelPhotoIdx] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const visibleMatches = matches.filter((m) => !blockedIds.includes(m.profileId));
  const visibleIncomingLikes = incomingLikes.filter(
    (like) =>
      !blockedIds.includes(like.profileId) &&
      !visibleMatches.some((m) => m.profileId === like.profileId)
  );
  const selectedIncomingLike =
    visibleIncomingLikes.find((l) => l.profileId === selectedLikeId) || null;
  const selectedIncomingProfile = selectedIncomingLike
    ? profiles.find((p) => p.id === selectedIncomingLike.profileId) || null
    : null;
  const activeMatch =
    visibleMatches.find((m) => m.profileId === selectedProfileId) || visibleMatches[0] || null;
  const activeProfile = activeMatch
    ? profiles.find((p) => p.id === activeMatch.profileId) || null
    : null;

  const activePhotos = useMemo(() => getProfilePhotos(activeProfile), [activeProfile]);
  const safePanelPhotoIdx =
    activePhotos.length > 0 ? Math.min(panelPhotoIdx, activePhotos.length - 1) : 0;

  useEffect(() => {
    setSafetyAction('none');
    setPanelPhotoIdx(0);
    setDrawerOpen(false);
    setEmojiOpen(false);
  }, [activeMatch?.profileId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMatch?.messages.length, activeMatch?.profileId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !draft.trim()) return;
    onSendMessage(activeProfile.id, draft.trim());
    setDraft('');
    setEmojiOpen(false);
  };

  const renderAvatar = (profile: Profile, sizeClass: string, shape = 'rounded-full') => {
    const isHidden =
      profile.discreetMode && !matches.find((m) => m.profileId === profile.id)?.photoUnlocked;
    if (profile.imageUrl && !failedImages[profile.id] && !isHidden) {
      return (
        <img
          src={profile.imageUrl}
          alt={profile.name}
          referrerPolicy="no-referrer"
          onError={() => setFailedImages((p) => ({ ...p, [profile.id]: true }))}
          className={`${sizeClass} ${shape} object-cover shrink-0 border border-white/10`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} ${shape} bg-[#1C202B] border border-white/10 flex items-center justify-center shrink-0 text-xs font-bold text-zinc-300`}
      >
        {isHidden ? (
          <EyeOff className="w-4 h-4 text-[#FF5864]" />
        ) : (
          profile.name.slice(0, 2).toUpperCase()
        )}
      </div>
    );
  };

  const renderIncomingLikesSection = (compact = false) => {
    if (visibleIncomingLikes.length === 0) return null;
    return (
      <div
        className={
          compact
            ? 'p-4 border-b border-white/[0.08] bg-[#101218] space-y-3'
            : 'p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-amber-400/30 space-y-4 text-left'
        }
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
            <h3 className="font-display text-sm font-bold text-white">
              Quem te curtiu ({visibleIncomingLikes.length})
            </h3>
          </div>
          <span className="text-[11px] text-zinc-400">Foto borrada até o match</span>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
          {visibleIncomingLikes.map((like) => {
            const prof = profiles.find((p) => p.id === like.profileId);
            const isActive = selectedLikeId === like.profileId;
            return (
              <button
                key={like.profileId}
                type="button"
                onClick={() => setSelectedLikeId(isActive ? null : like.profileId)}
                className={`relative w-[96px] h-[126px] rounded-xl overflow-hidden shrink-0 border transition-all cursor-pointer bg-[#090A0D] ${
                  isActive
                    ? 'border-[#FF5864] ring-2 ring-[#FF5864]/40'
                    : like.direction === 'super'
                      ? 'border-[#38BDF8]/70'
                      : 'border-amber-400/55 hover:border-amber-300'
                }`}
              >
                {prof?.imageUrl && !failedImages[prof.id] ? (
                  <img
                    src={prof.imageUrl}
                    alt="Alguém que curtiu você"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((p) => ({ ...p, [prof.id]: true }))}
                    className="w-full h-full object-cover blur-xl scale-125 brightness-75 select-none pointer-events-none"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#2B1142] via-[#181420] to-[#3D1218]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent flex flex-col justify-between p-2">
                  <div className="flex justify-end">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        like.direction === 'super'
                          ? 'bg-[#38BDF8] text-[#090A0D]'
                          : 'bg-amber-400 text-[#090A0D]'
                      }`}
                    >
                      {like.direction === 'super' ? (
                        <Sparkles className="w-3.5 h-3.5" />
                      ) : (
                        <Heart className="w-3 h-3 fill-[#090A0D]" />
                      )}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold text-white leading-tight">
                      {like.direction === 'super' ? 'Super' : 'Curtiu você'}
                    </p>
                    <p className="text-[10px] text-zinc-300 truncate">
                      {prof ? `${prof.state} · toque` : 'Toque p/ ver'}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {selectedIncomingLike && (
          <div className="p-3.5 rounded-xl bg-[#090A0D] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-white">
                {selectedIncomingLike.direction === 'super'
                  ? 'Super Like recebido!'
                  : 'Alguém curtiu seu perfil'}
              </p>
              <p className="text-[11px] text-zinc-400">
                {selectedIncomingProfile
                  ? `${selectedIncomingProfile.type} · ${selectedIncomingProfile.city}, ${selectedIncomingProfile.state}. Curta de volta para liberar foto e chat.`
                  : 'Curta de volta para liberar o match e conversar.'}
              </p>
            </div>
            {selectedIncomingProfile && (onLikeBack || onPassLike) && (
              <div className="flex items-center gap-2 shrink-0">
                {onPassLike && (
                  <button
                    type="button"
                    onClick={() => {
                      onPassLike(selectedIncomingProfile);
                      setSelectedLikeId(null);
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A1E27] hover:bg-[#242938] border border-white/10 text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Dispensar</span>
                  </button>
                )}
                {onLikeBack && (
                  <button
                    type="button"
                    onClick={() => {
                      onLikeBack(selectedIncomingProfile);
                      setSelectedLikeId(null);
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-[#090A0D]" />
                    <span>Curtir de volta</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Right-side Tinder Web Profile Panel (shared between xl static column and mobile/tablet drawer)
  const renderProfilePanel = (isDrawer = false) => {
    if (!activeMatch || !activeProfile) return null;
    const isHidden = activeProfile.discreetMode && !activeMatch.photoUnlocked;
    const currentPhotoUrl = activePhotos[safePanelPhotoIdx] ?? activeProfile.imageUrl;

    return (
      <div className="flex flex-col h-full bg-[#0D0F15] overflow-y-auto">
        <div className="relative aspect-[3/4] max-h-[380px] shrink-0 bg-[#141720]">
          {currentPhotoUrl && !isHidden && !failedImages[`panel_${activeProfile.id}_${safePanelPhotoIdx}`] ? (
            <img
              src={currentPhotoUrl}
              alt={activeProfile.name}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedImages((p) => ({
                  ...p,
                  [`panel_${activeProfile.id}_${safePanelPhotoIdx}`]: true,
                }))
              }
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#231528] to-[#0B0C10] text-center p-6">
              <EyeOff className="w-8 h-8 text-[#FF5864]" />
              <p className="text-xs text-zinc-300">
                {isHidden ? 'Foto protegida em Modo Discreto' : 'Sem foto'}
              </p>
            </div>
          )}

          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0D0F15] to-transparent pointer-events-none" />

          {activePhotos.length > 1 && !isHidden && (
            <>
              <div className="absolute top-2.5 inset-x-3 flex items-center gap-1">
                {activePhotos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Ver foto ${idx + 1}`}
                    onClick={() => setPanelPhotoIdx(idx)}
                    className={`h-1 flex-1 rounded-full cursor-pointer ${
                      idx === safePanelPhotoIdx ? 'bg-white' : 'bg-white/35'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() =>
                  setPanelPhotoIdx((p) => (p - 1 + activePhotos.length) % activePhotos.length)
                }
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => setPanelPhotoIdx((p) => (p + 1) % activePhotos.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {isDrawer && (
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Fechar detalhes do perfil"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-5 flex-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-2xl font-extrabold text-white">
                {activeProfile.name}
              </h3>
              <span className="font-mono-num text-lg text-zinc-300">{activeProfile.ages}</span>
              {activeProfile.verifiedSelfie && <VerifiedBadge label="" size="sm" />}
            </div>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FF5864]" />
              <span>
                {activeProfile.type} · {activeProfile.city}, {activeProfile.state} ·{' '}
                {activeProfile.distanceKm} km
              </span>
            </p>
          </div>

          {activeProfile.bio && (
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed pt-3 border-t border-white/[0.07]">
              {activeProfile.bio}
            </p>
          )}

          <div className="space-y-2.5 pt-3 border-t border-white/[0.07] text-xs">
            <div>
              <p className="text-zinc-500">Dinâmicas</p>
              <p className="text-zinc-200">{activeProfile.dynamics.join(' · ') || 'A combinar'}</p>
            </div>
            <div>
              <p className="text-zinc-500">Limites e acordos</p>
              <p className="text-zinc-200">
                {activeProfile.boundaries || 'Respeito e consentimento'}
              </p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="inline-flex items-center gap-1.5 text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Nota TRÍA</span>
              </span>
              <span className="font-mono-num font-bold text-white">
                {activeProfile.safety.overall.toFixed(1)} / 5.0
              </span>
            </div>
          </div>

          {/* Tinder-style Safety & Action List */}
          <div className="pt-3 border-t border-white/[0.07] space-y-2">
            {activeProfile.discreetMode && (
              <button
                type="button"
                onClick={() => onTogglePhotoUnlock(activeProfile.id)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#161924] hover:bg-[#1E2332] border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                {activeMatch.photoUnlocked ? (
                  <>
                    <EyeOff className="w-4 h-4 text-[#FF5864]" />
                    <span>Ocultar foto discreta</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 text-emerald-400" />
                    <span>Liberar foto discreta</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenReviewForProfile(activeProfile.id)}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#161924] hover:bg-[#1E2332] border border-white/10 text-xs font-medium text-amber-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Star className="w-4 h-4 fill-amber-300" />
              <span>Avaliar segurança</span>
            </button>

            {onUnmatchProfile && (
              <button
                type="button"
                onClick={() => {
                  setSafetyAction('unmatch');
                  setDrawerOpen(false);
                }}
                className="w-full min-h-[40px] px-3 rounded-xl bg-transparent hover:bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-zinc-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserX className="w-4 h-4" />
                <span>Desfazer match</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setReportReason(CHAT_REPORT_REASONS[0]);
                  setSafetyAction('report');
                  setDrawerOpen(false);
                }}
                className="min-h-[38px] px-2.5 rounded-xl bg-[#161924] hover:bg-[#2A171A] border border-white/10 text-xs font-medium text-zinc-200 hover:text-[#FF6961] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Denunciar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSafetyAction('block');
                  setDrawerOpen(false);
                }}
                className="min-h-[38px] px-2.5 rounded-xl bg-[#161924] hover:bg-[#2A171A] border border-white/10 text-xs font-medium text-zinc-200 hover:text-[#FF6961] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Bloquear</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (visibleMatches.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-12 lg:py-20 space-y-6">
        {renderIncomingLikesSection(false)}
        <div className="p-8 sm:p-12 rounded-3xl bg-[#12141A] border border-white/[0.08] space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded-full tria-gradient flex items-center justify-center text-white shadow-lg">
            <MessageCircle className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Nenhum match confirmado ainda
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {visibleIncomingLikes.length > 0
              ? 'Você já tem curtida(s) borrada(s) acima! Curta de volta para liberar o chat.'
              : 'Curta perfis nos cards ao lado para liberar conversas diretas com segurança e discrição.'}
          </p>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="min-h-[44px] px-6 py-2.5 rounded-full tria-gradient text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            Ir para Descobrir
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className={
        compactDesktopSidebar
          ? 'h-[calc(100vh-3.25rem-3.5rem)] lg:h-screen flex overflow-hidden'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20 md:py-8'
      }
    >
      {/* Mobile / Legacy match list (hidden on desktop when TinderSidebar is mounted) */}
      <aside
        className={`${
          compactDesktopSidebar ? 'lg:hidden w-full ' : 'lg:w-80 shrink-0 rounded-2xl border border-white/[0.08] '
        }bg-[#12141A] overflow-hidden flex flex-col ${
          selectedProfileId ? 'hidden' : 'flex'
        } ${compactDesktopSidebar ? '' : selectedProfileId ? 'lg:flex' : ''}`}
      >
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">
            Matches ({visibleMatches.length})
          </h2>
          <span className="text-xs text-zinc-400">Brasil · 18+</span>
        </div>

        {renderIncomingLikesSection(true)}

        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
          {visibleMatches.map((match) => {
            const prof = profiles.find((p) => p.id === match.profileId);
            if (!prof) return null;
            const isSelected = activeMatch?.profileId === prof.id;
            const lastMsg = match.messages[match.messages.length - 1];

            return (
              <button
                key={prof.id}
                type="button"
                onClick={() => onSelectMatch(prof.id)}
                className={`w-full text-left px-4 py-3.5 flex items-center gap-3.5 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#1A1E28]' : 'hover:bg-[#161922]'
                }`}
              >
                {renderAvatar(prof, 'w-12 h-12')}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-semibold text-white truncate">
                      {prof.name}
                    </p>
                    <span className="font-mono-num text-[11px] text-zinc-400 shrink-0">
                      {prof.safety.overall.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {lastMsg ? lastMsg.text : `${prof.type} · ${prof.city}, ${prof.state}`}
                  </p>
                </div>
                {match.unreadCount > 0 && (
                  <span className="font-mono-num text-[11px] font-bold tria-gradient text-white px-2 py-0.5 rounded-full">
                    {match.unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Column: Full-height Chat Room */}
      <div
        className={`flex-1 min-w-0 bg-[#090A0D] flex flex-col ${
          selectedProfileId ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {activeMatch && activeProfile ? (
          <>
            {/* Sleek Tinder Chat Header */}
            <div className="px-4 sm:px-5 py-3 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#0E1016]">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectMatch('')}
                  aria-label="Voltar à lista de matches"
                  className="lg:hidden w-10 h-10 -ml-1 flex items-center justify-center rounded-full text-zinc-300 hover:bg-white/5 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                {compactDesktopSidebar && (
                  <button
                    type="button"
                    onClick={onGoToDiscover}
                    aria-label="Voltar para os cards"
                    className="hidden lg:inline-flex min-h-[34px] px-3 py-1 rounded-full bg-[#171A24] hover:bg-[#222736] border border-white/10 text-xs font-medium text-zinc-200 items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                )}
                {renderAvatar(activeProfile, 'w-10 h-10')}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                      {activeProfile.name}
                    </h3>
                    {activeProfile.verifiedSelfie && <VerifiedBadge label="" size="sm" />}
                  </div>
                  <p className="text-[11px] text-zinc-400 truncate">
                    Você deu match com {activeProfile.name.split(' ')[0]} · {activeProfile.city},{' '}
                    {activeProfile.state}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Ver perfil e segurança"
                  className="xl:hidden w-9 h-9 rounded-full bg-[#171A24] hover:bg-[#222736] border border-white/10 text-zinc-200 flex items-center justify-center cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onGoToDiscover}
                  aria-label="Fechar conversa"
                  title="Voltar para os cards"
                  className="hidden lg:flex w-9 h-9 rounded-full bg-[#171A24] hover:bg-[#222736] border border-white/10 text-zinc-400 hover:text-white items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inline Safety Confirmations */}
            {safetyAction === 'unmatch' && onUnmatchProfile && (
              <div className="px-4 sm:px-6 py-3 bg-[#1A151B] border-b border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-zinc-200">
                  Desfazer match com <strong className="text-white">{activeProfile.name}</strong>?
                  A conversa será removida.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSafetyAction('none')}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUnmatchProfile(activeProfile.id);
                      setSafetyAction('none');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            )}

            {safetyAction === 'block' && (
              <div className="px-4 sm:px-6 py-3 bg-[#1A1215] border-b border-[#FF453A]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-zinc-200">
                  Bloquear <strong className="text-white">{activeProfile.name}</strong>? Esse perfil
                  some dos matches e não poderá mais mandar mensagem.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSafetyAction('none')}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onBlockProfile(activeProfile.id);
                      setSafetyAction('none');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer"
                  >
                    Confirmar bloqueio
                  </button>
                </div>
              </div>
            )}

            {safetyAction === 'report' && (
              <div className="px-4 sm:px-6 py-3 bg-[#1A1215] border-b border-[#FF453A]/30 flex flex-wrap items-center gap-2.5 text-xs">
                <span className="text-zinc-200 font-medium">Motivo:</span>
                <select
                  aria-label="Motivo da denúncia no chat"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-[#090A0D] border border-white/10 text-zinc-100 text-xs focus:border-[#FF5864] focus:outline-none"
                >
                  {CHAT_REPORT_REASONS.map((reason) => (
                    <option key={reason} value={reason} className="bg-[#12141A]">
                      {reason}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSafetyAction('none')}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBlockProfile(activeProfile.id, `Denúncia no chat: ${reportReason}`);
                    setSafetyAction('none');
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#FF453A] text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  Denunciar e bloquear
                </button>
              </div>
            )}

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-[#090A0D]">
              <div className="max-w-lg mx-auto p-3.5 rounded-2xl bg-[#11131B] border border-white/[0.06] text-xs text-zinc-400 text-center leading-relaxed">
                <strong className="text-zinc-200">Acordo TRÍA:</strong> respeito, consentimento,
                não é não e proibido vazar foto ou print.
              </div>

              {activeMatch.messages.map((msg) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id} className="text-center py-1">
                      <span className="text-[11px] text-zinc-500">{msg.text}</span>
                    </div>
                  );
                }
                const isMe = msg.sender === 'me';
                return (
                  <div
                    key={msg.id}
                    className={`group flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMe && renderAvatar(activeProfile, 'w-7 h-7')}

                    <div
                      onDoubleClick={() =>
                        !isMe && onToggleMessageLike?.(activeProfile.id, msg.id)
                      }
                      className={`relative max-w-[78%] sm:max-w-[66%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        isMe
                          ? 'tria-gradient text-white rounded-br-sm'
                          : 'bg-[#191C26] text-zinc-100 border border-white/[0.07] rounded-bl-sm'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <div
                        className={`flex items-center gap-1 mt-1 font-mono-num text-[10px] ${
                          isMe ? 'justify-end text-white/80' : 'text-zinc-500'
                        }`}
                      >
                        <span>{msg.timestamp}</span>
                        {isMe &&
                          (msg.readAt ? (
                            <CheckCheck className="w-3.5 h-3.5 text-white" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-white/75" />
                          ))}
                      </div>

                      {msg.liked && (
                        <span className="absolute -bottom-2 -right-1.5 w-5 h-5 rounded-full bg-[#12141A] border border-white/15 flex items-center justify-center shadow">
                          <Heart className="w-3 h-3 text-[#FF5864] fill-[#FF5864]" />
                        </span>
                      )}
                    </div>

                    {!isMe && onToggleMessageLike && (
                      <button
                        type="button"
                        onClick={() => onToggleMessageLike(activeProfile.id, msg.id)}
                        aria-label={msg.liked ? 'Remover curtida da mensagem' : 'Curtir mensagem'}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-opacity cursor-pointer shrink-0 ${
                          msg.liked
                            ? 'opacity-100 text-[#FF5864]'
                            : 'opacity-40 sm:opacity-0 sm:group-hover:opacity-100 text-zinc-400 hover:text-[#FF5864]'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${msg.liked ? 'fill-[#FF5864]' : ''}`} />
                      </button>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Consent Starters */}
            <div className="px-4 py-2 border-t border-white/[0.06] bg-[#0D0F15] flex items-center gap-2 overflow-x-auto">
              {QUICK_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => onSendMessage(activeProfile.id, starter)}
                  className="px-3 py-1.5 rounded-full bg-[#161924] hover:bg-[#222736] border border-white/[0.08] text-xs text-zinc-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>

            {/* Compact Emoji Picker Bar */}
            {emojiOpen && (
              <div className="px-4 py-2 border-t border-white/[0.06] bg-[#12151E] flex items-center gap-1.5 overflow-x-auto">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setDraft((prev) => `${prev}${emoji}`)}
                    className="w-9 h-9 rounded-full hover:bg-white/10 text-lg flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* Rounded Tinder Message Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 sm:p-4 border-t border-white/[0.08] bg-[#0E1016] flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => setEmojiOpen((v) => !v)}
                aria-label="Abrir emojis"
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  emojiOpen
                    ? 'bg-white/15 text-[#FF655B]'
                    : 'bg-[#171A24] hover:bg-[#222736] text-zinc-300'
                }`}
              >
                <Smile className="w-5 h-5" />
              </button>

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Escrever para ${activeProfile.name}...`}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full bg-[#151822] border border-white/10 focus:border-[#FF5864] text-white placeholder-zinc-500 text-sm focus:outline-none"
              />

              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Enviar mensagem"
                className="min-h-[44px] px-5 rounded-full tria-gradient disabled:opacity-35 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-opacity cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </form>
          </>
        ) : null}
      </div>

      {/* Right Column (3rd column on xl+): Live Tinder Web Profile Panel */}
      {activeMatch && activeProfile && (
        <aside
          aria-label="Detalhes do perfil"
          className="hidden xl:flex xl:flex-col w-[320px] shrink-0 border-l border-white/[0.08] bg-[#0D0F15] overflow-hidden"
        >
          {renderProfilePanel(false)}
        </aside>
      )}

      {/* Mobile / Tablet Profile Info Drawer */}
      {drawerOpen && activeMatch && activeProfile && (
        <div
          className="xl:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm h-full bg-[#0D0F15] border-l border-white/10 shadow-2xl animate-tria-sheet-up">
            {renderProfilePanel(true)}
          </div>
        </div>
      )}
    </section>
  );
};
