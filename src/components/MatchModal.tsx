import React, { useEffect, useState } from 'react';
import { EyeOff, Heart, Send, X } from 'lucide-react';
import { Profile } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

interface MatchModalProps {
  profile: Profile | null;
  myName?: string;
  myPhotoUrl?: string | null;
  onStartChat: (profileId: string) => void;
  onSendFirstMessage?: (profileId: string, text: string) => void;
  onClose: () => void;
}

const MATCH_STARTERS = [
  'Oi! Adorei o match, como está o dia?',
  'Que vibe incrível a de vocês!',
  'De qual bairro/região vocês são?',
];

export const MatchModal: React.FC<MatchModalProps> = ({
  profile,
  myName = 'Você',
  myPhotoUrl = null,
  onStartChat,
  onSendFirstMessage,
  onClose,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [myImgFailed, setMyImgFailed] = useState(false);
  const [firstMsg, setFirstMsg] = useState('');

  useEffect(() => {
    setImgFailed(false);
    setFirstMsg('');
  }, [profile?.id]);

  useEffect(() => {
    setMyImgFailed(false);
  }, [myPhotoUrl]);

  if (!profile) return null;

  const partnerPhotoUrl =
    (Array.isArray(profile.photos) && profile.photos[0]) || profile.imageUrl;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = firstMsg.trim();
    if (!text) return;
    if (onSendFirstMessage) {
      onSendFirstMessage(profile.id, text);
      setFirstMsg('');
    } else {
      onStartChat(profile.id);
    }
  };

  const renderCircleAvatar = (
    url: string | null | undefined,
    label: string,
    failed: boolean,
    onErr: () => void,
    tiltClass: string,
    isDiscreet = false
  ) => (
    <div
      className={`relative w-24 h-24 sm:w-36 sm:h-36 rounded-full overflow-hidden border-[3px] border-white/85 shadow-[0_18px_50px_rgba(253,41,123,0.35)] bg-[#1B1E28] flex flex-col items-center justify-center shrink-0 ${tiltClass}`}
    >
      {url && !failed && !isDiscreet ? (
        <img
          src={url}
          alt={label}
          referrerPolicy="no-referrer"
          onError={onErr}
          className="w-full h-full object-cover"
        />
      ) : isDiscreet ? (
        <>
          <EyeOff className="w-6 h-6 sm:w-7 sm:h-7 text-[#FF5864]" />
          <span className="text-[10px] font-semibold text-zinc-300 mt-1">Discreto</span>
        </>
      ) : (
        <span className="font-display text-xl sm:text-2xl font-bold text-white">
          {label.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080C]/94 backdrop-blur-md p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
    >
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(253,41,123,0.28),transparent_62%)]"
      />

      {/* Subtle floating hearts */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {['left-[14%] bottom-10', 'left-[32%] bottom-4', 'right-[26%] bottom-8', 'right-[12%] bottom-12'].map(
          (pos, idx) => (
            <Heart
              key={pos}
              style={{ animationDelay: `${idx * 0.7}s` }}
              className={`absolute ${pos} w-6 h-6 text-[#FF5864]/70 fill-[#FF5864]/60 animate-tria-float-heart`}
            />
          )
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Continuar deslizando"
        className="fixed top-4 right-4 sm:top-5 sm:right-5 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer z-20"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="relative z-10 w-full max-w-sm sm:max-w-md my-auto py-8 text-center space-y-5 sm:space-y-6 animate-tria-match-pop">
        <div className="space-y-1.5 sm:space-y-2">
          <p className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.2em] uppercase text-[#FF825C]">
            Conexão mútua no Trisal Brasil
          </p>
          <h2
            id="match-modal-title"
            className="font-display text-4xl sm:text-5xl font-extrabold italic tracking-tight tria-gradient-text"
          >
            Deu Match!
          </h2>
          <p className="text-sm text-zinc-200 flex items-center justify-center gap-1.5 flex-wrap">
            <span>Você e</span>
            <strong className="text-white">{profile.name}</strong>
            {profile.verifiedSelfie && <VerifiedBadge label="" size="sm" />}
            <span>se curtiram.</span>
          </p>
        </div>

        {/* Both Photos Side by Side */}
        <div className="flex items-center justify-center -space-x-4 sm:-space-x-5 py-1">
          {renderCircleAvatar(myPhotoUrl, myName, myImgFailed, () => setMyImgFailed(true), '-rotate-6')}
          <div className="relative z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full tria-gradient border-2 border-white flex items-center justify-center shadow-2xl shrink-0">
            <Heart className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-white" />
          </div>
          {renderCircleAvatar(
            partnerPhotoUrl,
            profile.name,
            imgFailed,
            () => setImgFailed(true),
            'rotate-6',
            profile.discreetMode
          )}
        </div>

        {profile.discreetMode && (
          <p className="text-[11px] text-zinc-400 -mt-2">
            Perfil com Modo Discreto ativo — foto pode ser liberada na conversa.
          </p>
        )}

        {/* Instant First Message Composer */}
        <form onSubmit={handleSend} className="space-y-3">
          <div className="flex items-center gap-2 p-1.5 rounded-full bg-[#151822] border border-white/15 focus-within:border-[#FF5864]">
            <input
              type="text"
              value={firstMsg}
              onChange={(e) => setFirstMsg(e.target.value)}
              placeholder={`Diga oi para ${profile.name.split(' ')[0]}...`}
              className="flex-1 min-w-0 bg-transparent px-3.5 sm:px-4 py-2 text-sm text-white placeholder-zinc-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!firstMsg.trim()}
              aria-label="Enviar primeira mensagem"
              className="min-h-[40px] px-4 rounded-full tria-gradient disabled:bg-none disabled:bg-white/10 disabled:text-zinc-400 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enviar</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {MATCH_STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => {
                  if (onSendFirstMessage) {
                    onSendFirstMessage(profile.id, starter);
                  } else {
                    onStartChat(profile.id);
                  }
                }}
                className="px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-xs text-zinc-200 leading-snug transition-colors cursor-pointer"
              >
                {starter}
              </button>
            ))}
          </div>
        </form>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() => onStartChat(profile.id)}
            className="w-full min-h-[44px] rounded-full bg-white/12 hover:bg-white/20 border border-white/15 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Abrir conversa
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] text-zinc-400 hover:text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Continuar deslizando
          </button>
        </div>
      </div>
    </div>
  );
};
