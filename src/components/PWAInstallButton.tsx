import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  AppDisguiseId,
  clearDisguiseInstallQuery,
  hasPendingDisguiseInstallQuery,
} from '../lib/appDisguise';
import { AppDisguiseModal } from './AppDisguiseModal';

// Prevents multiple mounted PWAInstallButton instances (Header, AuthEntry, MyProfile)
// from opening duplicate modals when returning from /d/<disguise>.html?instalar=1.
let autoPromptConsumedForPage = false;

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle' | 'full' | 'header';
  label?: string;
  className?: string;
  canUseDisguise?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'subtle',
  label = 'Baixar app',
  className = '',
  canUseDisguise = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showDisguisePicker, setShowDisguisePicker] = useState(false);
  const [autoSelectedId, setAutoSelectedId] = useState<AppDisguiseId | undefined>(undefined);

  useEffect(() => {
    if (isInstalled || autoPromptConsumedForPage) return;
    const pendingId = hasPendingDisguiseInstallQuery();
    if (pendingId) {
      autoPromptConsumedForPage = true;
      setAutoSelectedId(pendingId);
      setShowDisguisePicker(true);
      clearDisguiseInstallQuery();
    }
  }, [isInstalled]);

  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    setAutoSelectedId(undefined);
    setShowDisguisePicker(true);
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

      <AppDisguiseModal
        isOpen={showDisguisePicker}
        onClose={() => setShowDisguisePicker(false)}
        isInstallable={isInstallable}
        isIOS={isIOS}
        isInstalled={isInstalled}
        onTriggerNativeInstall={install}
        mode="install"
        initialSelectedId={autoSelectedId}
        canUseDisguise={canUseDisguise}
      />
    </>
  );
};
