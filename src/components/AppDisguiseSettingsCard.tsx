import React, { useEffect, useState } from 'react';
import { Shield, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  DISGUISE_EVENT_NAME,
  getStoredDisguise,
  AppDisguiseOption,
} from '../lib/appDisguise';
import { AppDisguiseModal } from './AppDisguiseModal';

export const AppDisguiseSettingsCard: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [disguise, setDisguise] = useState<AppDisguiseOption>(() => getStoredDisguise());
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const sync = () => setDisguise(getStoredDisguise());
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
          <span
            className={`text-[11px] font-semibold shrink-0 ${
              disguise.isCamouflaged ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            {disguise.isCamouflaged ? 'Camuflado' : 'Normal'}
          </span>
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
              {disguise.isCamouflaged
                ? 'Notificações mostram apenas "Você tem uma novidade".'
                : 'Toque abaixo para escolher Calculadora, Notas, Clima, Treino ou Compras.'}
            </p>
          </div>
        </div>

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Aviso honesto: para mudar o <strong className="text-zinc-200">nome ou o ícone</strong> que
          já está na tela inicial do celular, é preciso desinstalar o atalho antigo e instalar o
          novo. Seu login e suas conversas não se perdem.
        </p>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#FF453A]" />
          <span>Trocar ícone do app</span>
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
      />
    </>
  );
};
