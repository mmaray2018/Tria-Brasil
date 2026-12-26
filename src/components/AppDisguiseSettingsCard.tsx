import React, { useEffect, useState } from 'react';
import { CheckCircle2, Crown, Lock, Shield, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  DISGUISE_EVENT_NAME,
  getStoredDisguise,
  AppDisguiseOption,
} from '../lib/appDisguise';
import { AppDisguiseModal } from './AppDisguiseModal';

interface AppDisguiseSettingsCardProps {
  canUseDisguise: boolean;
}

export const AppDisguiseSettingsCard: React.FC<AppDisguiseSettingsCardProps> = ({
  canUseDisguise,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [disguise, setDisguise] = useState<AppDisguiseOption>(() => getStoredDisguise());
  const [modalOpen, setModalOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const next = getStoredDisguise();
      setDisguise(next);
    };
    window.addEventListener(DISGUISE_EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISGUISE_EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <>
      <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-[#FF453A]">
              Privacidade &gt; Ícone do app
            </p>
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FF453A]" />
              <span>Ícone camuflado na tela inicial</span>
            </h3>
          </div>
          {canUseDisguise ? (
            <span
              className={`text-[11px] font-semibold shrink-0 ${
                disguise.isCamouflaged ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {disguise.isCamouflaged ? 'Camuflado' : 'Liberado'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 shrink-0">
              <Lock className="w-3 h-3" />
              <span>VIP 100</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#090A0D] border border-white/[0.07]">
          <img
            src={disguise.icon192}
            alt={disguise.name}
            className="w-12 h-12 rounded-xl shrink-0 bg-[#12141A]"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{disguise.name}</p>
            <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">
              {canUseDisguise
                ? disguise.isCamouflaged
                  ? 'Notificações mostram apenas "Você tem uma novidade".'
                  : 'Liberado para sua conta: escolha Calculadora, Notas, Clima, Treino ou Compras.'
                : 'Recurso exclusivo do Fundador, dos Primeiros 100 VIP Fundadores e (em breve) de planos pagos.'}
            </p>
          </div>
        </div>

        {!canUseDisguise && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-[11px] text-amber-100 leading-snug flex items-start gap-2">
            <Crown className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Quem entra nos <strong className="text-amber-200">Primeiros 100 VIP Fundadores</strong>{' '}
              recebe o Ícone Camuflado grátis por 1 ano. Depois do lançamento, ele fará parte dos
              planos pagos.
            </span>
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-100 leading-snug flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{savedNotice}</span>
          </div>
        )}

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Aviso honesto: para mudar o <strong className="text-zinc-200">nome ou o ícone</strong> que
          já está na tela inicial do celular, é preciso desinstalar o atalho antigo e instalar o
          novo. Seu login e suas conversas não se perdem.
        </p>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            canUseDisguise
              ? 'bg-[#181B23] hover:bg-[#222634] border-white/10 text-zinc-100'
              : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-400/30 text-amber-200'
          }`}
        >
          {canUseDisguise ? (
            <Smartphone className="w-4 h-4 text-[#FF453A]" />
          ) : (
            <Lock className="w-4 h-4 text-amber-300" />
          )}
          <span>
            {canUseDisguise
              ? 'Trocar ícone do app'
              : disguise.isCamouflaged
                ? 'Voltar ao ícone normal'
                : 'Ver opções (Exclusivo VIP 100 / Pago)'}
          </span>
        </button>
      </div>

      <AppDisguiseModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isInstalled={isInstalled}
        onTriggerNativeInstall={install}
        mode="settings"
        canUseDisguise={canUseDisguise}
        onDisguiseChanged={(opt) => {
          setDisguise(opt);
          setSavedNotice(
            opt.isCamouflaged
              ? `Ícone alterado para "${opt.name}"! As notificações agora são discretas ("Você tem uma novidade").`
              : 'Ícone voltou ao normal (Trisal Brasil)! O coração em chamas está ativo.'
          );
          window.setTimeout(() => setSavedNotice(null), 8000);
        }}
      />
    </>
  );
};
