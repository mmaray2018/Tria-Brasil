import React, { useState } from 'react';
import { MessageCircle, ShieldCheck, X } from 'lucide-react';
import { Profile } from '../types';
import { VerifiedBadge } from './VerifiedBadge';

interface MatchModalProps {
  profile: Profile | null;
  onStartChat: (profileId: string) => void;
  onClose: () => void;
}

export const MatchModal: React.FC<MatchModalProps> = ({
  profile,
  onStartChat,
  onClose,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!profile) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
    >
      <div className="w-full max-w-md bg-[#12141A] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
        <div className="relative h-64 bg-[#181B24]">
          {profile.imageUrl && !imgFailed ? (
            <img
              src={profile.imageUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1C202C] to-[#0E1016] flex items-center justify-center">
              <span className="font-display text-3xl font-bold text-zinc-300">
                {profile.name.slice(0, 2).toUpperCase()}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#12141A] via-[#12141A]/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar aviso de match"
            className="absolute top-4 right-4 min-h-[40px] min-w-[40px] rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6">
            <p className="font-mono-num text-xs font-semibold text-[#FF453A]">
              Conexão mútua confirmada
            </p>
            <h2 id="match-modal-title" className="font-display text-2xl font-bold text-white mt-0.5">
              Deu Match com {profile.name}
            </h2>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-zinc-300 bg-[#0B0C10] border border-white/[0.07] rounded-xl px-4 py-3">
            {profile.verifiedSelfie ? (
              <VerifiedBadge label="Perfil verificado" size="md" />
            ) : (
              <span className="inline-flex items-center gap-1.5 text-zinc-400 font-medium">
                <ShieldCheck className="w-4 h-4 text-zinc-500" />
                Conversa protegida
              </span>
            )}
            <span className="font-mono-num text-zinc-200">
              Nota {profile.safety.overall.toFixed(1)} · {profile.safety.totalReviews} aval.
            </span>
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed">
            Interesse recíproco registrado em {profile.city}, {profile.state}. Conversem com
            clareza sobre desejos, limites e discrição.
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onStartChat(profile.id)}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Abrir conversa agora</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#191C24] hover:bg-[#222631] text-zinc-300 text-sm font-medium transition-colors cursor-pointer"
            >
              Continuar no baralho
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
