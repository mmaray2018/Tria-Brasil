import React, { useState } from 'react';
import {
  BadgeCheck,
  EyeOff,
  Flame,
  Heart,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AppTab,
  IncomingLikeRecord,
  MatchRecord,
  Profile,
  UserSession,
} from '../types';

interface TinderSidebarProps {
  session: UserSession;
  activeTab: AppTab;
  matches: MatchRecord[];
  profiles: Profile[];
  incomingLikes: IncomingLikeRecord[];
  blockedIds: string[];
  selectedChatId: string | null;
  onOpenProfile: () => void;
  onOpenDiscover: () => void;
  onOpenFilters: () => void;
  onSelectMatch: (profileId: string) => void;
  onLikeBack: (profile: Profile) => void;
  onPassLike: (profile: Profile) => void;
}

export const TinderSidebar: React.FC<TinderSidebarProps> = ({
  session,
  activeTab,
  matches,
  profiles,
  incomingLikes,
  blockedIds,
  selectedChatId,
  onOpenProfile,
  onOpenDiscover,
  onOpenFilters,
  onSelectMatch,
  onLikeBack,
  onPassLike,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'matches' | 'messages'>('matches');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedLikeId, setSelectedLikeId] = useState<string | null>(null);

  const visibleMatches = matches.filter((m) => !blockedIds.includes(m.profileId));
  const visibleIncomingLikes = incomingLikes.filter(
    (like) =>
      !blockedIds.includes(like.profileId) &&
      !visibleMatches.some((m) => m.profileId === like.profileId)
  );

  // Messages tab prioritizes matches that already have real messages (fallback: all matches)
  const conversationMatches = visibleMatches.filter((m) =>
    m.messages.some((msg) => msg.sender !== 'system')
  );
  const messageList = conversationMatches.length > 0 ? conversationMatches : visibleMatches;

  const totalUnreadMsgs = visibleMatches.reduce((sum, m) => sum + m.unreadCount, 0);
  const selectedLike =
    visibleIncomingLikes.find((l) => l.profileId === selectedLikeId) || null;
  const selectedLikeProfile = selectedLike
    ? profiles.find((p) => p.id === selectedLike.profileId) || null
    : null;

  const handleImgError = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <aside
      aria-label="Menu lateral de matches e conversas"
      className="hidden lg:flex lg:flex-col w-[320px] xl:w-[348px] shrink-0 bg-[#0E1016] border-r border-white/[0.08] sticky top-16 h-[calc(100vh-4rem)]"
    >
      {/* Top User Strip (Tinder Web style) */}
      <div className="px-4 py-3.5 bg-gradient-to-r from-[#FF453A]/20 via-[#191420] to-[#0E1016] border-b border-white/[0.08] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer group text-left"
        >
          {session.imageUrl && !failedImages['me'] ? (
            <img
              src={session.imageUrl}
              alt={session.name}
              onError={() => handleImgError('me')}
              className="w-9 h-9 rounded-full object-cover border border-white/20 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#1F2330] border border-white/15 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {session.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate group-hover:text-[#FF6961] transition-colors">
              {session.name}
            </p>
            <p className="text-[11px] text-zinc-400 truncate">
              {session.city}, {session.state}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenDiscover}
            title="Ir para Descobrir (cards)"
            aria-label="Ir para Descobrir"
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
              activeTab === 'discover'
                ? 'bg-[#FF453A] border-[#FF453A] text-white'
                : 'bg-[#171A23] border-white/10 text-zinc-300 hover:text-white'
            }`}
          >
            <Flame className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenFilters}
            title="Filtros de busca"
            aria-label="Abrir filtros"
            className="w-9 h-9 rounded-full bg-[#171A23] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Matches | Mensagens Tabs */}
      <div className="grid grid-cols-2 border-b border-white/[0.08] bg-[#0E1016]">
        <button
          type="button"
          onClick={() => setSidebarTab('matches')}
          className={`relative py-3 text-xs font-bold tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
            sidebarTab === 'matches' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <span>Matches</span>
          {(visibleMatches.length > 0 || visibleIncomingLikes.length > 0) && (
            <span className="font-mono-num text-[11px] text-[#FF453A]">
              {visibleMatches.length + visibleIncomingLikes.length}
            </span>
          )}
          {sidebarTab === 'matches' && (
            <span className="absolute bottom-0 left-4 right-4 h-[3px] rounded-t-full bg-[#FF453A]" />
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
            <span className="font-mono-num text-[10px] font-bold bg-[#FF453A] text-white px-1.5 py-0.5 rounded-full leading-none">
              {totalUnreadMsgs}
            </span>
          )}
          {sidebarTab === 'messages' && (
            <span className="absolute bottom-0 left-4 right-4 h-[3px] rounded-t-full bg-[#FF453A]" />
          )}
        </button>
      </div>

      {/* Sidebar Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {sidebarTab === 'matches' ? (
          <div className="space-y-3">
            {visibleIncomingLikes.length === 0 && visibleMatches.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#161922] border border-white/[0.08] flex items-center justify-center text-[#FF453A]">
                  <Heart className="w-6 h-6" />
                </div>
                <p className="font-display text-sm font-bold text-white">
                  Seus matches vão aparecer aqui
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Curta perfis nos cards ao lado. Quem te curtir aparece primeiro aqui com foto
                  borrada.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {/* Blurred Incoming Likes First (Tinder Gold vibe) */}
                  {visibleIncomingLikes.map((like) => {
                    const prof = profiles.find((p) => p.id === like.profileId);
                    const isActive = selectedLikeId === like.profileId;
                    return (
                      <button
                        key={`like_${like.profileId}`}
                        type="button"
                        onClick={() => setSelectedLikeId(isActive ? null : like.profileId)}
                        className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-[#090A0D] border transition-all cursor-pointer ${
                          isActive
                            ? 'border-[#FF453A] ring-2 ring-[#FF453A]/40'
                            : like.direction === 'super'
                              ? 'border-[#38BDF8]/80'
                              : 'border-amber-400/70 hover:border-amber-300'
                        }`}
                      >
                        {prof?.imageUrl && !failedImages[prof.id] ? (
                          <img
                            src={prof.imageUrl}
                            alt="Curtiu você"
                            referrerPolicy="no-referrer"
                            onError={() => handleImgError(prof.id)}
                            className="w-full h-full object-cover blur-lg scale-125 brightness-75 select-none pointer-events-none"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#2B1142] via-[#1B1324] to-[#4A1219]" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-between p-1.5">
                          <div className="flex justify-end">
                            {like.direction === 'super' ? (
                              <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#090A0D] flex items-center justify-center">
                                <Sparkles className="w-3 h-3" />
                              </span>
                            ) : (
                              <span className="w-5 h-5 rounded-full bg-amber-400 text-[#090A0D] flex items-center justify-center">
                                <Heart className="w-2.5 h-2.5 fill-[#090A0D]" />
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-bold text-white leading-tight text-left truncate">
                            {like.direction === 'super' ? 'Prioritária' : `${prof?.state ?? 'Novo'} · ?`}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                  {/* Confirmed Match Photo Tiles */}
                  {visibleMatches.map((match) => {
                    const prof = profiles.find((p) => p.id === match.profileId);
                    if (!prof) return null;
                    const isSelected = activeTab === 'matches' && selectedChatId === prof.id;
                    const isHidden = prof.discreetMode && !match.photoUnlocked;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => onSelectMatch(prof.id)}
                        className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-[#161922] border transition-all cursor-pointer group ${
                          isSelected
                            ? 'border-[#FF453A] ring-2 ring-[#FF453A]/35'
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
                              <EyeOff className="w-5 h-5 text-[#FF453A]" />
                            ) : (
                              <span className="text-sm font-bold text-zinc-300">
                                {prof.name.slice(0, 2).toUpperCase()}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent flex flex-col justify-between p-1.5">
                          <div className="flex justify-end">
                            {match.unreadCount > 0 && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#FF453A] ring-2 ring-[#0E1016]" />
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

                {/* Inline action card when clicking a blurred incoming like */}
                {selectedLike && (
                  <div className="p-3 rounded-xl bg-[#141720] border border-[#FF453A]/35 space-y-2.5 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-white">
                        {selectedLike.direction === 'super'
                          ? 'Conexão Prioritária recebida!'
                          : 'Alguém curtiu você'}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {selectedLikeProfile
                          ? `${selectedLikeProfile.type} · ${selectedLikeProfile.city}, ${selectedLikeProfile.state}`
                          : 'Curta de volta para liberar foto e chat.'}
                      </p>
                    </div>
                    {selectedLikeProfile && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onPassLike(selectedLikeProfile);
                            setSelectedLikeId(null);
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#1B1F2A] hover:bg-[#252A38] text-zinc-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Passar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onLikeBack(selectedLikeProfile);
                            setSelectedLikeId(null);
                          }}
                          className="flex-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Heart className="w-3 h-3 fill-white" />
                          <span>Match!</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] -mx-3">
            {messageList.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-1.5">
                <p className="font-display text-sm font-bold text-white">
                  Nenhuma conversa ainda
                </p>
                <p className="text-xs text-zinc-400">
                  Clique em uma foto na aba Matches para começar a conversar.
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
                      isSelected ? 'bg-[#191D28]' : 'hover:bg-[#141720]'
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
                          <EyeOff className="w-4 h-4 text-[#FF453A]" />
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
                      <span className="font-mono-num text-[10px] font-bold bg-[#FF453A] text-white px-2 py-0.5 rounded-full shrink-0">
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
    </aside>
  );
};
