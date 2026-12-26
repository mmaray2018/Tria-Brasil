import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  EyeOff,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  MessageSquareQuote,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { BETA_FREE_MODE } from '../config';
import { BRAZIL_CITIES, DYNAMIC_OPTIONS } from '../data/brazilData';
import { computeProfileStrength, PRESENCE_OPTIONS } from '../lib/presence';
import {
  GpsErrorKind,
  isDeclaredStateLikelyDifferent,
  isGpsRecordFresh,
  LocalGpsRecord,
} from '../lib/geo';
import { saveProfilePhotosArray, uploadProfileGalleryPhoto } from '../lib/storage';
import {
  getPublicIdentityLabel,
  IDENTITY_OPTIONS,
  INCLUSION_STATEMENT,
  loadLocalIdentitySettings,
  PRONOUN_SUGGESTIONS,
  sanitizePronouns,
  saveLocalIdentitySettings,
} from '../lib/inclusion';
import { PresenceMode, ProfilePromptItem, ProfileType, UserSession, IdentityLabel } from '../types';
import { canUseAppDisguise } from '../lib/appDisguise';
import { AppDisguiseSettingsCard } from './AppDisguiseSettingsCard';
import { FaceVerificationModal } from './FaceVerificationModal';
import {
  FOUNDER_VIP_LIMIT,
  formatFounderVipExpiry,
  getFounderVipPhrase,
  isFounderVipActive,
} from '../lib/founderVip';
import { FounderVipBadge } from './FounderVipBadge';
import { LegalModal, LegalTab } from './LegalModal';
import { NotificationSettingsCard } from './NotificationSettingsCard';
import { PrideBadge } from './PrideBadge';
import { PrivacyTrustSection } from './PrivacyTrustSection';
import { PWAInstallButton } from './PWAInstallButton';
import { VerifiedBadge } from './VerifiedBadge';

interface MyProfileProps {
  session: UserSession;
  isFounder?: boolean;
  authEmail?: string | null;
  gpsRecord?: LocalGpsRecord | null;
  onRequestGps?: () => Promise<{
    ok: boolean;
    errorKind: GpsErrorKind;
    errorMessage?: string;
  }>;
  onUpdateSession: (next: UserSession) => void;
  onOpenPlans: () => void;
  onOpenReviews?: () => void;
  onOpenAdmin?: () => void;
  onOpenFounderVip?: () => void;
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

const PROMPT_OPTIONS = [
  'Sobre mim / nós',
  'Nosso combinado ideal',
  'O que conquista a gente',
  'O que não pode faltar num encontro',
  'Nossa vibe de sexta à noite',
  'Algo importante sobre respeito',
];

function loadProfileExtras<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialPhotos(session: UserSession): string[] {
  const arr = Array.isArray(session.photos) ? session.photos.filter(Boolean) : [];
  if (arr.length > 0) return arr.slice(0, 6);
  return session.imageUrl ? [session.imageUrl] : [];
}

export const MyProfile: React.FC<MyProfileProps> = ({
  session,
  isFounder = false,
  authEmail = null,
  gpsRecord = null,
  onRequestGps,
  onUpdateSession,
  onOpenPlans,
  onOpenReviews,
  onOpenAdmin,
  onOpenFounderVip,
  onLogout,
  onResetApp,
  onDeleteAccount,
}) => {
  const [profileMode, setProfileMode] = useState<'edit' | 'preview'>('edit');
  const [previewPhotoIdx, setPreviewPhotoIdx] = useState(0);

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
  const [presenceMode, setPresenceMode] = useState<PresenceMode>(
    session.presenceMode ?? 'active_today'
  );
  const [identityLabel, setIdentityLabel] = useState<IdentityLabel | ''>(() => {
    if (session.identityLabel !== undefined && session.identityLabel !== '') {
      return session.identityLabel;
    }
    return loadLocalIdentitySettings(session.id).identityLabel;
  });
  const [pronouns, setPronouns] = useState<string>(() => {
    if (session.pronouns) return session.pronouns;
    return loadLocalIdentitySettings(session.id).pronouns;
  });
  const [showPrideBadge, setShowPrideBadge] = useState<boolean>(() => {
    if (session.showPrideBadge === true) return true;
    return loadLocalIdentitySettings(session.id).showPrideBadge;
  });
  const [photos, setPhotos] = useState<string[]>(() => getInitialPhotos(session));
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [photoCaptions, setPhotoCaptions] = useState<Record<number, string>>(() => {
    const fromSession = session.photoCaptions;
    if (fromSession && Object.keys(fromSession).length > 0) return fromSession;
    return loadProfileExtras<Record<number, string>>(`tria_br_photo_captions_v1_${session.id}`, {});
  });
  const [captionEditingSlot, setCaptionEditingSlot] = useState<number | null>(null);
  const [captionDraft, setCaptionDraft] = useState('');
  const [prompts, setPrompts] = useState<ProfilePromptItem[]>(() => {
    const fromSession = session.profilePrompts;
    if (Array.isArray(fromSession) && fromSession.length > 0) return fromSession;
    return loadProfileExtras<ProfilePromptItem[]>(`tria_br_prompts_v1_${session.id}`, []);
  });
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [promptQuestion, setPromptQuestion] = useState(PROMPT_OPTIONS[0]);
  const [promptAnswer, setPromptAnswer] = useState('');
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);

  const savePhotoCaption = (slotIdx: number, value: string) => {
    const trimmed = value.trim().slice(0, 60);
    const next = { ...photoCaptions };
    if (trimmed) next[slotIdx] = trimmed;
    else delete next[slotIdx];
    setPhotoCaptions(next);
    try {
      window.localStorage.setItem(
        `tria_br_photo_captions_v1_${session.id}`,
        JSON.stringify(next)
      );
    } catch {
      // Non-blocking storage fallback
    }
    onUpdateSession({
      ...session,
      photoCaptions: next,
      profilePrompts: prompts,
    });
    setCaptionEditingSlot(null);
    setCaptionDraft('');
  };

  const persistPrompts = (next: ProfilePromptItem[]) => {
    setPrompts(next);
    try {
      window.localStorage.setItem(`tria_br_prompts_v1_${session.id}`, JSON.stringify(next));
    } catch {
      // Non-blocking storage fallback
    }
    onUpdateSession({
      ...session,
      photoCaptions,
      profilePrompts: next,
    });
  };

  const handleSavePrompt = () => {
    const answer = promptAnswer.trim().slice(0, 140);
    if (!answer) return;
    if (editingPromptId) {
      persistPrompts(
        prompts.map((p) =>
          p.id === editingPromptId ? { ...p, question: promptQuestion, answer } : p
        )
      );
    } else if (prompts.length < 3) {
      persistPrompts([
        ...prompts,
        { id: `pr_${Date.now()}`, question: promptQuestion, answer },
      ]);
    }
    setPromptModalOpen(false);
    setPromptAnswer('');
    setEditingPromptId(null);
  };

  const handleRemovePrompt = (id: string) => {
    persistPrompts(prompts.filter((p) => p.id !== id));
    setPromptModalOpen(false);
    setEditingPromptId(null);
    setPromptAnswer('');
  };

  const previewCity = useMemo(
    () => BRAZIL_CITIES[cityIndex] || BRAZIL_CITIES[0],
    [cityIndex]
  );

  const profileStrength = useMemo(
    () =>
      computeProfileStrength({
        ...session,
        photos,
        imageUrl: photos[0] ?? session.imageUrl ?? null,
        bio,
        dynamics,
        boundaries,
      }),
    [session, photos, bio, dynamics, boundaries]
  );

  const handleGalleryUpload = async (
    slotIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadMsg(null);
    setBusySlot(slotIndex);
    const res = await uploadProfileGalleryPhoto(file, session.id, slotIndex, photos);
    setBusySlot(null);
    if (res.error || !res.publicUrl) {
      setUploadMsg({ kind: 'err', text: res.error || 'Erro ao enviar foto.' });
      return;
    }
    setPhotos(res.photos);
    onUpdateSession({
      ...session,
      imageUrl: res.photos[0] ?? null,
      photos: res.photos,
    });
    setUploadMsg({
      kind: 'ok',
      text:
        slotIndex === 0
          ? 'Foto principal atualizada!'
          : `Foto ${slotIndex + 1} adicionada à galeria!`,
    });
  };

  const handleRemovePhoto = async (index: number) => {
    const next = photos.filter((_, idx) => idx !== index);
    setPhotos(next);
    setPreviewPhotoIdx(0);
    await saveProfilePhotosArray(session.id, next);
    onUpdateSession({
      ...session,
      imageUrl: next[0] ?? null,
      photos: next,
    });
    setUploadMsg({ kind: 'ok', text: 'Foto removida da galeria.' });
  };

  const handleMakeCover = async (index: number) => {
    if (index <= 0 || index >= photos.length) return;
    const picked = photos[index];
    const next = [picked, ...photos.filter((_, idx) => idx !== index)];
    setPhotos(next);
    setPreviewPhotoIdx(0);
    await saveProfilePhotosArray(session.id, next);
    onUpdateSession({
      ...session,
      imageUrl: next[0] ?? null,
      photos: next,
    });
    setUploadMsg({ kind: 'ok', text: 'Foto definida como capa principal!' });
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
      imageUrl: photos[0] ?? session.imageUrl ?? null,
      photos,
      bio: bio.trim(),
      boundaries: boundaries.trim(),
      hosting: hosting.trim(),
      dynamics: dynamics.length > 0 ? dynamics : ['Encontros Casuais Diretos'],
      discreetMode,
      onlySameState,
      requireVerifiedChat,
      presenceMode,
      identityLabel,
      pronouns: sanitizePronouns(pronouns),
      showPrideBadge,
    });
    saveLocalIdentitySettings(session.id, {
      identityLabel,
      pronouns: sanitizePronouns(pronouns),
      showPrideBadge,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2500);
  };

  const safePreviewIdx = photos.length > 0 ? Math.min(previewPhotoIdx, photos.length - 1) : 0;

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:py-8 space-y-6">
      {/* Tinder-style Editar | Visualizar Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Stacked mini-photo badge inspired by modern profile cards */}
          <button
            type="button"
            onClick={() => setProfileMode(profileMode === 'preview' ? 'edit' : 'preview')}
            aria-label="Alternar pré-visualização"
            className="relative w-14 h-14 shrink-0 cursor-pointer group"
          >
            {photos[1] && (
              <img
                src={photos[1]}
                alt=""
                referrerPolicy="no-referrer"
                className="w-10 h-12 rounded-xl object-cover border border-white/15 absolute right-0 top-1 rotate-6 opacity-80 group-hover:rotate-12 transition-transform"
              />
            )}
            {photos[0] ? (
              <img
                src={photos[0]}
                alt={session.name}
                referrerPolicy="no-referrer"
                className="w-11 h-13 rounded-xl object-cover border-2 border-[#FF5864] absolute left-0 top-0.5 -rotate-3 shadow-lg"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-[#161922] border border-white/15 flex items-center justify-center text-xs font-bold text-zinc-300">
                {session.name.slice(0, 2).toUpperCase()}
              </div>
            )}
          </button>

          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2 truncate">
              <span className="truncate">{session.name}</span>
              {session.verifiedSelfie && <VerifiedBadge label="" size="md" />}
              <FounderVipBadge record={session} size="sm" showNumber />
            </h1>
            <p className="text-xs text-zinc-400 truncate">
              {isFounder ? 'Criador e Fundador · ' : ''}
              {type} · {previewCity.city}, {previewCity.state}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-full bg-[#12141A] border border-white/10 w-full sm:w-auto sm:min-w-[260px]">
          <button
            type="button"
            onClick={() => setProfileMode('edit')}
            className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              profileMode === 'edit' ? 'tria-gradient text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            onClick={() => setProfileMode('preview')}
            className={`min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              profileMode === 'preview'
                ? 'tria-gradient text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Visualizar</span>
          </button>
        </div>
      </div>

      {profileMode === 'preview' ? (
        /* Live Tinder-style Preview of how others see your card */
        <div className="flex flex-col items-center gap-5 py-2 animate-tria-sheet-up">
          <div className="relative w-full max-w-[400px] h-[560px] rounded-[26px] overflow-hidden bg-[#12141A] border border-white/10 shadow-2xl">
            {photos[safePreviewIdx] && !discreetMode ? (
              <img
                src={photos[safePreviewIdx]}
                alt={`Prévia de ${name}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#211526] via-[#12141B] to-[#0B0C10] flex flex-col items-center justify-center p-8 text-center">
                {discreetMode ? (
                  <>
                    <EyeOff className="w-10 h-10 text-[#FF5864] mb-3" />
                    <p className="text-sm font-semibold text-white">Modo Discreto Ativo</p>
                    <p className="text-xs text-zinc-400 mt-1">
                      Sua foto fica protegida até dar match mútuo.
                    </p>
                  </>
                ) : (
                  <>
                    <Camera className="w-10 h-10 text-zinc-500 mb-3" />
                    <p className="text-sm text-zinc-300">Adicione uma foto na aba Editar</p>
                  </>
                )}
              </div>
            )}

            {photos.length > 1 && !discreetMode && (
              <>
                <div className="absolute top-2.5 inset-x-3 flex items-center gap-1.5">
                  {photos.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPreviewPhotoIdx(idx)}
                      aria-label={`Ver foto ${idx + 1}`}
                      className={`h-1 flex-1 rounded-full cursor-pointer ${
                        idx === safePreviewIdx ? 'bg-white' : 'bg-white/35'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Foto anterior"
                  onClick={() =>
                    setPreviewPhotoIdx((p) => (p - 1 + photos.length) % photos.length)
                  }
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Próxima foto"
                  onClick={() => setPreviewPhotoIdx((p) => (p + 1) % photos.length)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-[#07080B] via-[#07080B]/70 to-transparent pointer-events-none" />
            <div className="absolute bottom-0 inset-x-0 p-5 space-y-1.5 pointer-events-none">
              {photoCaptions[safePreviewIdx] && !discreetMode && (
                <span className="inline-block px-3 py-1 rounded-full bg-[#FD297B]/85 backdrop-blur-sm text-[11px] font-bold text-white shadow mb-1">
                  {photoCaptions[safePreviewIdx]}
                </span>
              )}
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-display text-2xl font-extrabold text-white truncate">
                  {name || session.name}
                </h2>
                <span className="font-mono-num text-xl text-zinc-200 shrink-0">{ages || session.ages}</span>
                {session.verifiedSelfie && <VerifiedBadge label="" size="sm" />}
                <FounderVipBadge record={session} size="sm" />
                {showPrideBadge && <PrideBadge size="sm" />}
              </div>
              <p className="text-xs text-zinc-200 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF5864] shrink-0" />
                <span className="truncate">
                  {type} · {previewCity.city}, {previewCity.state}
                  {getPublicIdentityLabel(identityLabel) ? ` · ${getPublicIdentityLabel(identityLabel)}` : ''}
                  {sanitizePronouns(pronouns) ? ` · ${sanitizePronouns(pronouns)}` : ''}
                </span>
              </p>
              <p className="text-xs text-zinc-300 line-clamp-2 pt-0.5">
                {bio || 'Escreva uma bio curta para aumentar seus matches.'}
              </p>
            </div>
          </div>

          {prompts.length > 0 && (
            <div className="w-full max-w-[400px] grid grid-cols-1 gap-2.5">
              {prompts.map((pr) => (
                <div
                  key={pr.id}
                  className="p-4 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-1"
                >
                  <p className="text-[11px] font-semibold text-[#FF8A80]">{pr.question}</p>
                  <p className="font-display text-sm font-bold text-white leading-snug">
                    “{pr.answer}”
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-zinc-400 text-center max-w-sm">
            É exatamente assim que seu card aparece no baralho de Descoberta para outras pessoas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 6-Photo Tinder Grid + Verification & Account */}
          <div className="lg:col-span-5 space-y-5">
            {isFounderVipActive(session) && (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 via-[#151519] to-yellow-500/10 border border-amber-400/40 space-y-3 shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                      <Crown className="w-5 h-5 text-amber-300 fill-amber-300/25" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Passaporte VIP Fundador
                      </p>
                      <h2 className="font-display text-sm font-extrabold text-white">
                        {session.founderVipNumber
                          ? `Vaga #${session.founderVipNumber} de ${FOUNDER_VIP_LIMIT}`
                          : `Primeiros ${FOUNDER_VIP_LIMIT}`}
                        {' · '}1 ano grátis
                      </h2>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-amber-200 shrink-0">
                    até {formatFounderVipExpiry(session.founderVipExpiresAt)}
                  </span>
                </div>
                <p className="text-xs text-amber-100/95 leading-relaxed bg-black/25 border border-amber-400/20 rounded-xl p-3">
                  “{(session.founderVipPhrase && session.founderVipPhrase.trim()) || getFounderVipPhrase(session.founderVipNumber)}”
                </p>
                {onOpenFounderVip && (
                  <button
                    type="button"
                    onClick={onOpenFounderVip}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
                  >
                    Ver minha homenagem VIP
                  </button>
                )}
              </div>
            )}

            {/* Subtle Profile Completeness & Weekly Highlight */}
            <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-bold text-white">
                    Força do perfil · {profileStrength.level}
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    {profileStrength.nextHint
                      ? `Próximo passo: ${profileStrength.nextHint}`
                      : 'Destaque da semana liberado: seu perfil transmite máxima confiança.'}
                  </p>
                </div>
                <span className="font-mono-num text-sm font-extrabold tria-gradient-text shrink-0">
                  {profileStrength.percent}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full tria-gradient rounded-full transition-all duration-300"
                  style={{ width: `${profileStrength.percent}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {profileStrength.items.map((item) => (
                  <span
                    key={item.id}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                      item.done
                        ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-300'
                        : 'bg-[#090A0D] border-white/[0.08] text-zinc-500'
                    }`}
                  >
                    {item.done ? '✓ ' : ''}
                    {item.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  Suas fotos ({photos.length}/6)
                </h2>
                <span className="text-[11px] text-zinc-400">Capa = foto 1</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {Array.from({ length: 6 }).map((_, slotIdx) => {
                  const url = photos[slotIdx];
                  const isBusy = busySlot === slotIdx;
                  return (
                    <div
                      key={slotIdx}
                      className={`relative aspect-[3/4] rounded-2xl overflow-hidden border ${
                        url
                          ? slotIdx === 0
                            ? 'border-[#FF5864] bg-[#090A0D]'
                            : 'border-white/15 bg-[#090A0D]'
                          : 'border-dashed border-white/20 bg-[#0B0D13] hover:border-[#FF5864]/60'
                      }`}
                    >
                      {url ? (
                        <>
                          <img
                            src={url}
                            alt={`Foto ${slotIdx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {slotIdx === 0 && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-white">
                              Capa
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setCaptionEditingSlot(slotIdx);
                              setCaptionDraft(photoCaptions[slotIdx] ?? '');
                            }}
                            title="Legenda curta da foto"
                            className="absolute bottom-1.5 left-1.5 max-w-[58%] px-1.5 py-0.5 rounded-full bg-black/75 hover:bg-[#FD297B] text-[9px] font-semibold text-white truncate cursor-pointer transition-colors"
                          >
                            {photoCaptions[slotIdx] ? photoCaptions[slotIdx] : '+ Legenda'}
                          </button>
                          <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1">
                            {slotIdx > 0 && (
                              <button
                                type="button"
                                onClick={() => void handleMakeCover(slotIdx)}
                                title="Definir como capa"
                                aria-label="Definir como capa"
                                className="w-6 h-6 rounded-full bg-black/70 hover:bg-amber-400 hover:text-[#090A0D] text-amber-300 flex items-center justify-center cursor-pointer"
                              >
                                <Star className="w-3 h-3 fill-current" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRemovePhoto(slotIdx)}
                              title="Remover foto"
                              aria-label="Remover foto"
                              className="w-6 h-6 rounded-full bg-black/75 hover:bg-[#FF453A] text-white flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <label className="w-full h-full flex flex-col items-center justify-center gap-1 cursor-pointer text-zinc-500 hover:text-white transition-colors">
                          {isBusy ? (
                            <Loader2 className="w-5 h-5 animate-spin text-[#FF5864]" />
                          ) : (
                            <span className="w-8 h-8 rounded-full tria-gradient text-white flex items-center justify-center shadow">
                              <Plus className="w-4 h-4" />
                            </span>
                          )}
                          <span className="text-[10px] font-medium">
                            {isBusy ? 'Enviando...' : `Foto ${slotIdx + 1}`}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={busySlot !== null}
                            onChange={(e) => void handleGalleryUpload(slotIdx, e)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-zinc-400">
                {photos.length < 6
                  ? 'Perfis com 6 fotos e legenda recebem até 2x mais conexões.'
                  : 'Galeria completa! Toque em "+ Legenda" para dar personalidade às fotos.'}
              </p>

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

              {/* Verification Status */}
              <div className="space-y-3 pt-3 border-t border-white/[0.07]">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-zinc-200">
                    <Phone className="w-4 h-4 text-[#FF5864]" />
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

              <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs text-zinc-400">
                    <Crown className="w-4 h-4 text-[#FF5864]" />
                    <span>Plano atual</span>
                  </span>
                  <span className="text-xs font-semibold text-white">
                    {BETA_FREE_MODE
                      ? 'Beta Gratuito'
                      : session.planTier === 'black'
                        ? 'Trisal Black'
                        : session.planTier === 'plus'
                          ? 'Trisal Plus'
                          : 'Essencial (Grátis)'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onOpenPlans}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-[#FF453A]/15 hover:bg-[#FF453A]/25 border border-[#FF453A]/40 text-white text-xs font-semibold cursor-pointer"
                  >
                    {BETA_FREE_MODE ? 'Ver Beta' : 'Planos'}
                  </button>
                  {onOpenReviews && (
                    <button
                      type="button"
                      onClick={onOpenReviews}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
                    >
                      Avaliações
                    </button>
                  )}
                </div>
                {isFounder && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl tria-gradient text-white text-xs font-bold flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Abrir Painel do Fundador</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#FF655B]" />
                  <span>Localização (GPS)</span>
                </h3>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    gpsRecord && isGpsRecordFresh(gpsRecord) && gpsRecord.inBrazil
                      ? 'bg-[#10B981]/15 text-[#34D399]'
                      : isFounder
                        ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                        : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {gpsRecord && isGpsRecordFresh(gpsRecord)
                    ? gpsRecord.inBrazil
                      ? `Ativo · ${gpsRecord.detectedState ?? 'BR'}`
                      : 'Fora do Brasil'
                    : isFounder
                      ? 'Fundador liberado'
                      : 'Pendente'}
                </span>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                {gpsRecord && isGpsRecordFresh(gpsRecord) && gpsRecord.inBrazil
                  ? `Região aproximada confirmada (${gpsRecord.detectedCity ?? 'Brasil'}, ${gpsRecord.detectedState ?? 'BR'}). Seu endereço exato nunca é exibido.`
                  : isFounder
                    ? 'Como Criador e Fundador, seu acesso permanece liberado mesmo fora do Brasil (ex.: Espanha). Membros comuns precisam ativar o GPS dentro do Brasil.'
                    : 'Ative a localização do celular ou PC para confirmar sua região aproximada (~5 km) e aumentar a segurança da comunidade.'}
              </p>

              {isDeclaredStateLikelyDifferent(session.state, gpsRecord) &&
                gpsRecord?.detectedState &&
                gpsRecord?.detectedCity && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs text-amber-100">
                    <p>
                      Seu perfil está como <strong>{session.state}</strong>, mas seu GPS indica
                      proximidade de <strong>{gpsRecord.detectedState}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSession({
                          ...session,
                          state: gpsRecord.detectedState!,
                          city: gpsRecord.detectedCity!,
                          ddd: gpsRecord.detectedDdd ?? session.ddd,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#090A0D] font-bold cursor-pointer"
                    >
                      Atualizar meu estado para {gpsRecord.detectedState}
                    </button>
                  </div>
                )}

              {onRequestGps && (
                <GpsRefreshButton onRequestGps={onRequestGps} />
              )}
            </div>

            <AppDisguiseSettingsCard
              canUseDisguise={canUseAppDisguise({
                isFounder,
                isFounderVip: session.isFounderVip,
                founderVipExpiresAt: session.founderVipExpiresAt,
                planTier: session.planTier,
              })}
            />
            <NotificationSettingsCard isFounder={isFounder} />
            <PrivacyTrustSection variant="compact" />

            <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
              <h3 className="font-display text-sm font-bold text-white">Conta e Sessão</h3>
              <p className="text-xs text-zinc-400 break-all">
                {authEmail
                  ? `Conectado como ${authEmail}`
                  : 'Conecte com Google para sincronizar sua conta.'}
              </p>
              <PWAInstallButton
                variant="full"
                canUseDisguise={canUseAppDisguise({
                  isFounder,
                  isFounderVip: session.isFounderVip,
                  founderVipExpiresAt: session.founderVipExpiresAt,
                  planTier: session.planTier,
                })}
              />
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

          {/* Right: Modular icebreaker prompts + edit form */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                    <MessageSquareQuote className="w-4 h-4 text-[#FF655B]" />
                    <span>Minhas perguntas ({prompts.length}/3)</span>
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Quebra-gelos rápidos para facilitar a primeira mensagem.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {prompts.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      setEditingPromptId(pr.id);
                      setPromptQuestion(pr.question);
                      setPromptAnswer(pr.answer);
                      setPromptModalOpen(true);
                    }}
                    className="p-4 rounded-2xl bg-[#0D0F15] hover:bg-[#151822] border border-white/[0.08] hover:border-[#FF5864]/45 text-left flex flex-col justify-between gap-3 min-h-[116px] cursor-pointer transition-colors"
                  >
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#FF8A80]">{pr.question}</p>
                      <p className="font-display text-sm font-bold text-white leading-snug line-clamp-3">
                        {pr.answer}
                      </p>
                    </div>
                    <span className="text-[10px] text-zinc-400 self-end inline-flex items-center gap-1">
                      <Pencil className="w-3 h-3" />
                      Editar
                    </span>
                  </button>
                ))}

                {prompts.length < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      const used = new Set(prompts.map((p) => p.question));
                      const nextQ =
                        PROMPT_OPTIONS.find((q) => !used.has(q)) ?? PROMPT_OPTIONS[0];
                      setEditingPromptId(null);
                      setPromptQuestion(nextQ);
                      setPromptAnswer('');
                      setPromptModalOpen(true);
                    }}
                    className="p-4 rounded-2xl bg-[#0B0D13] hover:bg-[#141720] border border-dashed border-white/20 hover:border-[#FF5864]/60 text-center flex flex-col items-center justify-center gap-2 min-h-[116px] cursor-pointer transition-colors"
                  >
                    <span className="w-8 h-8 rounded-full tria-gradient text-white flex items-center justify-center shadow">
                      <Plus className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">Selecione uma pergunta</p>
                      <p className="text-[11px] text-zinc-400">Responder quebra-gelo</p>
                    </div>
                  </button>
                )}
              </div>
            </div>

          {/* Right: Editable Preferences & Discretion */}
          <form
            onSubmit={handleSave}
            className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm font-mono-num focus:outline-none"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none"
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
                          ? 'bg-[#FF5864]/15 border-[#FF5864] text-white'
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none resize-none"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none"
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-white/[0.07]">
              <div className="space-y-1">
                <h3 className="font-display text-sm font-bold text-white">
                  Todas as formas de amar (opcional)
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {INCLUSION_STATEMENT}
                </p>
              </div>

              {/* Como me identifico */}
              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-2">
                  Como me identifico <span className="text-zinc-500">(opcional)</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {IDENTITY_OPTIONS.map((opt) => {
                    const active = identityLabel === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setIdentityLabel(active ? '' : opt)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#FF5864]/20 border-[#FF5864] text-white'
                            : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-zinc-500 mt-1.5">
                  Toque novamente para limpar. “Prefiro não dizer” e campo vazio ficam ocultos no seu perfil.
                </p>
              </div>

              {/* Pronomes */}
              <div>
                <label htmlFor="my-pronouns" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Pronomes <span className="text-zinc-500">(opcional)</span>
                </label>
                <input
                  id="my-pronouns"
                  type="text"
                  maxLength={30}
                  value={pronouns}
                  onChange={(e) => setPronouns(e.target.value)}
                  placeholder="Ex.: ela/dela, ele/dele, elu/delu"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] text-white text-sm focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {PRONOUN_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPronouns(pronouns === s ? '' : s)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                        pronouns === s
                          ? 'bg-white/15 border-white/30 text-white'
                          : 'bg-[#090A0D] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selo Orgulho switch (default OFF) */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <PrideBadge size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">Selo Orgulho no card</p>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Opcional e desligado por padrão. Mostra um pequeno arco-íris discreto ao lado do seu nome.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showPrideBadge}
                  aria-label="Ativar ou desativar Selo Orgulho"
                  onClick={() => setShowPrideBadge((prev) => !prev)}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5864] ${
                    showPrideBadge ? 'tria-gradient' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      showPrideBadge ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
              <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
                <div className="flex items-center gap-3">
                  <EyeOff className="w-4 h-4 text-[#FF5864] shrink-0" />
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
                  className="w-5 h-5 accent-[#FF5864]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-white">Visível apenas no meu estado</p>
                  <p className="text-xs text-zinc-400">
                    Evita exibição fora de {previewCity?.state}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={onlySameState}
                  onChange={(e) => setOnlySameState(e.target.checked)}
                  className="w-5 h-5 accent-[#FF5864]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-white">
                    Somente perfis com Selo Azul para chat
                  </p>
                  <p className="text-xs text-zinc-400">
                    Prioriza conversas com verificação facial ao vivo aprovada
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={requireVerifiedChat}
                  onChange={(e) => setRequireVerifiedChat(e.target.checked)}
                  className="w-5 h-5 accent-[#FF5864]"
                />
              </label>

              <div className="p-3.5 rounded-xl bg-[#090A0D] border border-white/10 space-y-2.5">
                <div>
                  <p className="text-sm font-medium text-white">Status de presença (recíproco)</p>
                  <p className="text-xs text-zinc-400">
                    Quem deixa oculto não mostra o próprio status e também não vê o dos outros.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PRESENCE_OPTIONS.map((opt) => {
                    const active = presenceMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPresenceMode(opt.value)}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? opt.value === 'open_now'
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                              : opt.value === 'active_today'
                                ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
                                : 'bg-white/10 border-white/30 text-white'
                            : 'bg-[#12141A] border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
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
                className="min-h-[46px] px-6 py-2.5 rounded-full tria-gradient text-white font-semibold text-sm hover:opacity-95 transition-opacity cursor-pointer"
              >
                Salvar perfil
              </button>
            </div>
          </form>
          </div>
        </div>
      )}

      {/* Photo caption modal */}
      {captionEditingSlot !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCaptionEditingSlot(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#12141A] border border-white/10 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white">
                Legenda da foto {captionEditingSlot + 1}
              </h3>
              <button
                type="button"
                onClick={() => setCaptionEditingSlot(null)}
                aria-label="Fechar"
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {photos[captionEditingSlot] && (
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#090A0D] border border-white/10">
                <img
                  src={photos[captionEditingSlot]}
                  alt={`Foto ${captionEditingSlot + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {captionDraft.trim() && (
                  <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#FD297B]/90 text-xs font-bold text-white shadow">
                    {captionDraft.trim()}
                  </span>
                )}
              </div>
            )}
            <div className="space-y-1.5">
              <input
                type="text"
                maxLength={60}
                value={captionDraft}
                onChange={(e) => setCaptionDraft(e.target.value)}
                placeholder="Ex.: Nosso clima de sexta à noite"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] focus:outline-none text-sm text-white placeholder:text-zinc-500"
              />
              <p className="text-[11px] text-zinc-500 text-right">{captionDraft.length}/60</p>
            </div>
            <div className="flex items-center gap-2">
              {photoCaptions[captionEditingSlot] && (
                <button
                  type="button"
                  onClick={() => savePhotoCaption(captionEditingSlot, '')}
                  className="min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 cursor-pointer"
                >
                  Remover
                </button>
              )}
              <button
                type="button"
                onClick={() => savePhotoCaption(captionEditingSlot, captionDraft)}
                className="flex-1 min-h-[40px] px-4 rounded-xl tria-gradient text-white text-xs font-bold cursor-pointer"
              >
                Salvar legenda
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Icebreaker prompt modal */}
      {promptModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPromptModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#12141A] border border-white/10 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white">
                {editingPromptId ? 'Editar pergunta' : 'Adicionar pergunta'}
              </h3>
              <button
                type="button"
                onClick={() => setPromptModalOpen(false)}
                aria-label="Fechar"
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-300">Escolha o tema</span>
                <select
                  value={promptQuestion}
                  onChange={(e) => setPromptQuestion(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] focus:outline-none text-sm text-white"
                >
                  {PROMPT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-zinc-300">Sua resposta</span>
                <textarea
                  rows={3}
                  maxLength={140}
                  value={promptAnswer}
                  onChange={(e) => setPromptAnswer(e.target.value)}
                  placeholder="Escreva algo leve, direto e autêntico…"
                  className="w-full p-3 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF5864] focus:outline-none text-sm text-white placeholder:text-zinc-500 resize-none"
                />
                <span className="block text-[11px] text-zinc-500 text-right">
                  {promptAnswer.length}/140
                </span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              {editingPromptId && (
                <button
                  type="button"
                  onClick={() => handleRemovePrompt(editingPromptId)}
                  className="min-h-[42px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-200 cursor-pointer"
                >
                  Excluir
                </button>
              )}
              <button
                type="button"
                disabled={!promptAnswer.trim()}
                onClick={handleSavePrompt}
                className="flex-1 min-h-[42px] px-4 rounded-xl tria-gradient text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                Salvar pergunta
              </button>
            </div>
          </div>
        </div>
      )}

      <LegalModal
        isOpen={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />

      <FaceVerificationModal
        isOpen={faceModalOpen}
        profileId={session.id}
        profileImageUrl={photos[0] ?? session.imageUrl}
        onClose={() => setFaceModalOpen(false)}
        onSubmitted={handleFaceSubmitted}
      />
    </section>
  );
};

const GpsRefreshButton: React.FC<{
  onRequestGps: () => Promise<{
    ok: boolean;
    errorKind: GpsErrorKind;
    errorMessage?: string;
  }>;
}> = ({ onRequestGps }) => {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleClick = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await onRequestGps();
      setFeedback(
        res.ok
          ? 'Localização atualizada com sucesso.'
          : res.errorMessage ?? 'Não foi possível atualizar a localização.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleClick()}
        className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
      >
        {busy ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Verificando GPS…</span>
          </>
        ) : (
          <>
            <MapPin className="w-3.5 h-3.5 text-[#FF655B]" />
            <span>Atualizar localização</span>
          </>
        )}
      </button>
      {feedback && (
        <p className="text-[11px] text-zinc-400 text-center">{feedback}</p>
      )}
    </div>
  );
};

