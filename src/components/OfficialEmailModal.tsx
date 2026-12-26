import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  checkOfficialEmailStatus,
  OFFICIAL_SENDER_DISPLAY,
  OfficialEmailStatus,
  sendOfficialCustomEmail,
  sendOfficialVipEmail,
} from '../lib/emailClient';
import {
  buildFounderVipShareMessage,
  formatFounderVipExpiry,
  getFounderVipPhrase,
  isFounderVipActive,
} from '../lib/founderVip';
import type { AdminProfileRow } from '../types';

export interface OfficialEmailModalProps {
  profile: AdminProfileRow | null;
  initialMode?: 'vip_coronation' | 'custom';
  onClose: () => void;
  onSent?: (message: string) => void;
}

export const OfficialEmailModal: React.FC<OfficialEmailModalProps> = ({
  profile,
  initialMode = 'custom',
  onClose,
  onSent,
}) => {
  const isVip = profile ? isFounderVipActive(profile) : false;
  const [mode, setMode] = useState<'vip_coronation' | 'custom'>(
    initialMode === 'vip_coronation' && isVip ? 'vip_coronation' : 'custom'
  );
  const [status, setStatus] = useState<OfficialEmailStatus | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const vipActive = isFounderVipActive(profile);
    setMode(initialMode === 'vip_coronation' && vipActive ? 'vip_coronation' : 'custom');
    setSubject(
      vipActive
        ? `Novidade sobre sua conta no Trisal Brasil`
        : `Olá do Trisal Brasil — sua conta`
    );
    setMessage('');
    setSendError(null);
    setSendSuccess(null);
    setCopied(false);

    let active = true;
    setCheckingStatus(true);
    void checkOfficialEmailStatus().then((res) => {
      if (!active) return;
      setStatus(res);
      setCheckingStatus(false);
    });
    return () => {
      active = false;
    };
  }, [profile, initialMode]);

  if (!profile || !profile.email) return null;

  const vipPhrase = profile.founderVipPhrase || getFounderVipPhrase(profile.founderVipNumber);
  const vipExpiry = formatFounderVipExpiry(profile.founderVipExpiresAt);
  const plainVipText = buildFounderVipShareMessage({
    name: profile.name,
    vipNumber: profile.founderVipNumber,
    phrase: vipPhrase,
    expiresAt: profile.founderVipExpiresAt,
  }).replace(/\*/g, '');

  const activeSender = status?.fromAddress || OFFICIAL_SENDER_DISPLAY;

  const handleCopyFallback = async () => {
    const content =
      mode === 'vip_coronation'
        ? plainVipText
        : `Assunto: ${subject.trim() || 'Comunicado Trisal Brasil'}\n\n${message.trim()}`;
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleSend = async () => {
    setSendError(null);
    setSendSuccess(null);

    if (mode === 'custom' && !message.trim()) {
      setSendError('Escreva a mensagem antes de enviar.');
      return;
    }

    setSending(true);
    const res =
      mode === 'vip_coronation'
        ? await sendOfficialVipEmail({
            to: profile.email!,
            recipientName: profile.name,
            vipNumber: profile.founderVipNumber,
            vipPhrase,
            vipExpiresAt: vipExpiry,
          })
        : await sendOfficialCustomEmail({
            to: profile.email!,
            recipientName: profile.name,
            subject: subject.trim() || 'Comunicado oficial do Trisal Brasil',
            message: message.trim(),
          });
    setSending(false);

    if (!res.ok) {
      setSendError(res.error || 'Falha ao enviar o e-mail oficial.');
      return;
    }

    const okMsg = `E-mail oficial enviado de ${res.fromAddress || activeSender} para ${profile.email}!`;
    setSendSuccess(okMsg);
    onSent?.(okMsg);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enviar e-mail oficial do Trisal Brasil"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#12141A] border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#0F1117]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FF5864]/15 border border-[#FF5864]/35 text-[#FF8A94] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-white truncate">
                E-mail Oficial · Trisal Brasil
              </h3>
              <p className="text-[11px] text-zinc-400 truncate">
                Para: <span className="text-zinc-200">{profile.email}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de e-mail oficial"
            className="w-8 h-8 rounded-lg bg-[#181B23] hover:bg-white/10 text-zinc-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Sender status banner */}
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2.5 ${
              checkingStatus
                ? 'bg-[#090A0D] border-white/10 text-zinc-300'
                : status?.configured
                  ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                  : 'bg-amber-500/10 border-amber-400/35 text-amber-100'
            }`}
          >
            {checkingStatus ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5 text-zinc-400" />
            ) : status?.configured ? (
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <Mail className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            )}
            <div className="space-y-1 min-w-0">
              {checkingStatus ? (
                <p>Verificando remetente oficial...</p>
              ) : status?.configured ? (
                <p>
                  Remetente ativo: <strong className="text-white">{status.fromEmail}</strong> — sai
                  direto com o domínio do app, sem expor seu e-mail pessoal.
                </p>
              ) : (
                <>
                  <p className="font-semibold text-amber-200">
                    Falta só ativar a chave de envio do domínio ({OFFICIAL_SENDER_DISPLAY})
                  </p>
                  <p className="text-[11px] text-amber-100/85 leading-snug">
                    1. Crie uma conta grátis em <strong>resend.com</strong> e valide o domínio{' '}
                    <strong>trisalbrasil.com</strong>.
                    <br />
                    2. Gere uma API Key no Resend e adicione{' '}
                    <code className="text-amber-300">RESEND_API_KEY</code> na Vercel (Production).
                    <br />
                    3. Faça Redeploy — o botão abaixo passa a enviar de{' '}
                    <strong>{OFFICIAL_SENDER_DISPLAY}</strong> automaticamente.
                  </p>
                  {status?.error && (
                    <p className="text-[10px] text-amber-200/75">{status.error}</p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Mode toggle */}
          {isVip && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#090A0D] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setMode('vip_coronation');
                  setSendError(null);
                  setSendSuccess(null);
                }}
                className={`min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'vip_coronation'
                    ? 'bg-amber-400 text-[#090A0D]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Coroação VIP #{profile.founderVipNumber ?? ''}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('custom');
                  setSendError(null);
                  setSendSuccess(null);
                }}
                className={`min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  mode === 'custom'
                    ? 'bg-white text-[#090A0D]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Mensagem livre
              </button>
            </div>
          )}

          {/* Content preview or composer */}
          {mode === 'vip_coronation' ? (
            <div className="rounded-xl bg-[#090A0D] border border-amber-400/25 p-4 space-y-2.5 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Prévia do e-mail oficial · De: {activeSender}
              </p>
              <p className="font-bold text-white text-sm">
                Seu Passaporte VIP Fundador #{profile.founderVipNumber ?? ''} no Trisal Brasil
              </p>
              <p className="text-zinc-300 leading-relaxed">
                Olá, <strong className="text-white">{profile.name}</strong>! Você faz parte dos{' '}
                <strong>primeiros 100 membros</strong> e já está com{' '}
                <strong>1 ano grátis</strong> (válido até <strong>{vipExpiry}</strong>).
              </p>
              <blockquote className="rounded-lg bg-amber-500/10 border border-amber-400/25 p-3 text-amber-100 italic leading-snug">
                “{vipPhrase}”
              </blockquote>
              <p className="text-[11px] text-zinc-400">
                Inclui layout escuro oficial do Trisal Brasil e botão direto para{' '}
                <span className="text-zinc-200">www.trisalbrasil.com</span>.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  Assunto
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex.: Confirmação da sua verificação facial"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#090A0D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF5864]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                  Mensagem oficial (vai com cabeçalho e rodapé do Trisal Brasil)
                </label>
                <textarea
                  rows={5}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Escreva sua mensagem para ${profile.name}...`}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF5864] resize-y"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSubject('Sua verificação facial (Selo Azul) no Trisal Brasil');
                    setMessage(
                      `Passamos para avisar que vimos a sua conta e queremos ajudar você a ativar o Selo Azul ao vivo com segurança.\n\nÉ só abrir o app, ir em Meu Perfil → Verificar com Selfie e seguir o movimento na câmera. A selfie não fica salva após a validação!`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#181B23] hover:bg-white/10 border border-white/10 text-[10px] font-medium text-zinc-300 cursor-pointer"
                >
                  Modelo: Verificação facial
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubject('Bem-vindo(a) ao Trisal Brasil!');
                    setMessage(
                      `Que bom ter você com a gente no Trisal Brasil! Nosso espaço é 18+, consensual e focado em respeito e discrição.\n\nSe precisar de qualquer ajuda, basta responder a este e-mail oficial.`
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#181B23] hover:bg-white/10 border border-white/10 text-[10px] font-medium text-zinc-300 cursor-pointer"
                >
                  Modelo: Boas-vindas
                </button>
              </div>
            </div>
          )}

          {sendError && (
            <div className="rounded-xl bg-red-500/15 border border-red-400/35 px-3 py-2.5 text-xs text-red-200">
              {sendError}
            </div>
          )}

          {sendSuccess && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{sendSuccess}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#0F1117] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleCopyFallback()}
            className="min-h-[38px] px-3 rounded-xl bg-[#181B23] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Copiado!' : 'Copiar texto'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#181B23] hover:bg-white/10 text-xs font-semibold text-zinc-300 cursor-pointer"
            >
              Fechar
            </button>
            <button
              type="button"
              disabled={sending || checkingStatus || !status?.configured}
              onClick={() => void handleSend()}
              className="min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-[#FD297B] to-[#FF5864] hover:opacity-95 disabled:opacity-45 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{sending ? 'Enviando...' : 'Enviar e-mail oficial'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
