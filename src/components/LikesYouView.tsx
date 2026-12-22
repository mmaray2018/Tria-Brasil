import React, { useState } from 'react';
import { BadgeCheck, Heart, MapPin, ShieldCheck, Sparkles, X } from 'lucide-react';
import { IncomingLikeRecord, MatchRecord, Profile } from '../types';

interface LikesYouViewProps {
  incomingLikes: IncomingLikeRecord[];
  matches: MatchRecord[];
  profiles: Profile[];
  blockedIds: string[];
  onLikeBack: (profile: Profile) => void;
  onPassLike: (profile: Profile) => void;
  onGoToDiscover: () => void;
}

export const LikesYouView: React.FC<LikesYouViewProps> = ({
  incomingLikes,
  matches,
  profiles,
  blockedIds,
  onLikeBack,
  onPassLike,
  onGoToDiscover,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'super' | 'sp'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const cleanLikes = incomingLikes.filter(
    (like) =>
      !blockedIds.includes(like.profileId) &&
      !matches.some((m) => m.profileId === like.profileId)
  );

  const filteredLikes = cleanLikes.filter((like) => {
    const prof = profiles.find((p) => p.id === like.profileId);
    if (filterMode === 'super') return like.direction === 'super';
    if (filterMode === 'sp') return prof?.state === 'SP';
    return true;
  });

  const selectedLike = filteredLikes.find((l) => l.profileId === selectedId) || null;
  const selectedProfile = selectedLike
    ? profiles.find((p) => p.id === selectedLike.profileId) || null
    : null;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span>Curtidas recebidas</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {cleanLikes.length}{' '}
            {cleanLikes.length === 1 ? 'pessoa curtiu você' : 'pessoas curtiram você'}
          </h1>
          <p className="text-sm text-zinc-400">
            As fotos ficam borradas por discrição até você curtir de volta e confirmar o match.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#12141A] border border-white/[0.08]">
          {[
            { id: 'all' as const, label: `Todas (${cleanLikes.length})` },
            {
              id: 'super' as const,
              label: `Super (${cleanLikes.filter((l) => l.direction === 'super').length})`,
            },
            {
              id: 'sp' as const,
              label: `Só SP (${cleanLikes.filter((l) => profiles.find((p) => p.id === l.profileId)?.state === 'SP').length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilterMode(tab.id);
                setSelectedId(null);
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-amber-400/20 text-amber-300'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredLikes.length === 0 ? (
        <div className="p-10 sm:p-14 rounded-3xl bg-[#12141A] border border-white/[0.08] text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400">
            <Heart className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-white">
              {cleanLikes.length === 0
                ? 'Nenhuma curtida pendente agora'
                : 'Nenhuma curtida nesse filtro'}
            </h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Continue deslizando nos cards em Descobrir. Assim que alguém curtir seu perfil, vai
              aparecer aqui imediatamente com foto borrada.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="min-h-[44px] px-6 py-2.5 rounded-xl tria-gradient text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            Ir para Descobrir
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredLikes.map((like) => {
              const prof = profiles.find((p) => p.id === like.profileId);
              const isSelected = selectedId === like.profileId;
              const isSuper = like.direction === 'super';
              return (
                <button
                  key={like.profileId}
                  type="button"
                  onClick={() => setSelectedId(isSelected ? null : like.profileId)}
                  className={`group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#12141A] border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#FF5864] ring-2 ring-[#FF5864]/45 scale-[1.01]'
                      : isSuper
                        ? 'border-[#38BDF8]/70 hover:border-[#38BDF8]'
                        : 'border-amber-400/50 hover:border-amber-300'
                  }`}
                >
                  {prof?.imageUrl && !failedImages[prof.id] ? (
                    <img
                      src={prof.imageUrl}
                      alt="Alguém que curtiu você"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [prof.id]: true }))}
                      className="w-full h-full object-cover blur-2xl scale-125 brightness-75 select-none pointer-events-none"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#3B173E] via-[#1B1325] to-[#4A1420]" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent p-3.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      {prof?.verifiedSelfie ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#38BDF8]">
                          <BadgeCheck className="w-4 h-4" />
                        </span>
                      ) : (
                        <span />
                      )}
                      {isSuper ? (
                        <span className="w-8 h-8 rounded-full bg-[#38BDF8] text-[#090A0D] flex items-center justify-center shadow-lg">
                          <Sparkles className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="w-8 h-8 rounded-full bg-amber-400 text-[#090A0D] flex items-center justify-center shadow-lg">
                          <Heart className="w-4 h-4 fill-[#090A0D]" />
                        </span>
                      )}
                    </div>

                    <div className="text-left space-y-0.5">
                      <p className="font-display text-sm font-bold text-white leading-tight">
                        {isSuper ? 'Super Like' : 'Curtiu você'}
                      </p>
                      <p className="text-xs text-zinc-300 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#FF5864] shrink-0" />
                        <span className="truncate">
                          {prof ? `${prof.type} · ${prof.state}` : 'Toque para responder'}
                        </span>
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedLike && (
            <div className="p-5 rounded-2xl bg-[#12141A] border border-white/15 flex flex-wrap items-center justify-between gap-4 animate-tria-sheet-up">
              <div className="space-y-1 min-w-0">
                <p className="font-display text-base font-bold text-white">
                  {selectedLike.direction === 'super'
                    ? 'Você recebeu um Super Like!'
                    : 'Essa pessoa quer conversar com você'}
                </p>
                <p className="text-xs sm:text-sm text-zinc-300 flex flex-wrap items-center gap-2">
                  <span>
                    {selectedProfile
                      ? `${selectedProfile.type} · ${selectedProfile.city}, ${selectedProfile.state}`
                      : 'Curta de volta para liberar foto e chat.'}
                  </span>
                  {selectedProfile?.verifiedSelfie && (
                    <span className="inline-flex items-center gap-1 text-[#38BDF8] text-xs">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Selo Azul
                    </span>
                  )}
                </p>
              </div>

              {selectedProfile && (
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onPassLike(selectedProfile);
                      setSelectedId(null);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B1F2A] hover:bg-[#252B3B] border border-white/10 text-zinc-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4 text-[#FF453A]" />
                    <span>Dispensar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLikeBack(selectedProfile);
                      setSelectedId(null);
                    }}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-[#090A0D]" />
                    <span>Curtir de volta</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
