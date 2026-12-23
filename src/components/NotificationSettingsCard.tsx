import React, { useEffect, useState } from 'react';
import { Bell, BellOff, EyeOff, Send } from 'lucide-react';
import {
  getNotificationPermission,
  getNotificationPrefs,
  isNotificationSupported,
  requestNotificationPermission,
  saveNotificationPrefs,
  showSystemNotification,
} from '../lib/notifications';
import {
  DISGUISE_EVENT_NAME,
  DISGUISED_NOTIFICATION_TEXT,
  getStoredDisguise,
} from '../lib/appDisguise';

interface NotificationSettingsCardProps {
  isFounder?: boolean;
}

export const NotificationSettingsCard: React.FC<NotificationSettingsCardProps> = ({
  isFounder = false,
}) => {
  const supported = isNotificationSupported();
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission()
  );
  const [enabled, setEnabled] = useState<boolean>(() => getNotificationPrefs().enabled);
  const [discreetCopy, setDiscreetCopy] = useState<boolean>(
    () => getNotificationPrefs().discreetCopy
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [camouflagedName, setCamouflagedName] = useState<string | null>(() => {
    const d = getStoredDisguise();
    return d.isCamouflaged ? d.shortName : null;
  });

  useEffect(() => {
    setPermission(getNotificationPermission());
    const syncDisguise = () => {
      const d = getStoredDisguise();
      setCamouflagedName(d.isCamouflaged ? d.shortName : null);
    };
    window.addEventListener(DISGUISE_EVENT_NAME, syncDisguise);
    return () => window.removeEventListener(DISGUISE_EVENT_NAME, syncDisguise);
  }, []);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 3200);
  };

  const handleToggleEnabled = async () => {
    if (!supported) {
      flash('Este navegador não suporta notificações. No iPhone, instale o app pela opção Compartilhar → Adicionar à Tela de Início.');
      return;
    }

    if (enabled && permission === 'granted') {
      const next = { enabled: false, discreetCopy };
      saveNotificationPrefs(next);
      setEnabled(false);
      flash('Notificações pausadas neste aparelho.');
      return;
    }

    if (permission === 'granted') {
      const next = { enabled: true, discreetCopy };
      saveNotificationPrefs(next);
      setEnabled(true);
      flash('Notificações ativadas.');
      return;
    }

    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      setEnabled(true);
      saveNotificationPrefs({ enabled: true, discreetCopy });
      flash('Notificações ativadas! Toque em "Testar barra" para ver como fica.');
    } else if (result === 'denied') {
      setEnabled(false);
      flash('O navegador bloqueou o alerta. Libere em Configurações do site → Notificações.');
    }
  };

  const handleToggleDiscreet = () => {
    const nextVal = !discreetCopy;
    setDiscreetCopy(nextVal);
    saveNotificationPrefs({ enabled, discreetCopy: nextVal });
  };

  const handleTestNotification = async () => {
    const sent = await showSystemNotification({
      title: isFounder ? 'Trisal Painel · Teste ativo' : 'Trisal · Novo Match!',
      body: isFounder
        ? 'Alertas de novas selfies e segurança estão funcionando neste aparelho.'
        : 'Você recebeu uma nova conexão. Toque para abrir.',
      discreetTitle: 'Trisal',
      discreetBody: 'Você tem uma nova atualização no app.',
      tag: 'tria-test',
      force: true,
    });
    if (sent) {
      flash('Alerta enviado! Confira a barra do seu celular ou PC.');
    } else {
      flash('Ative as notificações primeiro para testar.');
    }
  };

  const isActive = supported && permission === 'granted' && enabled;

  return (
    <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
            {isActive ? (
              <Bell className="w-4 h-4 text-[#38BDF8]" />
            ) : (
              <BellOff className="w-4 h-4 text-zinc-500" />
            )}
            <span>Notificações na barra do aparelho</span>
          </h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {isFounder
              ? 'Receba avisos de Match, mensagens, aprovação de selo, novas selfies e alertas de segurança enquanto o app estiver aberto ou minimizado.'
              : 'Receba avisos de Match, mensagens e aprovação do selo azul enquanto o app estiver aberto ou minimizado.'}
          </p>
        </div>
        <span
          className={`text-[11px] font-semibold shrink-0 ${
            isActive
              ? 'text-emerald-400'
              : permission === 'denied'
                ? 'text-[#FF8A84]'
                : 'text-zinc-500'
          }`}
        >
          {isActive ? 'Ativas' : permission === 'denied' ? 'Bloqueadas' : 'Desativadas'}
        </span>
      </div>

      <label className="flex items-start gap-3 p-3 rounded-xl bg-[#090A0D] border border-white/[0.07] cursor-pointer">
        <input
          type="checkbox"
          checked={discreetCopy}
          onChange={handleToggleDiscreet}
          className="mt-0.5 accent-[#38BDF8] cursor-pointer"
        />
        <span className="text-xs text-zinc-300 leading-relaxed">
          <strong className="text-white inline-flex items-center gap-1">
            <EyeOff className="w-3.5 h-3.5 text-[#38BDF8]" />
            Texto discreto na tela bloqueada
          </strong>
          <br />
          {camouflagedName ? (
            <>
              Modo camuflado ativo ({camouflagedName}): mostra apenas{' '}
              <span className="text-zinc-200">&ldquo;{DISGUISED_NOTIFICATION_TEXT}&rdquo;</span>{' '}
              com o ícone do disfarce, sem nome e sem foto.
            </>
          ) : (
            <>
              Mostra apenas{' '}
              <span className="text-zinc-200">&ldquo;Trisal · Você tem uma nova atualização&rdquo;</span>{' '}
              para proteger sua privacidade.
            </>
          )}
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleToggleEnabled()}
          className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            isActive
              ? 'bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-200'
              : 'bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D]'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>{isActive ? 'Pausar alertas' : 'Ativar notificações'}</span>
        </button>

        {permission === 'granted' && (
          <button
            type="button"
            onClick={() => void handleTestNotification()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-100 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#FF453A]" />
            <span>Testar barra</span>
          </button>
        )}
      </div>

      {!supported && (
        <p className="text-[11px] text-amber-300 leading-relaxed">
          No iPhone, toque em <strong>Compartilhar → Adicionar à Tela de Início</strong> para
          liberar alertas no aparelho.
        </p>
      )}

      {statusMsg && (
        <p role="status" className="text-[11px] text-[#38BDF8] leading-relaxed">
          {statusMsg}
        </p>
      )}
    </div>
  );
};
