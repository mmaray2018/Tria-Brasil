import React from 'react';
import { Crown, Flame, LayoutDashboard, MessageCircle, ShieldCheck, SlidersHorizontal, User } from 'lucide-react';
import { BETA_FREE_MODE } from '../config';
import { AppTab, UserSession } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  session: UserSession | null;
  activeTab: AppTab;
  isFounder?: boolean;
  onSelectTab: (tab: AppTab) => void;
  onOpenFilters: () => void;
  onScrollToEntry: () => void;
  unreadMatchesCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  activeTab,
  isFounder = false,
  onSelectTab,
  onOpenFilters,
  onScrollToEntry,
  unreadMatchesCount,
}) => {
  if (!session) {
    return (
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-[#090A0D]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            TRÍA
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
              className="min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Começar agora
            </button>
          </div>
        </div>
      </header>
    );
  }

  const navItems: {
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    {
      id: 'discover',
      label: 'Descobrir',
      mobileLabel: 'Descobrir',
      icon: <Flame className="w-5 h-5" />,
    },
    {
      id: 'matches',
      label: 'Matches',
      mobileLabel: 'Matches',
      icon: <MessageCircle className="w-5 h-5" />,
      count: unreadMatchesCount,
    },
    {
      id: 'reviews',
      label: 'Avaliações',
      mobileLabel: 'Aval.',
      icon: <ShieldCheck className="w-5 h-5" />,
    },
    {
      id: 'plans',
      label: BETA_FREE_MODE ? 'Beta' : 'Planos',
      mobileLabel: BETA_FREE_MODE ? 'Beta' : 'Planos',
      icon: <Crown className="w-5 h-5" />,
    },
    {
      id: 'profile',
      label: 'Meu Perfil',
      mobileLabel: 'Perfil',
      icon: <User className="w-5 h-5" />,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 h-[52px] md:h-16 bg-[#090A0D]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('discover')}
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            TRÍA
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono-num text-xs font-semibold text-[#FF453A]">
                      {item.count}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF453A]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            {isFounder && (
              <button
                type="button"
                onClick={() => onSelectTab('admin')}
                className={`min-h-[40px] px-3 sm:px-4 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-[#FF453A] border-[#FF453A] text-white'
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
              className="min-h-[40px] px-3 sm:px-4 py-2 rounded-lg bg-[#161920] hover:bg-[#1E222B] border border-white/10 text-zinc-100 text-xs sm:text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#FF453A]" />
              <span className="hidden sm:inline">Filtros</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0B0C10]/95 backdrop-blur-md border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-5 h-full">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive ? 'text-[#FF453A]' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="absolute -top-1 -right-2 font-mono-num text-[10px] font-bold text-white bg-[#FF453A] px-1 rounded">
                      {item.count}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
