import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle' | 'full' | 'header';
  label?: string;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'subtle',
  label = 'Baixar app',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? 'min-h-[44px] px-4 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'full'
        ? 'w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#212531] border border-white/10 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer'
        : variant === 'header'
          ? 'min-h-[40px] px-3 sm:px-3.5 py-2 rounded-lg bg-[#161920] hover:bg-[#1E222B] border border-white/10 text-zinc-100 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          : 'min-h-[40px] px-3.5 py-2 rounded-lg bg-[#161920] hover:bg-[#1F232E] border border-white/10 text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        title={label}
        className={`${buttonClasses} ${className}`}
      >
        <Download className="w-4 h-4 text-[#FF453A] shrink-0" />
        <span className={variant === 'header' ? 'hidden sm:inline' : ''}>{label}</span>
        {variant === 'header' && <span className="sm:hidden">App</span>}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full sm:max-w-md bg-[#12141A] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#FF453A]" />
                <h3 id="pwa-guide-title" className="font-display text-base font-bold text-white">
                  Instalar Trisal Brasil no seu dispositivo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções de instalação"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-zinc-300 leading-relaxed">
              {isIOS ? (
                <ol className="space-y-3 list-decimal list-inside">
                  <li>
                    Abra este site no <strong className="text-white">Safari</strong>.
                  </li>
                  <li>
                    Toque no botão{' '}
                    <span className="inline-flex items-center gap-1 text-white font-semibold">
                      <Share className="w-3.5 h-3.5 text-[#FF453A]" />
                      Compartilhar
                    </span>{' '}
                    na barra inferior.
                  </li>
                  <li>
                    Role para baixo e toque em{' '}
                    <strong className="text-white">Adicionar à Tela de Início</strong>.
                  </li>
                </ol>
              ) : (
                <div className="space-y-3">
                  <p>
                    Use o Trisal Brasil em tela cheia, sem barra do navegador e com acesso rápido direto
                    da tela inicial:
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm text-zinc-300">
                    <li>
                      <strong className="text-white">Android (Chrome):</strong> toque no menu{' '}
                      <span className="font-mono-num">⋮</span> e selecione{' '}
                      <strong className="text-white">Instalar aplicativo</strong> ou{' '}
                      <strong className="text-white">Adicionar à tela inicial</strong>.
                    </li>
                    <li>
                      <strong className="text-white">iPhone / iPad (Safari):</strong> toque em{' '}
                      <strong className="text-white">Compartilhar</strong> e depois em{' '}
                      <strong className="text-white">Adicionar à Tela de Início</strong>.
                    </li>
                    <li>
                      <strong className="text-white">Computador (Chrome / Edge):</strong> clique no
                      ícone de instalação na barra de endereços.
                    </li>
                  </ul>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] mt-2 px-4 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
