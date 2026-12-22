import React, { useState } from 'react';
import { Clock, EyeOff, Heart, Sparkles, X } from 'lucide-react';
import { IncomingLikeRecord, OutgoingLikeRecord, Profile } from '../types';

interface PendingLikesBubblesProps {
  incomingLikes: IncomingLikeRecord[];
  outgoingLikes: OutgoingLikeRecord[];
  profiles: Profile[];
  compact?: boolean;
  onOpenLikesPage?: () => void;
  onLikeBack?: (profile: Profile) => void;
  onPassLike?: (profile: Profile) => void;
}

export const PendingLikesBubbles: React.FC<PendingLikesBubblesProps> = ({
  incomingLikes,
  outgoingLikes,
  profiles,
  compact = false,
  onOpenLikesPage,
  onLikeBack,
  onPassLike,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [activeBubble, setActiveBubble] = useState<{
    kind: 'incoming' | 'outgoing';
    profileId: string;
  } | null>(null);

  if (incomingLikes.length === 0 && outgoingLikes.length === 0) {
    return null;
  }

  const sizeClass = compact ? 'w-[58px] h-[58px]' : 'w-[64px] h-[64px]';
  const activeIncoming =
    activeBubble?.kind === 'incoming'
      ? incomingLikes.find((l) => l.profileId === activeBubble.profileId) || null
      : null;
  const activeOutgoing =
    activeBubble?.kind === 'outgoing'
      ? outgoingLikes.find((l) => l.profileId === activeBubble.profileId) || null
      : null;
  const activeProfile = activeBubble
    ? profiles.find((p) => p.id === activeBubble.profileId) || null
    : null;

  const firstIncomingProfile = incomingLikes[0]
    ? profiles.find((p) => p.id === incomingLikes[0].profileId) || null
    : null;

  const renderBlurredPhoto = (prof: Profile | null, key: string) => {
    const src = (prof && Array.isArray(prof.photos) && prof.photos[0]) || prof?.imageUrl;
    if (src && !failedImages[key]) {
      return (
        <img
          src={src}
          alt="Aguardando match"
          referrerPolicy="no-referrer"
          onError={() => setFailedImages((prev) => ({ ...prev, [key]: true }))}
          className="w-full h-full object-cover blur-md scale-125 brightness-75 select-none pointer-events-none"
        />
      );
    }
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#3C173E] via-[#1C1428] to-[#4A1220] flex items-center justify-center">
        {prof?.discreetMode ? (
          <EyeOff className="w-4 h-4 text-white/70" />
        ) : (
          <Heart className="w-4 h-4 text-white/60" />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-start gap-3 overflow-x-auto pb-1">
        {/* Golden Counter Bubble: Incoming Likes ("Curtidas") */}
        {incomingLikes.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (onOpenLikesPage) {
                onOpenLikesPage();
              } else {
                setActiveBubble((prev) =>
                  prev?.kind === 'incoming' && prev.profileId === incomingLikes[0].profileId
                    ? null
                    : { kind: 'incoming', profileId: incomingLikes[0].profileId }
                );
              }
            }}
            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
          >
            <div className="relative">
              <div
                className={`${sizeClass} rounded-full p-[2.5px] bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-400 shadow-lg shadow-amber-500/15 transition-transform group-active:scale-95`}
              >
                <div className="w-full h-full rounded-full overflow-hidden bg-[#090A0D] ring-2 ring-[#0D0F15] relative">
                  {renderBlurredPhoto(firstIncomingProfile, `sum_${incomingLikes[0].profileId}`)}
                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                    <span className="font-mono-num text-xs font-extrabold text-amber-300 drop-shadow">
                      +{incomingLikes.length}
                    </span>
                  </div>
                </div>
              </div>
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-[#090A0D] font-mono-num text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#0D0F15]">
                {incomingLikes.length}
              </span>
            </div>
            <span className="text-[10px] font-semibold text-amber-300 whitespace-nowrap max-w-[68px] truncate">
              Curtidas
            </span>
          </button>
        )}

        {/* Individual Incoming Blurred Bubbles */}
        {incomingLikes.slice(0, 6).map((like) => {
          const prof = profiles.find((p) => p.id === like.profileId) || null;
          const isSelected =
            activeBubble?.kind === 'incoming' && activeBubble.profileId === like.profileId;
          const isSuper = like.direction === 'super';
          return (
            <button
              key={`in_${like.profileId}`}
              type="button"
              onClick={() =>
                setActiveBubble(
                  isSelected ? null : { kind: 'incoming', profileId: like.profileId }
                )
              }
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
            >
              <div className="relative">
                <div
                  className={`${sizeClass} rounded-full p-[2.5px] transition-transform group-active:scale-95 ${
                    isSelected
                      ? 'bg-white'
                      : isSuper
                        ? 'bg-gradient-to-tr from-sky-500 to-cyan-300'
                        : 'bg-gradient-to-tr from-amber-500 to-yellow-300'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#090A0D] ring-2 ring-[#0D0F15]">
                    {renderBlurredPhoto(prof, `in_${like.profileId}`)}
                  </div>
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-[#0D0F15] ${
                    isSuper
                      ? 'bg-[#38BDF8] text-[#090A0D]'
                      : 'bg-amber-400 text-[#090A0D]'
                  }`}
                >
                  {isSuper ? (
                    <Sparkles className="w-2.5 h-2.5" />
                  ) : (
                    <Heart className="w-2.5 h-2.5 fill-[#090A0D]" />
                  )}
                </span>
              </div>
              <span className="text-[10px] font-medium text-zinc-300 whitespace-nowrap max-w-[66px] truncate">
                {isSuper ? 'Super' : prof?.state || 'Novo'}
              </span>
            </button>
          );
        })}

        {/* Outgoing Pending Likes ("Aguardando" until the other person accepts) */}
        {outgoingLikes.map((like) => {
          const prof = profiles.find((p) => p.id === like.profileId) || null;
          const isSelected =
            activeBubble?.kind === 'outgoing' && activeBubble.profileId === like.profileId;
          const isSuper = like.direction === 'super';
          return (
            <button
              key={`out_${like.profileId}`}
              type="button"
              onClick={() =>
                setActiveBubble(
                  isSelected ? null : { kind: 'outgoing', profileId: like.profileId }
                )
              }
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
            >
              <div className="relative">
                <div
                  className={`${sizeClass} rounded-full p-[2.5px] transition-transform group-active:scale-95 ${
                    isSelected
                      ? 'bg-white'
                      : isSuper
                        ? 'bg-gradient-to-tr from-[#38BDF8] to-indigo-400'
                        : 'tria-gradient'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#090A0D] ring-2 ring-[#0D0F15]">
                    {renderBlurredPhoto(prof, `out_${like.profileId}`)}
                  </div>
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#161922] border border-white/20 text-[#FF655B] flex items-center justify-center ring-2 ring-[#0D0F15]">
                  <Clock className="w-2.5 h-2.5" />
                </span>
              </div>
              <span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap max-w-[66px] truncate">
                {prof ? prof.name.split(' ')[0] : 'Aguard.'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline bubble detail popover */}
      {activeIncoming && (
        <div className="p-3 rounded-xl bg-[#151822] border border-amber-400/35 space-y-2 text-xs animate-tria-sheet-up">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold text-white">
                {activeIncoming.direction === 'super'
                  ? 'Super Like recebido!'
                  : 'Alguém curtiu você'}
              </p>
              <p className="text-[11px] text-zinc-400">
                {activeProfile
                  ? `${activeProfile.type} · ${activeProfile.city}, ${activeProfile.state}`
                  : 'Curta de volta para liberar foto e chat.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveBubble(null)}
              aria-label="Fechar aviso"
              className="text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {activeProfile && (onLikeBack || onPassLike) && (
            <div className="flex items-center gap-2">
              {onPassLike && (
                <button
                  type="button"
                  onClick={() => {
                    onPassLike(activeProfile);
                    setActiveBubble(null);
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#1D212E] hover:bg-[#272C3D] text-zinc-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Passar</span>
                </button>
              )}
              {onLikeBack && (
                <button
                  type="button"
                  onClick={() => {
                    onLikeBack(activeProfile);
                    setActiveBubble(null);
                  }}
                  className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Heart className="w-3 h-3 fill-[#090A0D]" />
                  <span>Match!</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {activeOutgoing && (
        <div className="p-3 rounded-xl bg-[#151822] border border-[#FF5864]/35 flex items-start justify-between gap-2 text-xs animate-tria-sheet-up">
          <div className="space-y-0.5 min-w-0">
            <p className="font-semibold text-white">
              Aguardando {activeProfile ? activeProfile.name.split(' ')[0] : 'resposta'}
            </p>
            <p className="text-[11px] text-zinc-400 leading-snug">
              Você curtiu{activeProfile ? ` (${activeProfile.city}, ${activeProfile.state})` : ''}.
              A foto fica borrada aqui até aceitar de volta — aí libera o match e o chat!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveBubble(null)}
            aria-label="Fechar aviso"
            className="text-zinc-500 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
