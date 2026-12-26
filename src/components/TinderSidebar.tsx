import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Compass,
  EyeOff,
  Flame,
  Heart,
  LayoutDashboard,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { computeProfileStrength, getReciprocalPresenceBadge } from '../lib/presence';
import {
  AppTab,
  IncomingLikeRecord,
  MatchRecord,
  OutgoingLikeRecord,
  PresenceMode,
  Profile,
  UserSession,
} from '../types';
import { FlamingHeartLogo } from './FlamingHeartLogo';
import { DailyNotesStrip } from './DailyNotesStrip';
import { PendingLikesBubbles } from './PendingLikesBubbles';

interface TinderSidebarProps {
  session: UserSession;
  activeTab: AppTab;
  isFounder?: boolean;
  matches: MatchRecord[];
  profiles: Profile[];
  incomingLikes: IncomingLikeRecord[];
  outgoingLikes?: OutgoingLikeRecord[];
  blockedIds: string[];
  selectedChatId: string | null;
  onOpenProfile: () => void;
  onOpenDiscover: () => void;
  onOpenExplore: () => void;
  onOpenLikes: () => void;
  onOpenReviews: () => void;
  onOpenAdmin?: () => void;
  onOpenFilters: () => void;
  onSelectMatch: (profileId: string) => void;
  onLikeBack: (profile: Profile) => void;
  onPassLike: (profile: Profile) => void;
  onUpdateDailyNote?: (note: string | null) => void;
  onUpdatePresenceMode?: (mode: PresenceMode) => void;
}

export const TinderSidebar: React.FC<TinderSidebarProps> = ({
  session,
  activeTab,
  isFounder = false,
  matches,
  profiles,
  incomingLikes,
  outgoingLikes = [],
  blockedIds,
  selectedChatId,
  onOpenProfile,
  onOpenDiscover,
  onOpenExplore,
  onOpenLikes,
  onOpenReviews,
  onOpenAdmin,
  onOpenFilters,
  onSelectMatch,
  onLikeBack,
  onPassLike,
  onUpdateDailyNote,
  onUpdatePresenceMode,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'matches' | 'messages'>('matches');
  const [searchQuery, setSearchQuery] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const profileStrength = useMemo(() => computeProfileStrength(session), [session]);

  const visibleMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (blockedIds.includes(m.profileId)) return false;
      if (!q) return true;
      const prof = profiles.find((p) => p.id === m.profileId);
      if (!prof) return false;
      return (
        prof.name.toLowerCase().includes(q) ||
        prof.city.toLowerCase().includes(q) ||
        prof.state.toLowerCase().includes(q)
      );
    });
  }, [matches, blockedIds, profiles, searchQuery]);

  const visibleIncomingLikes = useMemo(
    () =>
      incomingLikes.filter(
        (like) =>
          !blockedIds.includes(like.profileId) &&
          !matches.some((m) => m.profileId === like.profileId)
      ),
    [incomingLikes, blockedIds, matches]
  );

  const visibleOutgoingLikes = useMemo(
    () =>
      outgoingLikes.filter(
        (like) =>
          !blockedIds.includes(like.profileId) &&
          !matches.some((m) => m.profileId === like.profileId) &&
          !visibleIncomingLikes.some((l) => l.profileId === like.profileId)
      ),
    [outgoingLikes, blockedIds, matches, visibleIncomingLikes]
  );

  const conversationMatches = visibleMatches.filter((m) =>
    m.messages.some((msg) => msg.sender !== 'system')
  );
  const messageList = conversationMatches.length > 0 ? conversationMatches : visibleMatches;

  const totalUnreadMsgs = matches
    .filter((m) => !blockedIds.includes(m.profileId))
    .reduce((sum, m) => sum + m.unreadCount, 0);

  const handleImgError = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  const myAvatar = (Array.isArray(session.photos) && session.photos[0]) || session.imageUrl;

  return (
    <aside
      aria-label="Menu lateral de navegação, matches e conversas"
      className="hidden lg:flex lg:flex-col w-[328px] xl:w-[356px] shrink-0 bg-[#0D0F15] border-r border-white/[0.08] sticky top-0 h-screen"
    >
      {/* Top Gradient Command Strip (Exact Tinder Web vibe) */}
      <div className="px-4 py-3.5 tria-gradient flex items-center justify-between gap-2 shadow-lg">
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer group text-left"
          title="Abrir Meu Perfil"
        >
          {myAvatar && !failedImages['me'] ? (
            <img
              src={myAvatar}
              alt={session.name}
              referrerPolicy="no-referrer"
              onError={() => handleImgError('me')}
              className="w-9 h-9 rounded-full object-cover border-2 border-white/80 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-black/30 border-2 border-white/75 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {session.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate leading-tight group-hover:underline">
              {session.name.split(' ')[0]}
            </p>
            <p className="text-[11px] text-white/95 whitespace-nowrap leading-tight inline-flex items-center gap-1.5 overflow-visible mt-0.5">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#090A0D]/80 ring-1 ring-white/25 overflow-visible shrink-0">
                <FlamingHeartLogo size="xs" />
              </span>
              <span className="truncate font-semibold">Trisal Brasil</span>
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenDiscover}
            title="Descobrir (cards)"
            aria-label="Ir para Descobrir"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'discover'
                ? 'bg-white text-[#FD297B]'
                : 'bg-black/20 hover:bg-black/35 text-white'
            }`}
          >
            <Flame className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={onOpenExplore}
            title="Explorar categorias"
            aria-label="Abrir Explorar"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'explore'
                ? 'bg-white text-[#FD297B]'
                : 'bg-black/20 hover:bg-black/35 text-white'
            }`}
          >
            <Compass className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenLikes}
            title="Quem te curtiu"
            aria-label="Abrir Curtidas"
            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'likes'
                ? 'bg-white text-amber-500'
                : 'bg-black/20 hover:bg-black/35 text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {visibleIncomingLikes.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-400 text-[#090A0D] font-mono-num text-[9px] font-extrabold flex items-center justify-center">
                {visibleIncomingLikes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenFilters}
            title="Filtros"
            aria-label="Abrir filtros"
            className="w-9 h-9 rounded-full bg-black/20 hover:bg-black/35 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Matches | Mensagens Tabs */}
      <div className="grid grid-cols-2 border-b border-white/[0.08] bg-[#0D0F15]">
        <button
          type="button"
          onClick={() => setSidebarTab('matches')}
          className={`relative py-3 text-xs font-bold tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            sidebarTab === 'matches' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <span>Matches</span>
          {visibleMatches.length + visibleIncomingLikes.length > 0 && (
            <span className="font-mono-num text-[11px] text-[#FF5864]">
              {visibleMatches.length + visibleIncomingLikes.length}
            </span>
          )}
          {sidebarTab === 'matches' && (
            <span className="absolute bottom-0 left-5 right-5 h-[3px] rounded-t-full tria-gradient" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSidebarTab('messages')}
          className={`relative py-3 text-xs font-bold tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            sidebarTab === 'messages' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <span>Mensagens</span>
          {totalUnreadMsgs > 0 && (
            <span className="font-mono-num text-[10px] font-bold tria-gradient text-white px-1.5 py-0.5 rounded-full leading-none">
              {totalUnreadMsgs}
            </span>
          )}
          {sidebarTab === 'messages' && (
            <span className="absolute bottom-0 left-5 right-5 h-[3px] rounded-t-full tria-gradient" />
          )}
        </button>
      </div>

      {/* Quick Search Bar */}
      <div className="px-3 pt-2.5 pb-1">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar match por nome ou cidade..."
            aria-label="Buscar matches"
            className="w-full h-9 pl-8 pr-7 rounded-xl bg-[#151822] border border-white/[0.06] focus:border-[#FF5864]/60 text-xs text-white placeholder-zinc-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="absolute right-2 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Sidebar Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {sidebarTab === 'matches' ? (
          <div className="space-y-3">
            {!searchQuery && onUpdateDailyNote && onUpdatePresenceMode && (
              <div className="pb-2 border-b border-white/[0.07]">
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

            {visibleIncomingLikes.length === 0 &&
            visibleOutgoingLikes.length === 0 &&
            visibleMatches.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2.5">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#161922] border border-white/[0.08] flex items-center justify-center text-[#FF5864]">
                  <Heart className="w-6 h-6" />
                </div>
                <p className="font-display text-sm font-bold text-white">
                  {searchQuery ? 'Nenhum match encontrado' : 'Seus matches vão aparecer aqui'}
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {searchQuery
                    ? 'Tente outro nome ou limpe a busca acima.'
                    : 'Curta perfis nos cards ao lado. Curtidas pendentes e quem te curtir aparecem aqui em bolinhas borradas.'}
                </p>
              </div>
            ) : (
              <>
                {!searchQuery &&
                  (visibleIncomingLikes.length > 0 || visibleOutgoingLikes.length > 0) && (
                    <div className="pb-2 border-b border-white/[0.07]">
                      <PendingLikesBubbles
                        incomingLikes={visibleIncomingLikes}
                        outgoingLikes={visibleOutgoingLikes}
                        profiles={profiles}
                        compact
                        onOpenLikesPage={onOpenLikes}
                        onLikeBack={onLikeBack}
                        onPassLike={onPassLike}
                      />
                    </div>
                  )}

                {visibleMatches.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {/* Confirmed Match Photo Tiles */}
                    {visibleMatches.map((match) => {
                      const prof = profiles.find((p) => p.id === match.profileId);
                      if (!prof) return null;
                      const isSelected = activeTab === 'matches' && selectedChatId === prof.id;
                      const isHidden = prof.discreetMode && !match.photoUnlocked;
                      const presence = getReciprocalPresenceBadge(session.presenceMode, prof);
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => onSelectMatch(prof.id)}
                          className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-[#161922] border transition-all cursor-pointer group ${
                            isSelected
                              ? 'border-[#FF5864] ring-2 ring-[#FF5864]/40'
                              : 'border-white/10 hover:border-white/30'
                          }`}
                        >
                          {prof.imageUrl && !failedImages[prof.id] && !isHidden ? (
                            <img
                              src={prof.imageUrl}
                              alt={prof.name}
                              referrerPolicy="no-referrer"
                              onError={() => handleImgError(prof.id)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#1B1F2A] flex items-center justify-center">
                              {isHidden ? (
                                <EyeOff className="w-5 h-5 text-[#FF5864]" />
                              ) : (
                                <span className="text-sm font-bold text-zinc-300">
                                  {prof.name.slice(0, 2).toUpperCase()}
                                </span>
                              )}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent flex flex-col justify-between p-1.5">
                            <div className="flex items-center justify-between">
                              {presence ? (
                                <span
                                  className={`w-2 h-2 rounded-full ring-2 ring-black/60 ${
                                    presence.tone === 'emerald' ? 'bg-emerald-400' : 'bg-[#38BDF8]'
                                  }`}
                                />
                              ) : (
                                <span />
                              )}
                              {match.unreadCount > 0 && (
                                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5864] ring-2 ring-[#0D0F15]" />
                              )}
                            </div>
                            <div className="flex items-center gap-1 min-w-0">
                              <p className="text-[11px] font-bold text-white truncate">
                                {prof.name.split(' ')[0]}
                              </p>
                              {prof.verifiedSelfie && (
                                <BadgeCheck className="w-3 h-3 text-[#38BDF8] shrink-0" />
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] -mx-3">
            {messageList.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-1.5">
                <p className="font-display text-sm font-bold text-white">Nenhuma conversa ainda</p>
                <p className="text-xs text-zinc-400">
                  Clique em uma foto na aba Matches para conversar.
                </p>
              </div>
            ) : (
              messageList.map((match) => {
                const prof = profiles.find((p) => p.id === match.profileId);
                if (!prof) return null;
                const isSelected = activeTab === 'matches' && selectedChatId === prof.id;
                const isHidden = prof.discreetMode && !match.photoUnlocked;
                const lastMsg = match.messages[match.messages.length - 1];

                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => onSelectMatch(prof.id)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#191D29]' : 'hover:bg-[#141721]'
                    }`}
                  >
                    {prof.imageUrl && !failedImages[prof.id] && !isHidden ? (
                      <img
                        src={prof.imageUrl}
                        alt={prof.name}
                        referrerPolicy="no-referrer"
                        onError={() => handleImgError(prof.id)}
                        className="w-12 h-12 rounded-full object-cover shrink-0 border border-white/10"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#1C202B] border border-white/10 flex items-center justify-center shrink-0 text-xs font-bold text-zinc-300">
                        {isHidden ? (
                          <EyeOff className="w-4 h-4 text-[#FF5864]" />
                        ) : (
                          prof.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="font-display text-sm font-semibold text-white truncate">
                          {prof.name}
                        </p>
                        {prof.verifiedSelfie && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {lastMsg ? lastMsg.text : `${prof.city}, ${prof.state}`}
                      </p>
                    </div>

                    {match.unreadCount > 0 && (
                      <span className="font-mono-num text-[10px] font-bold tria-gradient text-white px-2 py-0.5 rounded-full shrink-0">
                        {match.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Subtle Profile Strength Nudge (only while below 100%) */}
      {profileStrength.percent < 100 && (
        <button
          type="button"
          onClick={onOpenProfile}
          className="px-3 py-2 border-t border-white/[0.06] bg-[#0F121A] hover:bg-[#151924] transition-colors text-left space-y-1 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-zinc-200 truncate">
              Perfil {profileStrength.percent}% completo
            </span>
            <span className="text-[#FF655B] font-semibold shrink-0">Completar</span>
          </div>
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full tria-gradient rounded-full transition-all"
              style={{ width: `${profileStrength.percent}%` }}
            />
          </div>
        </button>
      )}

      {/* Compact Sidebar Footer (Safety Reviews + Founder Panel only) */}
      <div className="p-2.5 border-t border-white/[0.08] bg-[#0B0D12] flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenReviews}
          className={`flex-1 min-h-[38px] px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'reviews'
              ? 'bg-white/10 text-white'
              : 'bg-[#141720] hover:bg-[#1C202B] text-zinc-300'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Avaliações</span>
        </button>

        {isFounder && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[38px] px-3 rounded-xl tria-gradient text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Painel</span>
          </button>
        )}
      </div>
    </aside>
  );
};
