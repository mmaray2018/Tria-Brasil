import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crown,
  EyeOff,
  LayoutDashboard,
  Loader2,
  LogOut,
  Phone,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { BETA_FREE_MODE } from '../config';
import { BRAZIL_CITIES, DYNAMIC_OPTIONS } from '../data/brazilData';
import { uploadProfilePhoto } from '../lib/storage';
import { ProfileType, UserSession } from '../types';
import { FaceVerificationModal } from './FaceVerificationModal';
import { LegalModal, LegalTab } from './LegalModal';
import { NotificationSettingsCard } from './NotificationSettingsCard';
import { PrivacyTrustSection } from './PrivacyTrustSection';
import { PWAInstallButton } from './PWAInstallButton';
import { VerifiedBadge } from './VerifiedBadge';

interface MyProfileProps {
  session: UserSession;
  isFounder?: boolean;
  authEmail?: string | null;
  onUpdateSession: (next: UserSession) => void;
  onOpenPlans: () => void;
  onOpenAdmin?: () => void;
  onLogout: () => void;
  onResetApp: () => void;
  onDeleteAccount: () => Promise<{ error: string | null }>;
}

const PROFILE_TYPES: ProfileType[] = [
  'Casal H+M',
  'Mulher Single',
  'Homem Single',
  'Casal M+M',
  'Casal H+H',
  'Pessoa Não-Binária',
  'Trisal',
];

export const MyProfile: React.FC<MyProfileProps> = ({
  session,
  isFounder = false,
  authEmail = null,
  onUpdateSession,
  onOpenPlans,
  onOpenAdmin,
  onLogout,
  onResetApp,
  onDeleteAccount,
}) => {
  const [name, setName] = useState(session.name);
  const [ages, setAges] = useState(session.ages);
  const [type, setType] = useState<ProfileType>(session.type);
  const [cityIndex, setCityIndex] = useState(() => {
    const idx = BRAZIL_CITIES.findIndex(
      (c) => c.city === session.city && c.state === session.state
    );
    return idx >= 0 ? idx : 0;
  });
  const [bio, setBio] = useState(session.bio);
  const [boundaries, setBoundaries] = useState(session.boundaries);
  const [hosting, setHosting] = useState(session.hosting);
  const [dynamics, setDynamics] = useState<string[]>(session.dynamics);
  const [discreetMode, setDiscreetMode] = useState(session.discreetMode);
  const [onlySameState, setOnlySameState] = useState(session.onlySameState);
  const [requireVerifiedChat, setRequireVerifiedChat] = useState(
    session.requireVerifiedChat
  );
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadMsg(null);
    setPhotoBusy(true);
    const res = await uploadProfilePhoto(file, session.id);
    setPhotoBusy(false);
    if (res.error || !res.publicUrl) {
      setUploadMsg({ kind: 'err', text: res.error || 'Erro ao enviar foto.' });
      return;
    }
    onUpdateSession({ ...session, imageUrl: res.publicUrl });
    setUploadMsg({ kind: 'ok', text: 'Foto de perfil atualizada com sucesso.' });
  };

  const handleFaceSubmitted = (result: {
    faceMatchScore: number | null;
    faceLivenessOk: boolean;
    submittedAt: string;
    autoApproved: boolean;
  }) => {
    onUpdateSession({
      ...session,
      selfieStatus: result.autoApproved ? 'approved' : 'pending',
      verifiedSelfie: result.autoApproved,
      faceMatchScore: result.faceMatchScore,
      faceLivenessOk: result.faceLivenessOk,
      selfieSubmittedAt: result.submittedAt,
    });
    setUploadMsg({
      kind: 'ok',
      text: result.autoApproved
        ? `Verificação confirmada (${result.faceMatchScore}% de compatibilidade)! Seu selo azul está ativo e sua selfie não ficou salva.`
        : result.faceMatchScore !== null
          ? `Verificação enviada para revisão humana (${result.faceMatchScore}% de compatibilidade).`
          : 'Selfie enviada em área privada para revisão humana.',
    });
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError(null);
    if (deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR') {
      setDeleteError('Digite EXCLUIR em letras maiúsculas para confirmar.');
      return;
    }
    setDeleteBusy(true);
    const res = await onDeleteAccount();
    setDeleteBusy(false);
    if (res.error) {
      setDeleteError(res.error);
    }
  };

  const toggleDynamic = (dyn: string) => {
    setDynamics((prev) =>
      prev.includes(dyn) ? prev.filter((item) => item !== dyn) : [...prev, dyn]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cityObj = BRAZIL_CITIES[cityIndex] || BRAZIL_CITIES[0];
    onUpdateSession({
      ...session,
      name: name.trim() || session.name,
      ages: ages.trim() || session.ages,
      type,
      city: cityObj.city,
      state: cityObj.state,
      ddd: cityObj.ddd,
      bio: bio.trim(),
      boundaries: boundaries.trim(),
      hosting: hosting.trim(),
      dynamics: dynamics.length > 0 ? dynamics : ['Encontros Casuais Diretos'],
      discreetMode,
      onlySameState,
      requireVerifiedChat,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Verification & Privacy Status */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#090A0D] border border-white/10 shrink-0 flex items-center justify-center">
                {session.imageUrl ? (
                  <img
                    src={session.imageUrl}
                    alt={`Foto de ${session.name}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6 text-zinc-600" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs text-zinc-400">
                  {isFounder ? (
                    <span className="font-semibold text-[#FF453A]">
                      Criador e Fundador ·{' '}
                    </span>
                  ) : null}
                  Entrada via {session.authMethod === 'google' ? 'Google' : 'Celular +55'}
                </p>
                <h2 className="font-display text-xl font-bold text-white flex items-center gap-1.5 truncate">
                  <span className="truncate">{session.name}</span>
                  {session.verifiedSelfie && <VerifiedBadge label="" size="md" />}
                </h2>
                <p className="text-xs text-zinc-400 truncate">
                  {session.type} · {session.city}, {session.state} (DDD {session.ddd})
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                {photoBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF453A]" />
                ) : (
                  <Upload className="w-4 h-4 text-[#FF453A]" />
                )}
                <span>{photoBusy ? 'Enviando foto...' : session.imageUrl ? 'Trocar foto de perfil' : 'Enviar foto de perfil'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={photoBusy}
                  onChange={(e) => void handlePhotoFileChange(e)}
                  className="hidden"
                />
              </label>
              {uploadMsg && (
                <p
                  role={uploadMsg.kind === 'err' ? 'alert' : 'status'}
                  className={`text-[11px] leading-relaxed ${
                    uploadMsg.kind === 'err' ? 'text-[#FF6961]' : 'text-emerald-400'
                  }`}
                >
                  {uploadMsg.text}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-white/[0.07]">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-200">
                  <Phone className="w-4 h-4 text-[#FF453A]" />
                  <span>Celular Brasileiro (+55)</span>
                </span>
                {session.verifiedPhone ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verificado
                  </span>
                ) : (
                  <span className="text-zinc-500 font-medium">Pendente</span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs gap-2">
                <span className="inline-flex items-center gap-2 text-zinc-200">
                  <Camera className="w-4 h-4 text-[#38BDF8]" />
                  <span>Verificação facial + selo azul</span>
                </span>
                {session.verifiedSelfie ? (
                  <VerifiedBadge label="Verificado" size="sm" />
                ) : session.selfieStatus === 'pending' ? (
                  <span className="text-amber-300 font-medium text-right">
                    Em análise
                    {typeof session.faceMatchScore === 'number'
                      ? ` (${session.faceMatchScore}%)`
                      : ''}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFaceModalOpen(true)}
                    className="text-[#38BDF8] hover:underline font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {session.selfieStatus === 'rejected'
                      ? 'Refazer verificação'
                      : 'Iniciar verificação'}
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Maioridade Brasil 18+</span>
                </span>
                <span className="text-emerald-400 font-medium">Aceito</span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.07] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs text-zinc-400">
                  <Crown className="w-4 h-4 text-[#FF453A]" />
                  <span>Plano atual</span>
                </span>
                <span className="text-xs font-semibold text-white">
                  {BETA_FREE_MODE
                    ? 'Beta Gratuito'
                    : session.planTier === 'black'
                      ? 'TRÍA Black'
                      : session.planTier === 'plus'
                        ? 'TRÍA Plus'
                        : 'Essencial (Grátis)'}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenPlans}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#FF453A]/15 hover:bg-[#FF453A]/25 border border-[#FF453A]/40 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {BETA_FREE_MODE ? 'Ver acesso Beta' : 'Ver planos e Pix'}
              </button>
              {isFounder && onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Abrir Painel do Fundador</span>
                </button>
              )}
            </div>
          </div>

          <NotificationSettingsCard isFounder={isFounder} />

          <PrivacyTrustSection variant="compact" />

          <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
            <h3 className="font-display text-sm font-bold text-white">Conta e Sessão</h3>
            <p className="text-xs text-zinc-400 break-all">
              {authEmail
                ? `Conectado como ${authEmail}`
                : 'Conecte com Google para sincronizar sua conta.'}
            </p>
            <PWAInstallButton variant="full" />
            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#212531] border border-white/10 text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Trocar de conta / Sair</span>
            </button>
            <button
              type="button"
              onClick={onResetApp}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-transparent hover:bg-white/[0.04] border border-white/[0.08] text-zinc-400 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restaurar filtros e histórico local</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-zinc-400">
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className="hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Privacidade (LGPD)
              </button>
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Termos de Uso
              </button>
            </div>

            <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
              {isFounder ? (
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  A exclusão direta está desabilitada para a conta do Criador e Fundador para
                  evitar perda acidental de acesso ao painel.
                </p>
              ) : !deleteOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteOpen(true);
                    setDeleteError(null);
                    setDeleteConfirmText('');
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-transparent hover:bg-[#FF453A]/10 border border-[#FF453A]/30 text-[#FF8A84] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir minha conta e meus dados (LGPD)</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#090A0D] border border-[#FF453A]/35 space-y-3">
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Esta ação remove permanentemente seu perfil, swipes, matches, mensagens
                    enviadas e histórico local. Para confirmar, digite{' '}
                    <strong className="text-white">EXCLUIR</strong>:
                  </p>
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="EXCLUIR"
                    aria-label="Confirme digitando EXCLUIR"
                    className="w-full px-3 py-2 rounded-lg bg-[#12141A] border border-white/10 focus:border-[#FF453A] text-white text-xs font-mono-num focus:outline-none"
                  />
                  {deleteError && (
                    <p className="text-[11px] text-[#FF6961]" role="alert">
                      {deleteError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={() => void handleConfirmDeleteAccount()}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] disabled:opacity-65 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {deleteBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Confirmar exclusão</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={() => {
                        setDeleteOpen(false);
                        setDeleteError(null);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#181B23] text-zinc-300 text-xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Editable Preferences & Discretion */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5"
        >
          <h3 className="font-display text-lg font-bold text-white">
            Preferências, liberdade e privacidade
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="my-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Nome / Apelido
              </label>
              <input
                id="my-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="my-ages" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Idade(s)
              </label>
              <input
                id="my-ages"
                type="text"
                value={ages}
                onChange={(e) => setAges(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm font-mono-num focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="my-type" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Formato do perfil
              </label>
              <select
                id="my-type"
                value={type}
                onChange={(e) => setType(e.target.value as ProfileType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
              >
                {PROFILE_TYPES.map((t) => (
                  <option key={t} value={t} className="bg-[#12141A]">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="my-city" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Cidade no Brasil
              </label>
              <select
                id="my-city"
                value={cityIndex}
                onChange={(e) => setCityIndex(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
              >
                {BRAZIL_CITIES.map((c, idx) => (
                  <option key={`${c.city}-${c.ddd}`} value={idx} className="bg-[#12141A]">
                    {c.city}, {c.state} ({c.ddd})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">
              Dinâmicas de interesse
            </span>
            <div className="flex flex-wrap gap-2">
              {DYNAMIC_OPTIONS.map((dyn) => {
                const active = dynamics.includes(dyn);
                return (
                  <button
                    key={dyn}
                    type="button"
                    onClick={() => toggleDynamic(dyn)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF453A]/15 border-[#FF453A] text-white'
                        : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {dyn}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="my-bio" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Bio aberta e direta
            </label>
            <textarea
              id="my-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="my-boundaries"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Limites e acordos claros
              </label>
              <input
                id="my-boundaries"
                type="text"
                value={boundaries}
                onChange={(e) => setBoundaries(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="my-hosting"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Local preferido
              </label>
              <input
                id="my-hosting"
                type="text"
                value={hosting}
                onChange={(e) => setHosting(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
              />
            </div>
          </div>

          {/* Discretion Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
            <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
              <div className="flex items-center gap-3">
                <EyeOff className="w-4 h-4 text-[#FF453A] shrink-0" />
                <div>
                  <p className="text-sm font-medium text-white">Modo Discreto</p>
                  <p className="text-xs text-zinc-400">
                    Manter foto protegida até o match ser confirmado
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={discreetMode}
                onChange={(e) => setDiscreetMode(e.target.checked)}
                className="w-5 h-5 accent-[#FF453A]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-white">Visível apenas no meu estado</p>
                <p className="text-xs text-zinc-400">
                  Evita exibição fora de {BRAZIL_CITIES[cityIndex]?.state}
                </p>
              </div>
              <input
                type="checkbox"
                checked={onlySameState}
                onChange={(e) => setOnlySameState(e.target.checked)}
                className="w-5 h-5 accent-[#FF453A]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-white">
                  Exigir verificação +55 para mensagens
                </p>
                <p className="text-xs text-zinc-400">
                  Bloqueia contato de contas sem validação de identidade
                </p>
              </div>
              <input
                type="checkbox"
                checked={requireVerifiedChat}
                onChange={(e) => setRequireVerifiedChat(e.target.checked)}
                className="w-5 h-5 accent-[#FF453A]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {savedFeedback ? (
              <span className="text-xs text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Alterações salvas com sucesso.
              </span>
            ) : (
              <span className="text-xs text-zinc-500">
                Todas as preferências são aplicadas imediatamente.
              </span>
            )}
            <button
              type="submit"
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Salvar perfil
            </button>
          </div>
        </form>
      </div>

      <LegalModal
        isOpen={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />

      <FaceVerificationModal
        isOpen={faceModalOpen}
        profileId={session.id}
        profileImageUrl={session.imageUrl}
        onClose={() => setFaceModalOpen(false)}
        onSubmitted={handleFaceSubmitted}
      />
    </section>
  );
};
