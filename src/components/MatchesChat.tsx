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
  Flame,
  Heart,
  Info,
  MapPin,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Smile,
  Star,
  UserX,
  X,
} from 'lucide-react';
import {
  formatNoteRemaining,
  getReciprocalPresenceBadge,
  isNoteActive,
} from '../lib/presence';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  IncomingLikeRecord,
  MatchRecord,
  OutgoingLikeRecord,
  PresenceMode,
  Profile,
  UserSession,
} from '../types';
import {
  getPublicIdentityLabel,
  sanitizePronouns,
  STANDARD_REPORT_REASONS,
} from '../lib/inclusion';
import { DailyNotesStrip } from './DailyNotesStrip';
import { PendingLikesBubbles } from './PendingLikesBubbles';
import { FounderVipBadge } from './FounderVipBadge';
import { PrideBadge } from './PrideBadge';
import { VerifiedBadge } from './VerifiedBadge';

const CHAT_REPORT_REASONS = STANDARD_REPORT_REASONS;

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
  session?: UserSession;
  matches: MatchRecord[];
  profiles: Profile[];
  incomingLikes?: IncomingLikeRecord[];
  outgoingLikes?: OutgoingLikeRecord[];
  blockedIds?: string[];
  partnerTypingIds?: string[];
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
  onUpdateDailyNote?: (note: string | null) => void;
  onUpdatePresenceMode?: (mode: PresenceMode) => void;
  onGoToDiscover: () => void;
  compactDesktopSidebar?: boolean;
}

export const MatchesChat: React.FC<MatchesChatProps> = ({
  session,
  matches,
  profiles,
  incomingLikes = [],
  outgoingLikes = [],
  blockedIds = [],
  partnerTypingIds = [],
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
  onUpdateDailyNote,
  onUpdatePresenceMode,
  onGoToDiscover,
  compactDesktopSidebar = false,
}) => {
  const [draft, setDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [safetyAction, setSafetyAction] = useState<'none' | 'block' | 'report' | 'unmatch'>('none');
  const [reportReason, setReportReason] = useState<string>(CHAT_REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [panelPhotoIdx, setPanelPhotoIdx] = useState(0);
  const [remoteTypingActive, setRemoteTypingActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [teamWelcomeOpen, setTeamWelcomeOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingChannelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const typingHideTimerRef = useRef<number | null>(null);
  const lastTypingSentAtRef = useRef<number>(0);

  const visibleMatches = matches.filter((m) => !blockedIds.includes(m.profileId));
  const visibleIncomingLikes = incomingLikes.filter(
    (like) =>
      !blockedIds.includes(like.profileId) &&
      !visibleMatches.some((m) => m.profileId === like.profileId)
  );
  const visibleOutgoingLikes = outgoingLikes.filter(
    (like) =>
      !blockedIds.includes(like.profileId) &&
      !visibleMatches.some((m) => m.profileId === like.profileId) &&
      !visibleIncomingLikes.some((l) => l.profileId === like.profileId)
  );
  const activeMatch =
    visibleMatches.find((m) => m.profileId === selectedProfileId) || visibleMatches[0] || null;
  const activeProfile = activeMatch
    ? profiles.find((p) => p.id === activeMatch.profileId) || null
    : null;

  const isPartnerTyping = Boolean(
    activeProfile && (remoteTypingActive || partnerTypingIds.includes(activeProfile.id))
  );
  const activePresenceBadge = activeProfile
    ? getReciprocalPresenceBadge(session?.presenceMode, activeProfile)
    : null;
  const activeNoteVisible = activeProfile
    ? isNoteActive(activeProfile.dailyNote, activeProfile.dailyNoteAt)
    : false;

  const activePhotos = useMemo(() => getProfilePhotos(activeProfile), [activeProfile]);
  const safePanelPhotoIdx =
    activePhotos.length > 0 ? Math.min(panelPhotoIdx, activePhotos.length - 1) : 0;

  useEffect(() => {
    setSafetyAction('none');
    setPanelPhotoIdx(0);
    setDrawerOpen(false);
    setEmojiOpen(false);
    setRemoteTypingActive(false);
  }, [activeMatch?.profileId]);

  // Ephemeral Supabase Realtime Broadcast typing channel (zero SQL required)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !session?.id || !activeProfile?.id) {
      typingChannelRef.current = null;
      return;
    }
    const matchId = [session.id, activeProfile.id].sort().join('__');
    const channel = supabase.channel(`tria-typing-${matchId}`, {
      config: { broadcast: { self: false } },
    });
    channel
      .on('broadcast', { event: 'typing' }, (msg) => {
        const senderId =
          msg && typeof msg.payload === 'object' && msg.payload !== null
            ? String((msg.payload as { profileId?: string }).profileId ?? '')
            : '';
        if (senderId && senderId === activeProfile.id) {
          setRemoteTypingActive(true);
          if (typingHideTimerRef.current) {
            window.clearTimeout(typingHideTimerRef.current);
          }
          typingHideTimerRef.current = window.setTimeout(() => {
            setRemoteTypingActive(false);
          }, 3200);
        }
      })
      .subscribe();
    typingChannelRef.current = channel;

    return () => {
      if (typingHideTimerRef.current) {
        window.clearTimeout(typingHideTimerRef.current);
      }
      if (supabase) {
        void supabase.removeChannel(channel);
      }
      typingChannelRef.current = null;
    };
  }, [session?.id, activeProfile?.id]);

  // Hide typing bubble as soon as a new message arrives
  useEffect(() => {
    setRemoteTypingActive(false);
  }, [activeMatch?.messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMatch?.messages.length, activeMatch?.profileId, isPartnerTyping]);

  const emitTypingSignal = () => {
    if (!session?.id || !typingChannelRef.current) return;
    const now = Date.now();
    if (now - lastTypingSentAtRef.current < 1600) return;
    lastTypingSentAtRef.current = now;
    void typingChannelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: { profileId: session.id },
    });
  };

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
          {activeProfile.photoCaptions?.[safePanelPhotoIdx] && !isHidden && (
            <span className="absolute bottom-3 left-4 max-w-[85%] truncate px-3 py-1 rounded-full bg-[#FD297B]/85 backdrop-blur-sm text-[11px] font-bold text-white shadow">
              {activeProfile.photoCaptions[safePanelPhotoIdx]}
            </span>
          )}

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
          <div className="space-y-1.5">
            {activePresenceBadge && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#12141A] text-[11px] font-bold shadow w-fit">
                <span
                  className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                  aria-hidden="true"
                />
                <span className="leading-none whitespace-nowrap">{activePresenceBadge.label}</span>
              </div>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-2xl font-extrabold text-white">
                {activeProfile.name}
              </h3>
              <span className="font-mono-num text-lg text-zinc-300">{activeProfile.ages}</span>
              {activeProfile.verifiedSelfie && <VerifiedBadge label="" size="sm" />}
              <FounderVipBadge record={activeProfile} size="sm" showNumber />
              {activeProfile.showPrideBadge && <PrideBadge size="sm" />}
            </div>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FF5864] shrink-0" />
              <span>
                {activeProfile.type}
                {getPublicIdentityLabel(activeProfile.identityLabel)
                  ? ` · ${getPublicIdentityLabel(activeProfile.identityLabel)}`
                  : ''}
                {sanitizePronouns(activeProfile.pronouns)
                  ? ` · ${sanitizePronouns(activeProfile.pronouns)}`
                  : ''}
                {' · '}
                {activeProfile.city}, {activeProfile.state} ·{' '}
                {activeProfile.distanceKm} km
              </span>
            </p>
          </div>

          {activeProfile.isFounderVip && activeProfile.founderVipPhrase && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-0.5">
              <p className="text-[10px] font-bold text-amber-300">
                Passaporte VIP Fundador
                {activeProfile.founderVipNumber ? ` · #${activeProfile.founderVipNumber} de 100` : ''}
              </p>
              <p className="text-xs text-amber-100/95 leading-snug">
                “{activeProfile.founderVipPhrase}”
              </p>
            </div>
          )}

          {activeNoteVisible && activeProfile.dailyNote && (
            <div className="p-3 rounded-xl bg-[#161A26] border border-[#FF5864]/25 space-y-0.5">
              <p className="text-[10px] font-semibold text-[#FF8A84]">
                Nota 24h · {formatNoteRemaining(activeProfile.dailyNoteAt)}
              </p>
              <p className="text-xs text-zinc-100 leading-snug">“{activeProfile.dailyNote}”</p>
            </div>
          )}

          {activeProfile.bio && (
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed pt-3 border-t border-white/[0.07]">
              {activeProfile.bio}
            </p>
          )}

          {Array.isArray(activeProfile.profilePrompts) &&
            activeProfile.profilePrompts.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-white/[0.07]">
                {activeProfile.profilePrompts.map((pr) => (
                  <div
                    key={pr.id}
                    className="p-3 rounded-xl bg-[#121520] border border-white/[0.08] space-y-0.5"
                  >
                    <p className="text-[10px] font-semibold text-[#FF8A80]">{pr.question}</p>
                    <p className="text-xs font-semibold text-white leading-snug">“{pr.answer}”</p>
                  </div>
                ))}
              </div>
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
                <span>Nota Trisal</span>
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
        {(visibleIncomingLikes.length > 0 || visibleOutgoingLikes.length > 0) && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                Curtidas pendentes
              </h3>
              <span className="text-[11px] text-zinc-400">Borradas até o match</span>
            </div>
            <PendingLikesBubbles
              incomingLikes={visibleIncomingLikes}
              outgoingLikes={visibleOutgoingLikes}
              profiles={profiles}
              onLikeBack={onLikeBack}
              onPassLike={onPassLike}
            />
          </div>
        )}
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
              : visibleOutgoingLikes.length > 0
                ? 'Suas curtidas enviadas ficam em bolinhas borradas acima até a outra pessoa aceitar.'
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

        {/* Welcome card from Equipe Trisal Brasil so newcomers never see an empty cold chat */}
        <button
          type="button"
          onClick={() => setTeamWelcomeOpen(true)}
          className="w-full p-4 rounded-2xl bg-[#12141A] hover:bg-[#171A23] border border-white/[0.08] flex items-center gap-3.5 text-left transition-colors cursor-pointer"
        >
          <div className="w-12 h-12 rounded-full tria-gradient flex items-center justify-center text-white shrink-0 shadow-md">
            <Flame className="w-6 h-6 fill-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="font-display text-sm font-bold text-white truncate">
                Equipe Trisal Brasil
              </p>
              <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            </div>
            <p className="text-xs text-zinc-400 truncate mt-0.5">
              Boas-vindas e dicas rápidas para conexões seguras no Beta Gratuito.
            </p>
          </div>
        </button>

        {teamWelcomeOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setTeamWelcomeOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-[#12141A] border border-white/10 p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full tria-gradient flex items-center justify-center text-white shrink-0">
                    <Flame className="w-5 h-5 fill-white" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Equipe Trisal Brasil
                    </h3>
                    <p className="text-[11px] text-zinc-400">Mensagem oficial · Zero anúncios</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTeamWelcomeOpen(false)}
                  aria-label="Fechar"
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs text-zinc-300 leading-relaxed">
                <p>
                  Bem-vindo(a)! Enquanto os primeiros perfis da sua região chegam, aqui vão 3
                  dicas simples para ter ótimas conexões por aqui:
                </p>
                <div className="p-3.5 rounded-xl bg-[#0D0F15] border border-white/[0.08] space-y-2">
                  <p>
                    <strong className="text-white">1. Capriche nas fotos e perguntas:</strong>{' '}
                    perfis completos e legendas leves geram muito mais conversas reais.
                  </p>
                  <p>
                    <strong className="text-white">2. Respeito e consentimento primeiro:</strong>{' '}
                    use o Selo Azul, combine limites antes e aproveite o Modo Discreto se quiser.
                  </p>
                  <p>
                    <strong className="text-white">3. Privacidade de verdade:</strong> sem
                    anunciantes, sem compartilhar seu contato e com avaliação apenas após match.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTeamWelcomeOpen(false);
                  onGoToDiscover();
                }}
                className="w-full min-h-[42px] rounded-xl tria-gradient text-white text-xs font-bold cursor-pointer"
              >
                Explorar perfis agora
              </button>
            </div>
          </div>
        )}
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
        <div className="px-4 py-3 border-b border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Chat</h2>
            <span className="text-xs text-zinc-400">
              {visibleMatches.length} {visibleMatches.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
          <label className="relative block">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Buscar ${visibleMatches.length} ${visibleMatches.length === 1 ? 'match' : 'matches'}…`}
              className="w-full min-h-[38px] pl-9 pr-3 rounded-full bg-[#191C24] border border-white/[0.08] focus:border-[#FF5864]/50 focus:outline-none text-xs text-white placeholder:text-zinc-500"
            />
          </label>
        </div>

        {session && onUpdateDailyNote && onUpdatePresenceMode && (
          <div className="px-4 py-2.5 border-b border-white/[0.08] bg-[#0F1118]">
            <DailyNotesStrip
              session={session}
              matches={visibleMatches}
              profiles={profiles}
              blockedIds={blockedIds}
              compact
              onUpdateDailyNote={onUpdateDailyNote}
              onUpdatePresenceMode={onUpdatePresenceMode}
              onSelectMatch={onSelectMatch}
            />
          </div>
        )}

        {(visibleIncomingLikes.length > 0 || visibleOutgoingLikes.length > 0) && (
          <div className="px-4 py-3 border-b border-white/[0.08] bg-[#101218]">
            <PendingLikesBubbles
              incomingLikes={visibleIncomingLikes}
              outgoingLikes={visibleOutgoingLikes}
              profiles={profiles}
              compact
              onLikeBack={onLikeBack}
              onPassLike={onPassLike}
            />
          </div>
        )}

        {/* Horizontal Novos Matches rounded vertical cards */}
        {visibleMatches.length > 0 && (
          <div className="px-4 py-3 border-b border-white/[0.08] space-y-2">
            <p className="text-[11px] font-bold text-zinc-300 tracking-wide">
              Novos Matches
            </p>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {visibleMatches.slice(0, 8).map((match) => {
                const prof = profiles.find((p) => p.id === match.profileId);
                if (!prof) return null;
                const photo = getProfilePhotos(prof)[0];
                const blurred = prof.discreetMode && !match.photoUnlocked;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => onSelectMatch(prof.id)}
                    className="relative w-16 h-20 rounded-xl overflow-hidden bg-[#191C24] border border-white/10 hover:border-[#FF5864]/60 shrink-0 cursor-pointer transition-colors"
                  >
                    {photo && !failedImages[prof.id] ? (
                      <img
                        src={photo}
                        alt={prof.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [prof.id]: true }))
                        }
                        className={`w-full h-full object-cover ${blurred ? 'blur-md scale-110' : ''}`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-zinc-300">
                        {prof.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/90 to-transparent" />
                    <span className="absolute bottom-1 inset-x-1 text-[10px] font-bold text-white truncate text-center">
                      {prof.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
          <button
            type="button"
            onClick={() => setTeamWelcomeOpen(true)}
            className="w-full text-left px-4 py-3 flex items-center gap-3.5 hover:bg-[#161922] transition-colors cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full tria-gradient flex items-center justify-center text-white shrink-0">
              <Flame className="w-5 h-5 fill-white" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="font-display text-sm font-semibold text-white truncate">
                  Equipe Trisal Brasil
                </p>
                <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              </div>
              <p className="text-xs text-zinc-400 truncate mt-0.5">
                Dicas de segurança e privacidade no Beta Gratuito.
              </p>
            </div>
          </button>

          {visibleMatches
            .filter((match) => {
              const q = searchQuery.trim().toLowerCase();
              if (!q) return true;
              const prof = profiles.find((p) => p.id === match.profileId);
              return Boolean(
                prof &&
                  (prof.name.toLowerCase().includes(q) ||
                    prof.city.toLowerCase().includes(q) ||
                    prof.type.toLowerCase().includes(q))
              );
            })
            .map((match) => {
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

      {teamWelcomeOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTeamWelcomeOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#12141A] border border-white/10 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full tria-gradient flex items-center justify-center text-white shrink-0">
                  <Flame className="w-5 h-5 fill-white" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Equipe Trisal Brasil
                  </h3>
                  <p className="text-[11px] text-zinc-400">Mensagem oficial · Zero anúncios</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTeamWelcomeOpen(false)}
                aria-label="Fechar"
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0D0F15] border border-white/[0.08] space-y-2 text-xs text-zinc-300 leading-relaxed">
              <p>
                <strong className="text-white">• Respeito e consentimento:</strong> combine
                limites antes do encontro e use o Selo Azul para mais tranquilidade.
              </p>
              <p>
                <strong className="text-white">• Privacidade de verdade:</strong> sem anúncios,
                sem venda de dados e com Modo Discreto sempre disponível.
              </p>
              <p>
                <strong className="text-white">• Precisou se proteger?</strong> toque no ícone de
                informações no topo da conversa para denunciar, bloquear ou desfazer o match.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTeamWelcomeOpen(false)}
              className="w-full min-h-[42px] rounded-xl tria-gradient text-white text-xs font-bold cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}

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
                  <p className="text-[11px] text-zinc-400 truncate flex items-center gap-1.5">
                    {isPartnerTyping ? (
                      <span className="text-emerald-400 font-medium">digitando...</span>
                    ) : (
                      <>
                        {activePresenceBadge && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              activePresenceBadge.tone === 'emerald'
                                ? 'bg-emerald-400'
                                : 'bg-[#38BDF8]'
                            }`}
                          />
                        )}
                        <span className="truncate">
                          {activePresenceBadge
                            ? `${activePresenceBadge.label} · ${activeProfile.city}, ${activeProfile.state}`
                            : `Você deu match com ${activeProfile.name.split(' ')[0]} · ${activeProfile.city}, ${activeProfile.state}`}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setReportReason(CHAT_REPORT_REASONS[0]);
                    setReportDetails('');
                    setSafetyAction('report');
                  }}
                  aria-label="Denunciar este perfil"
                  title="Denúncia confidencial (não é não)"
                  className="min-h-[36px] px-2.5 rounded-full bg-[#1C1216] hover:bg-[#FF453A]/25 border border-[#FF453A]/35 text-[#FF8A84] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Denunciar</span>
                </button>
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
              <div className="px-4 sm:px-6 py-3.5 bg-[#1A1215] border-b border-[#FF453A]/35 space-y-2.5 text-xs">
                <div className="space-y-0.5">
                  <p className="font-bold text-white inline-flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5 text-[#FF5864]" />
                    <span>Não é não · Denúncia confidencial</span>
                  </p>
                  <p className="text-[11px] text-zinc-300 leading-snug">
                    Não toleramos nenhum desconforto ou desrespeito. Sua denúncia é sigilosa e levada
                    muito a sério — a pessoa é bloqueada imediatamente para você.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Motivo da denúncia no chat"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="flex-1 min-w-[200px] min-h-[36px] px-3 py-1.5 rounded-lg bg-[#090A0D] border border-white/15 text-zinc-100 text-xs focus:border-[#FF5864] focus:outline-none"
                  >
                    {CHAT_REPORT_REASONS.map((reason) => (
                      <option key={reason} value={reason} className="bg-[#12141A]">
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Conte em poucas palavras o que aconteceu (opcional)..."
                  className="w-full px-3 py-2 rounded-lg bg-[#090A0D] border border-white/15 text-zinc-100 text-xs focus:border-[#FF5864] focus:outline-none resize-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSafetyAction('none');
                      setReportDetails('');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1A1E27] text-zinc-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const detail = reportDetails.trim();
                      onBlockProfile(
                        activeProfile.id,
                        detail
                          ? `Denúncia no chat: ${reportReason} — ${detail}`
                          : `Denúncia no chat: ${reportReason}`
                      );
                      setSafetyAction('none');
                      setReportDetails('');
                    }}
                    className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] text-white font-bold cursor-pointer whitespace-nowrap"
                  >
                    Denunciar e bloquear
                  </button>
                </div>
              </div>
            )}

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-[#090A0D]">
              <div className="max-w-lg mx-auto p-3.5 rounded-2xl bg-[#11131B] border border-white/[0.06] text-xs text-zinc-400 text-center leading-relaxed">
                <strong className="text-zinc-200">Acordo Trisal:</strong> respeito, consentimento,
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
              {isPartnerTyping && (
                <div className="flex items-end gap-2 justify-start">
                  {renderAvatar(activeProfile, 'w-7 h-7')}
                  <div
                    className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[#191C26] border border-white/[0.07] inline-flex items-center gap-1.5"
                    aria-label={`${activeProfile.name} está digitando`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-tria-typing-dot" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-tria-typing-dot"
                      style={{ animationDelay: '160ms' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-zinc-300 animate-tria-typing-dot"
                      style={{ animationDelay: '320ms' }}
                    />
                  </div>
                </div>
              )}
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
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (e.target.value.trim()) emitTypingSignal();
                }}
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
