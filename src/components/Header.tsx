import React, { useEffect, useState } from 'react';
import {
  Compass,
  Flame,
  LayoutDashboard,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  User,
} from 'lucide-react';
import { BETA_FREE_MODE } from '../config';
import { canUseAppDisguise, DISGUISE_EVENT_NAME, isDisguiseActive } from '../lib/appDisguise';
import { AppTab, UserSession } from '../types';
import { FlamingHeartLogo } from './FlamingHeartLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  session: UserSession | null;
  activeTab: AppTab;
  isFounder?: boolean;
  onSelectTab: (tab: AppTab) => void;
  onOpenFilters: () => void;
  onScrollToEntry: () => void;
  unreadMatchesCount: number;
  incomingLikesCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  activeTab,
  isFounder = false,
  onSelectTab,
  onOpenFilters,
  onScrollToEntry,
  unreadMatchesCount,
  incomingLikesCount = 0,
}) => {
  const [isDisguised, setIsDisguised] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isDisguiseActive();
  });

  useEffect(() => {
    const sync = () => setIsDisguised(isDisguiseActive());
    sync();
    window.addEventListener(DISGUISE_EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISGUISE_EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!session) {
    return (
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-[#090A0D]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#top"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
          >
            {!isDisguised && <FlamingHeartLogo size="sm" />}
            <span>Trisal Brasil</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#como-funciona"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Como funciona
            </a>
            <a
              href="#seguranca"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Segurança
            </a>
            <a
              href="#brasil"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Brasil 18+
            </a>
            <a
              href="#entrar"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Entrar
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={onScrollToEntry}
              className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg tria-gradient text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Começar agora
            </button>
          </div>
        </div>
      </header>
    );
  }

  // On desktop (lg+), the Tinder-style full-screen sidebar owns navigation for core tabs
  const isFullscreenTinderTab =
    activeTab === 'discover' ||
    activeTab === 'explore' ||
    activeTab === 'likes' ||
    activeTab === 'matches';

  const desktopNavItems: {
    id: AppTab;
    label: string;
    count?: number;
  }[] = [
    { id: 'discover', label: 'Descobrir' },
    { id: 'explore', label: 'Explorar' },
    { id: 'likes', label: 'Curtidas', count: incomingLikesCount },
    { id: 'matches', label: 'Matches', count: unreadMatchesCount },
    { id: 'reviews', label: 'Avaliações' },
    { id: 'plans', label: BETA_FREE_MODE ? 'Beta' : 'Planos' },
    { id: 'profile', label: 'Perfil' },
  ];

  // Authentic Tinder-style 5-icon Mobile Bottom Bar
  const mobileNavItems: {
    id: AppTab;
    label: string;
    icon: (active: boolean) => React.ReactNode;
    count?: number;
  }[] = [
    {
      id: 'discover',
      label: 'Descobrir',
      icon: (active) => <Flame className={`w-6 h-6 ${active ? 'fill-current' : ''}`} />,
    },
    {
      id: 'explore',
      label: 'Explorar',
      icon: () => <Compass className="w-6 h-6" />,
    },
    {
      id: 'likes',
      label: 'Curtidas',
      icon: (active) => <Sparkles className={`w-6 h-6 ${active ? 'fill-current' : ''}`} />,
      count: incomingLikesCount,
    },
    {
      id: 'matches',
      label: 'Chat',
      icon: (active) => <MessageCircle className={`w-6 h-6 ${active ? 'fill-current' : ''}`} />,
      count: unreadMatchesCount,
    },
    {
      id: 'profile',
      label: 'Perfil',
      icon: (active) => <User className={`w-6 h-6 ${active ? 'fill-current' : ''}`} />,
    },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-[52px] md:h-16 bg-[#090A0D]/92 backdrop-blur-md border-b border-white/[0.08] ${
          isFullscreenTinderTab ? 'lg:hidden' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-6">
          <button
            type="button"
            onClick={() => onSelectTab('discover')}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 sm:gap-1.5 min-w-0"
          >
            {!isDisguised ? (
              <FlamingHeartLogo size="sm" />
            ) : (
              <Flame className="w-5 h-5 text-[#FD297B] fill-[#FD297B] shrink-0" />
            )}
            <span className="tria-gradient-text">Trisal Brasil</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {desktopNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono-num text-xs font-semibold text-[#FF5864]">
                      {item.count}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] tria-gradient" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton
              variant="header"
              canUseDisguise={canUseAppDisguise({
                isFounder,
                isFounderVip: session.isFounderVip,
                founderVipExpiresAt: session.founderVipExpiresAt,
                planTier: session.planTier,
              })}
            />
            {isFounder && (
              <button
                type="button"
                onClick={() => onSelectTab('admin')}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'admin'
                    ? 'tria-gradient border-transparent text-white'
                    : 'bg-[#FF453A]/15 hover:bg-[#FF453A]/25 border-[#FF453A]/50 text-white'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="hidden sm:inline">Painel</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenFilters}
              aria-label="Abrir filtros"
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#161920] hover:bg-[#1E222B] border border-white/10 text-zinc-100 text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#FF5864]" />
              <span className="hidden sm:inline">Filtros</span>
            </button>
          </div>
        </div>
      </header>

      {/* Secondary quick links only when on profile tab? No, Reviews/Plans are already accessible inside MyProfile & desktop bar! */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0B0C10]/95 backdrop-blur-md border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-5 h-full">
          {mobileNavItems.map((item) => {
            const isActive = activeTab === item.id;
            const activeColor =
              item.id === 'likes' && isActive ? 'text-amber-400' : isActive ? 'text-[#FF5864]' : 'text-zinc-500 hover:text-zinc-300';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${activeColor}`}
              >
                <div className="relative">
                  {item.icon(isActive)}
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`absolute -top-1 -right-2 font-mono-num text-[10px] font-extrabold px-1 rounded-full leading-tight ${
                        item.id === 'likes'
                          ? 'bg-amber-400 text-[#090A0D]'
                          : 'tria-gradient text-white'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Ensure ShieldCheck & Crown stay available if needed? Wait — remove unused imports! */}
    </>
  );
};
