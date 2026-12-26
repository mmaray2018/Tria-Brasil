import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Download,
  Image as ImageIcon,
  Lock,
  Settings,
  Share,
  Shield,
  Smartphone,
  X,
} from 'lucide-react';
import {
  APP_DISGUISES,
  AppDisguiseId,
  DISGUISE_COPY_SUBTITLE,
  getDisguiseOption,
  getStoredDisguiseId,
  isOnDisguiseEntry,
  navigateToDisguisePage,
  saveDisguiseId,
} from '../lib/appDisguise';

interface AppDisguiseModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
  mode?: 'install' | 'settings';
  initialSelectedId?: AppDisguiseId;
  canUseDisguise?: boolean;
}

export const AppDisguiseModal: React.FC<AppDisguiseModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isIOS,
  isInstalled,
  onTriggerNativeInstall,
  mode = 'install',
  initialSelectedId,
  canUseDisguise = false,
}) => {
  const [selectedId, setSelectedId] = useState<AppDisguiseId>(() =>
    initialSelectedId ?? getStoredDisguiseId()
  );
  const [showInstructions, setShowInstructions] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const raw = initialSelectedId ?? getStoredDisguiseId();
    const opt = getDisguiseOption(raw);
    setSelectedId(opt.isCamouflaged && !canUseDisguise ? 'default' : raw);
    setShowInstructions(false);
    setFeedback(null);
    setBusy(false);
  }, [isOpen, initialSelectedId, canUseDisguise]);

  if (!isOpen) return null;

  const selected = getDisguiseOption(selectedId);
  const onTargetEntry = isOnDisguiseEntry(selected.id);
  const canInstallNow = onTargetEntry && isInstallable;

  const handleSelect = (id: AppDisguiseId) => {
    const opt = getDisguiseOption(id);
    if (opt.isCamouflaged && !canUseDisguise) {
      setFeedback(
        'O ícone camuflado é exclusivo do Fundador, dos Primeiros 100 VIP Fundadores e (quando os planos abrirem) dos assinantes pagos.'
      );
      return;
    }
    setSelectedId(id);
    setFeedback(null);
    setShowInstructions(false);
  };

  const handlePrimaryAction = async () => {
    setFeedback(null);

    if (selected.isCamouflaged && !canUseDisguise) {
      setSelectedId('default');
      setFeedback(
        'Recurso exclusivo do Fundador, dos Primeiros 100 VIP Fundadores e de planos pagos futuros.'
      );
      return;
    }

    // Save immediately so title, favicon, and discreet notifications match
    saveDisguiseId(selected.id);

    // If the user is choosing a different disguise page than the current HTML entry,
    // navigate to /d/<id>.html?instalar=1 so the browser reads the native HTML manifest,
    // apple-touch-icon, title, and neutral theme-color directly with zero flash.
    if (!onTargetEntry && (!isInstalled || mode === 'install')) {
      navigateToDisguisePage(selected.id, true);
      return;
    }

    if (mode === 'settings' && isInstalled) {
      setFeedback(
        selected.isCamouflaged
          ? `Disfarce "${selected.name}" salvo! As notificações já usam "Você tem uma novidade". Para mudar o ícone/nome na tela inicial, desinstale o atalho antigo e instale o novo.`
          : 'Ícone normal salvo! Para mudar o ícone/nome na tela inicial, desinstale o atalho antigo e instale novamente.'
      );
      return;
    }

    if (canInstallNow) {
      setBusy(true);
      try {
        const accepted = await onTriggerNativeInstall();
        if (accepted) {
          onClose();
        } else {
          setShowInstructions(true);
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    setShowInstructions(true);
  };

  const handleSaveOnlyInSettings = () => {
    saveDisguiseId(selected.id);
    setFeedback(
      selected.isCamouflaged
        ? `Preferência "${selected.name}" salva neste aparelho! As notificações já vão aparecer apenas como "Você tem uma novidade". Para trocar o ícone na tela inicial, desinstale o atalho antigo e instale o novo.`
        : 'Preferência normal (Trisal Brasil) salva. Para voltar o ícone na tela inicial, desinstale o atalho antigo e instale novamente.'
    );
  };

  const handleReinstallWithDisguise = () => {
    navigateToDisguisePage(selected.id, true);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disguise-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[94vh] flex flex-col bg-[#0D0A0C] border border-[#FF453A]/20 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-white/[0.08] bg-gradient-to-r from-[#1A0D10] via-[#120D10] to-[#0D0A0C]">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FF453A]/15 border border-[#FF453A]/30 flex items-center justify-center shrink-0 mt-0.5">
              <Shield className="w-4 h-4 text-[#FF453A]" />
            </div>
            <div className="min-w-0">
              <h2
                id="disguise-modal-title"
                className="font-display text-base sm:text-lg font-bold text-white leading-tight"
              >
                Ícone camuflado (Privacidade)
              </h2>
              <p className="text-xs text-zinc-300 leading-relaxed mt-1">
                {DISGUISE_COPY_SUBTITLE}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar escolha de ícone"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Phone Home Screen Preview */}
          <div className="rounded-2xl bg-[#121014] border border-white/[0.08] p-3.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-3 px-1">
              <span className="font-medium text-zinc-300">Prévia na tela do celular</span>
              <span className="inline-flex items-center gap-1 text-zinc-400">
                <Smartphone className="w-3 h-3" />
                {selected.isCamouflaged ? 'Modo camuflado' : 'Modo normal'}
              </span>
            </div>

            <div className="mx-auto max-w-[290px] rounded-[24px] border border-white/10 bg-gradient-to-b from-[#171820] to-[#0B0C10] px-4 pt-3 pb-4 shadow-inner">
              {/* Mock Status Bar */}
              <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono-num mb-3 px-1">
                <span>09:41</span>
                <span className="w-12 h-1.5 rounded-full bg-white/10" aria-hidden="true" />
                <span>100%</span>
              </div>

              {/* 4 Icons Row */}
              <div className="grid grid-cols-4 gap-2.5 text-center">
                <div className="flex flex-col items-center gap-1.5 opacity-60">
                  <div className="w-12 h-12 rounded-2xl bg-[#1F2430] border border-white/10 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-zinc-300" />
                  </div>
                  <span className="text-[10px] text-zinc-400 truncate w-full">Relógio</span>
                </div>

                {/* Highlighted Disguise Slot */}
                <div className="flex flex-col items-center gap-1.5">
                  <div className="relative w-12 h-12 rounded-2xl ring-2 ring-[#FF453A] ring-offset-2 ring-offset-[#12131A] overflow-hidden shadow-lg">
                    <img
                      src={selected.icon192}
                      alt={selected.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-white truncate w-full">
                    {selected.shortName}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1.5 opacity-60">
                  <div className="w-12 h-12 rounded-2xl bg-[#1F2430] border border-white/10 flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 text-zinc-300" />
                  </div>
                  <span className="text-[10px] text-zinc-400 truncate w-full">Fotos</span>
                </div>

                <div className="flex flex-col items-center gap-1.5 opacity-60">
                  <div className="w-12 h-12 rounded-2xl bg-[#1F2430] border border-white/10 flex items-center justify-center">
                    <Settings className="w-5 h-5 text-zinc-300" />
                  </div>
                  <span className="text-[10px] text-zinc-400 truncate w-full">Ajustes</span>
                </div>
              </div>
            </div>

            {selected.isCamouflaged && (
              <p className="text-[11px] text-zinc-400 text-center mt-2.5 leading-snug">
                Notificações discretas:{' '}
                <strong className="text-zinc-200">&ldquo;Você tem uma novidade&rdquo;</strong>{' '}
                (sem nome, sem foto).
              </p>
            )}
          </div>

          {/* 6 Options Grid */}
          <div
            className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            role="radiogroup"
            aria-label="Escolha o ícone do aplicativo"
          >
            {APP_DISGUISES.map((item) => {
              const active = item.id === selected.id;
              const locked = item.isCamouflaged && !canUseDisguise;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelect(item.id)}
                  className={`relative min-h-[68px] p-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                    locked
                      ? 'bg-[#111015] border-amber-400/20 text-zinc-400 opacity-80 hover:border-amber-400/45'
                      : active
                        ? 'bg-[#1D1014] border-[#FF453A] text-white'
                        : 'bg-[#141318] border-white/[0.08] text-zinc-300 hover:border-white/25 hover:bg-[#191820]'
                  }`}
                >
                  <img
                    src={item.icon192}
                    alt=""
                    className={`w-11 h-11 rounded-xl shrink-0 bg-[#090A0D] ${locked ? 'grayscale opacity-70' : ''}`}
                    loading="eager"
                  />
                  <div className="min-w-0 flex-1 pr-3">
                    <p className="text-xs font-bold leading-tight truncate text-white">
                      {item.name}
                    </p>
                    <p
                      className={`text-[10px] mt-0.5 truncate inline-flex items-center gap-1 ${
                        locked ? 'text-amber-300 font-semibold' : 'text-zinc-400'
                      }`}
                    >
                      {locked ? (
                        <>
                          <Crown className="w-2.5 h-2.5" />
                          <span>VIP 100 / Pago</span>
                        </>
                      ) : item.isCamouflaged ? (
                        'Camuflado'
                      ) : (
                        'Normal'
                      )}
                    </p>
                  </div>
                  {locked ? (
                    <span
                      className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center absolute top-2 right-2"
                      aria-hidden="true"
                    >
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  ) : active ? (
                    <span
                      className="w-5 h-5 rounded-full bg-[#FF453A] text-white flex items-center justify-center absolute top-2 right-2"
                      aria-hidden="true"
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {!canUseDisguise && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100 leading-snug flex items-start gap-2">
              <Crown className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                Os ícones camuflados (Calculadora, Notas, Clima, Treino e Compras) são exclusivos do{' '}
                <strong className="text-white">Fundador</strong>, dos{' '}
                <strong className="text-amber-200">Primeiros 100 VIP Fundadores</strong> e, após o
                Beta gratuito, dos planos pagos.
              </span>
            </div>
          )}

          {/* Step-by-step instructions when native prompt is unavailable or on iOS */}
          {(showInstructions || (isIOS && onTargetEntry)) && (
            <div className="p-4 rounded-2xl bg-[#161318] border border-white/10 space-y-2.5 text-xs text-zinc-200 leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-bold text-white flex items-center gap-2">
                    <Share className="w-4 h-4 text-[#FF453A] shrink-0" />
                    <span>Como adicionar no iPhone (Safari)</span>
                  </p>
                  <ol className="space-y-1.5 list-decimal list-inside text-zinc-300">
                    <li>
                      Abra esta página no <strong className="text-white">Safari</strong> (não pelo
                      navegador do Instagram/WhatsApp).
                    </li>
                    <li>
                      Toque em <strong className="text-white">Compartilhar</strong> e depois em{' '}
                      <strong className="text-white">Adicionar à Tela de Início</strong>.
                    </li>
                    <li>
                      <strong className="text-white">Apague o nome sugerido</strong> e escreva{' '}
                      <strong className="text-amber-300">{selected.shortName}</strong>.
                    </li>
                  </ol>
                  <p className="text-[11px] text-zinc-400 pt-1 border-t border-white/[0.08]">
                    Transparência: o iPhone não deixa sites mudarem o nome automaticamente. Em
                    algumas versões do iOS, o Safari também pode manter o ícone padrão mesmo com a
                    página dedicada.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-bold text-white flex items-center gap-2">
                    <Download className="w-4 h-4 text-[#FF453A] shrink-0" />
                    <span>Como instalar como &ldquo;{selected.shortName}&rdquo;</span>
                  </p>
                  <ul className="space-y-1.5 text-zinc-300">
                    <li>
                      <strong className="text-white">Android (Chrome):</strong> toque no menu{' '}
                      <span className="font-mono-num">⋮</span> →{' '}
                      <strong className="text-white">Instalar aplicativo</strong> (ou{' '}
                      <strong className="text-white">Adicionar à tela inicial</strong>).
                    </li>
                    <li>
                      <strong className="text-white">Já tinha instalado antes?</strong> Desinstale o
                      atalho antigo da tela inicial primeiro para evitar dois ícones.
                    </li>
                  </ul>
                </>
              )}
            </div>
          )}

          {/* Honest Reinstall Warning */}
          <p className="text-[11px] text-zinc-400 leading-relaxed px-1">
            Aviso honesto: se você já tem o app instalado na tela inicial, para o{' '}
            <strong className="text-zinc-200">nome e o ícone mudarem</strong> lá fora é preciso
            desinstalar o atalho antigo e instalar o novo. Seu login e suas conversas continuam
            iguais.
          </p>

          {feedback && (
            <p
              role="status"
              className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 leading-relaxed"
            >
              {feedback}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/[0.08] bg-[#0B090B] space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePrimaryAction()}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {busy
                ? 'Abrindo instalação...'
                : !onTargetEntry && (!isInstalled || mode === 'install')
                  ? `Continuar com ícone ${selected.shortName}`
                  : canInstallNow
                    ? `Instalar como ${selected.shortName}`
                    : isIOS
                      ? `Ver passo a passo (${selected.shortName})`
                      : mode === 'settings' && isInstalled
                        ? 'Salvar preferência'
                        : `Instalar como ${selected.shortName}`}
            </span>
          </button>

          {mode === 'settings' && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSaveOnlyInSettings}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#18161D] hover:bg-[#221F28] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Só salvar aqui
              </button>
              <button
                type="button"
                onClick={handleReinstallWithDisguise}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#18161D] hover:bg-[#221F28] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Reinstalar com {selected.shortName}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
