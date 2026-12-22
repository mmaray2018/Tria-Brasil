import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Eye,
  EyeOff,
  Flag,
  Heart,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { IncomingLikeRecord, MatchRecord, Profile } from '../types';

const CHAT_REPORT_REASONS = [
  'Assédio ou desrespeito',
  'Perfil falso ou golpe',
  'Vazamento de foto ou print',
  'Menor de 18 anos / conteúdo ilegal',
  'Outro motivo',
];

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
  onTogglePhotoUnlock: (profileId: string) => void;
  onBlockProfile: (profileId: string, reason?: string) => void;
  onOpenReviewForProfile: (profileId: string) => void;
  onGoToDiscover: () => void;
  compactDesktopSidebar?: boolean;
}

const QUICK_STARTERS = [
  'Vamos combinar limites e desejos antes?',
  'Vocês preferem local próprio ou hotel discreto?',
  'Topam tomar um drink em local neutro antes?',
];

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
  onTogglePhotoUnlock,
  onBlockProfile,
  onOpenReviewForProfile,
  onGoToDiscover,
  compactDesktopSidebar = false,
}) => {
  const [draft, setDraft] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [safetyAction, setSafetyAction] = useState<'none' | 'block' | 'report'>('none');
  const [reportReason, setReportReason] = useState<string>(CHAT_REPORT_REASONS[0]);
  const [selectedLikeId, setSelectedLikeId] = useState<string | null>(null);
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

  useEffect(() => {
    setSafetyAction('none');
  }, [activeMatch?.profileId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMatch?.messages.length, activeMatch?.profileId]);

  const renderIncomingLikesSection = (compact = false) => {
    if (visibleIncomingLikes.length === 0) return null;
    return (
      <div
        className={
          compact
            ? 'p-4 border-b border-white/[0.08] bg-[#101218] space-y-3'
            : 'p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-[#FF453A]/30 space-y-4 text-left'
        }
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#FF453A] fill-[#FF453A] shrink-0" />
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
                    ? 'border-[#FF453A] ring-2 ring-[#FF453A]/40'
                    : like.direction === 'super'
                      ? 'border-[#38BDF8]/70'
                      : 'border-white/15 hover:border-white/30'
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
                    {like.direction === 'super' ? (
                      <span className="w-6 h-6 rounded-full bg-[#38BDF8]/90 text-[#090A0D] flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="w-6 h-6 rounded-full bg-[#FF453A]/90 text-white flex items-center justify-center">
                        <Heart className="w-3 h-3 fill-white" />
                      </span>
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold text-white leading-tight">
                      {like.direction === 'super' ? 'Prioritária' : 'Curtiu você'}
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
                  ? 'Alguém enviou uma Conexão Prioritária'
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
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-white" />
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

  if (visibleMatches.length === 0) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-10 sm:py-16 space-y-6">
        {renderIncomingLikesSection(false)}
        <div className="p-8 sm:p-12 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#1B1F2A] flex items-center justify-center text-[#FF453A]">
            <MessageCircle className="w-7 h-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Nenhum match confirmado ainda
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            {visibleIncomingLikes.length > 0
              ? 'Você já tem curtida(s) borrada(s) acima! Curta de volta para liberar o match e o chat.'
              : 'Curta perfis verificados no baralho para liberar o chat direto com proteção de discrição e avaliações de segurança.'}
          </p>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Ir para Descobrir
          </button>
        </div>
      </section>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !draft.trim()) return;
    onSendMessage(activeProfile.id, draft.trim());
    setDraft('');
  };

  const renderAvatar = (profile: Profile, sizeClass: string) => {
    const isHidden = profile.discreetMode && !matches.find((m) => m.profileId === profile.id)?.photoUnlocked;
    if (profile.imageUrl && !failedImages[profile.id] && !isHidden) {
      return (
        <img
          src={profile.imageUrl}
          alt={profile.name}
          referrerPolicy="no-referrer"
          onError={() => setFailedImages((p) => ({ ...p, [profile.id]: true }))}
          className={`${sizeClass} rounded-xl object-cover shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-xl bg-[#1C202B] border border-white/10 flex items-center justify-center shrink-0 text-xs font-bold text-zinc-300`}
      >
        {isHidden ? <EyeOff className="w-4 h-4 text-[#FF453A]" /> : profile.name.slice(0, 2).toUpperCase()}
      </div>
    );
  };

  return (
    <section
      className={
        compactDesktopSidebar
          ? 'max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-20 lg:py-5'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20 md:py-8'
      }
    >
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${
          compactDesktopSidebar
            ? 'h-[calc(100vh-148px)] lg:h-[calc(100vh-104px)] min-h-[540px]'
            : 'h-[calc(100vh-148px)] min-h-[540px]'
        }`}
      >
        {/* Match List (hidden on lg+ when TinderSidebar is already shown beside it) */}
        <aside
          className={`${
            compactDesktopSidebar ? 'lg:hidden ' : 'lg:col-span-4 '
          }bg-[#12141A] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col ${
            selectedProfileId ? 'hidden' : 'flex'
          } ${compactDesktopSidebar ? '' : selectedProfileId ? 'lg:flex' : ''}`}
        >
          <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">
              Conexões ({visibleMatches.length})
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
                    <span className="font-mono-num text-[11px] font-bold bg-[#FF453A] text-white px-2 py-0.5 rounded-md">
                      {match.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Chat Room */}
        <div
          className={`${
            compactDesktopSidebar ? 'lg:col-span-12 ' : 'lg:col-span-8 '
          }bg-[#12141A] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col ${
            selectedProfileId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activeMatch && activeProfile ? (
            <>
              {/* Chat Header */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#14171F]">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectMatch('')}
                    aria-label="Voltar à lista de matches"
                    className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-300 hover:bg-white/5 cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  {compactDesktopSidebar && (
                    <button
                      type="button"
                      onClick={onGoToDiscover}
                      aria-label="Voltar para os cards"
                      title="Voltar para Descobrir"
                      className="hidden lg:inline-flex min-h-[36px] px-2.5 py-1 rounded-lg bg-[#1D212B] hover:bg-[#252B38] border border-white/10 text-xs font-medium text-zinc-200 items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Cards</span>
                    </button>
                  )}
                  {renderAvatar(activeProfile, 'w-10 h-10')}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                        {activeProfile.name}
                      </h3>
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      {activeProfile.type} · {activeProfile.city}, {activeProfile.state} · Nota{' '}
                      {activeProfile.safety.overall.toFixed(1)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeProfile.discreetMode && (
                    <button
                      type="button"
                      onClick={() => onTogglePhotoUnlock(activeProfile.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1D212B] hover:bg-[#252B38] border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {activeMatch.photoUnlocked ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#FF453A]" />
                          <span>Ocultar discreto</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Liberar foto</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenReviewForProfile(activeProfile.id)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1D212B] hover:bg-[#252B38] border border-white/10 text-xs font-medium text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-300" />
                    <span>Avaliar segurança</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReportReason(CHAT_REPORT_REASONS[0]);
                      setSafetyAction(safetyAction === 'report' ? 'none' : 'report');
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1D212B] hover:bg-[#2A171A] border border-white/10 hover:border-[#FF453A]/40 text-xs font-medium text-zinc-200 hover:text-[#FF6961] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Denunciar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSafetyAction(safetyAction === 'block' ? 'none' : 'block')}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1D212B] hover:bg-[#2A171A] border border-white/10 hover:border-[#FF453A]/40 text-xs font-medium text-zinc-200 hover:text-[#FF6961] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Bloquear</span>
                  </button>
                </div>
              </div>

              {safetyAction === 'block' && (
                <div className="px-4 sm:px-6 py-3 bg-[#1A1215] border-b border-[#FF453A]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-zinc-200">
                    Bloquear <strong className="text-white">{activeProfile.name}</strong>? Esse
                    perfil some dos matches e não poderá mais mandar mensagem.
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
                    className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-[#090A0D] border border-white/10 text-zinc-100 text-xs focus:border-[#FF453A] focus:outline-none"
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

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-[#0D0F14]">
                <div className="p-3.5 rounded-xl bg-[#13161E] border border-white/[0.06] text-xs text-zinc-400 leading-relaxed">
                  <strong className="text-zinc-200">Acordo de conversa TRÍA:</strong> Alinhem
                  desejos, preservativo, discrição e local antes do encontro. Ao final, avalie
                  para fortalecer a segurança da comunidade.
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
                      className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                          isMe
                            ? 'bg-[#FF453A] text-white rounded-br-sm'
                            : 'bg-[#191C24] text-zinc-100 border border-white/[0.07] rounded-bl-sm'
                        }`}
                      >
                        <p>{msg.text}</p>
                        <p
                          className={`font-mono-num text-[10px] mt-1 ${
                            isMe ? 'text-white/75 text-right' : 'text-zinc-500'
                          }`}
                        >
                          {msg.timestamp}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Consent Starters */}
              <div className="px-4 py-2.5 border-t border-white/[0.06] bg-[#111319] flex items-center gap-2 overflow-x-auto">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => onSendMessage(activeProfile.id, starter)}
                    className="px-3 py-1.5 rounded-lg bg-[#191C24] hover:bg-[#222733] border border-white/10 text-xs text-zinc-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {starter}
                  </button>
                ))}
              </div>

              {/* Message Input */}
              <form
                onSubmit={handleSubmit}
                className="p-3 sm:p-4 border-t border-white/[0.08] bg-[#12141A] flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Escrever para ${activeProfile.name}...`}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white placeholder-zinc-500 text-sm focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Enviar mensagem"
                  className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] disabled:bg-[#232630] disabled:text-zinc-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
};
