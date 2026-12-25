import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Phone,
} from 'lucide-react';
import { BRAZIL_CITIES, DYNAMIC_OPTIONS, HERO_IMAGE_URL } from '../data/brazilData';
import {
  isSupabaseConfigured,
  sendPhoneOtpSupabase,
  signInWithGoogleSupabase,
  verifyPhoneOtpSupabase,
} from '../lib/supabase';
import { AuthMethod, ProfileType, UserSession } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { PrivacyTrustSection } from './PrivacyTrustSection';
import { LegalModal, LegalTab } from './LegalModal';
import { TELEGRAM_CHANNEL_URL, WHATSAPP_COMMUNITY_URL } from './AboutPage';
import { ChristmasWreathBow } from './ChristmasWreathBow';
import { INCLUSION_STATEMENT } from '../lib/inclusion';

export interface PendingGoogleAuth {
  authUserId: string;
  email: string;
  name: string;
}

interface AuthEntryProps {
  pendingGoogleAuth?: PendingGoogleAuth | null;
  onCancelPendingAuth?: () => void;
  onCompleteLogin: (session: UserSession, authUserId?: string) => void;
  onOpenAbout?: () => void;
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

function formatBrazilPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

const GoogleLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthEntry: React.FC<AuthEntryProps> = ({
  pendingGoogleAuth,
  onCancelPendingAuth,
  onCompleteLogin,
  onOpenAbout,
}) => {
  const [authMethod, setAuthMethod] = useState<AuthMethod>('google');
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [step, setStep] = useState<'credentials' | 'otp' | 'profile'>(() =>
    pendingGoogleAuth ? 'profile' : 'credentials'
  );

  // Loading states
  const [googleLoading, setGoogleLoading] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);

  // Phone flow
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneE164, setPhoneE164] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [verifiedAuthUserId, setVerifiedAuthUserId] = useState<string | undefined>(
    pendingGoogleAuth?.authUserId
  );

  // Quick profile setup
  const [profileName, setProfileName] = useState(
    pendingGoogleAuth?.name || pendingGoogleAuth?.email?.split('@')[0] || ''
  );
  const [ages, setAges] = useState('28 e 30');
  const [profileType, setProfileType] = useState<ProfileType>('Casal H+M');
  const [cityIndex, setCityIndex] = useState(0);
  const [selectedDynamics, setSelectedDynamics] = useState<string[]>([
    'Menage Feminino (H+M+M)',
    'Encontros Casuais Diretos',
  ]);
  const [bio, setBio] = useState('');
  const [discreetMode, setDiscreetMode] = useState(false);
  const [acceptedCharter, setAcceptedCharter] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  useEffect(() => {
    if (pendingGoogleAuth) {
      setAuthMethod('google');
      setVerifiedAuthUserId(pendingGoogleAuth.authUserId);
      setProfileName((prev) =>
        prev.trim()
          ? prev
          : pendingGoogleAuth.name || pendingGoogleAuth.email.split('@')[0] || ''
      );
      setStep('profile');
      setErrorMsg('');
    }
  }, [pendingGoogleAuth]);

  const selectedCity = BRAZIL_CITIES[cityIndex] || BRAZIL_CITIES[0];

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    if (!isSupabaseConfigured) {
      setErrorMsg(
        'O login com Google não está disponível neste ambiente. Tente novamente em instantes.'
      );
      return;
    }
    setGoogleLoading(true);
    const { error } = await signInWithGoogleSupabase();
    if (error) {
      setGoogleLoading(false);
      setErrorMsg('Não foi possível abrir o login do Google agora. Tente novamente.');
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 11) {
      setErrorMsg('Informe um celular brasileiro válido com DDD (ex: 11 99999-9999).');
      return;
    }
    const dddNum = parseInt(digits.slice(0, 2), 10);
    if (dddNum < 11 || dddNum > 99) {
      setErrorMsg('DDD brasileiro inválido. Use um código entre 11 e 99.');
      return;
    }

    const e164 = `+55${digits}`;
    setPhoneE164(e164);

    if (!isSupabaseConfigured) {
      setErrorMsg('Use "Continuar com Google" para entrar agora.');
      return;
    }

    setPhoneLoading(true);
    const { error } = await sendPhoneOtpSupabase(e164);
    setPhoneLoading(false);

    if (error) {
      setErrorMsg(
        'O envio de SMS +55 ainda não está ativo neste servidor. Entre agora em 1 clique com sua conta Google.'
      );
      return;
    }

    setAuthMethod('phone');
    setOtpInput('');
    setStep('otp');
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const token = otpInput.trim();
    if (token.length < 6) {
      setErrorMsg('Digite o código de 6 dígitos enviado por SMS.');
      return;
    }
    setPhoneLoading(true);
    const { userId, error } = await verifyPhoneOtpSupabase(phoneE164, token);
    setPhoneLoading(false);

    if (error) {
      setErrorMsg('Código inválido ou expirado. Confira o SMS e tente novamente.');
      return;
    }

    if (userId) setVerifiedAuthUserId(userId);
    setAuthMethod('phone');
    setStep('profile');
  };

  const toggleDynamic = (dyn: string) => {
    setSelectedDynamics((prev) =>
      prev.includes(dyn) ? prev.filter((item) => item !== dyn) : [...prev, dyn]
    );
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!profileName.trim()) {
      setErrorMsg('Informe o nome ou apelido do perfil.');
      return;
    }
    if (!acceptedCharter) {
      setErrorMsg('É obrigatório confirmar maioridade (18+) e o pacto de respeito.');
      return;
    }
    const cleanDigits = phoneInput.replace(/\D/g, '');
    const authId = pendingGoogleAuth?.authUserId ?? verifiedAuthUserId;
    const session: UserSession = {
      id: authId || `user_${Date.now()}`,
      name: profileName.trim(),
      ages: ages.trim() || '28',
      authMethod: pendingGoogleAuth ? 'google' : authMethod,
      email: pendingGoogleAuth?.email || undefined,
      phone: authMethod === 'phone' && cleanDigits ? `+55 ${formatBrazilPhone(cleanDigits)}` : undefined,
      type: profileType,
      city: selectedCity.city,
      state: selectedCity.state,
      ddd: selectedCity.ddd,
      bio:
        bio.trim() ||
        'Comunicação direta, liberdade consensual e respeito total aos limites combinados.',
      lookingFor:
        profileType.startsWith('Casal')
          ? ['Mulher Single', 'Homem Single']
          : ['Casal H+M', 'Trisal'],
      dynamics:
        selectedDynamics.length > 0 ? selectedDynamics : ['Encontros Casuais Diretos'],
      boundaries: 'Tudo conversado antes, preservativo obrigatório e sigilo mútuo.',
      hosting: 'Local reservado ou hotel na região',
      discreetMode,
      verifiedPhone: authMethod === 'phone',
      verifiedSelfie: false,
      verifiedAge18: true,
      onlySameState: false,
      requireVerifiedChat: true,
      planTier: 'free',
      priorityCredits: 0,
      boostCredits: 0,
      createdAt: new Date().toISOString(),
    };
    onCompleteLogin(session, authId);
  };

  return (
    <main id="top" className="min-h-screen bg-[#090A0D]">
      {/* Hero + Direct Entry */}
      <section
        id="entrar"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 md:pt-14 md:pb-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Pitch */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-400">
                <span className="text-[#FF453A] font-semibold">Exclusivo Brasil</span>
                <span aria-hidden="true">·</span>
                <span>Maiores de 18 anos</span>
                <span aria-hidden="true">·</span>
                <span>Avaliações reais de segurança</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-white leading-[1.06] text-balance">
                Conexões a três sem tabus, com segurança comprovada.
              </h1>

              <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-2xl">
                Plataforma brasileira desenhada para casais, singles e trisais que querem liberdade
                sexual total, conversa direta e confiança real com Selo Azul via verificação facial
                ao vivo (sem pedir RG/CNH e sem guardar a selfie após aprovação) e avaliações
                pós-match.
              </p>
            </div>

            {/* Editorial Image */}
            <div className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#121419] min-h-[260px] sm:min-h-[320px] flex-1">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Ambiente reservado em cobertura de São Paulo ao entardecer"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#161922] via-[#101218] to-[#090A0D] flex items-center justify-center p-8">
                  <div className="text-center space-y-2">
                    <p className="font-display text-2xl font-bold text-white inline-flex items-center justify-center gap-2">
                      <ChristmasWreathBow size="sm" />
                      <span>Trisal Brasil</span>
                    </p>
                    <p className="text-sm text-zinc-400">
                      Privacidade, consentimento e liberdade em todo o território nacional.
                    </p>
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-[#090A0D]/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-zinc-300">Tecnologia direta ao ponto</p>
                  <p className="font-display text-lg font-semibold text-white">
                    Swipes rápidos, modo discreto e nota de confiança visível
                  </p>
                </div>
                <div className="text-xs text-zinc-200 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                  Sigilo nativo · 18+ Brasil
                </div>
              </div>
            </div>
          </div>

          {/* Right Direct-to-the-Point Onboarding Card */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="bg-[#12141A] border border-white/[0.09] rounded-2xl p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white tracking-tight inline-flex items-center gap-2 flex-wrap">
                      <span>
                        {step === 'profile' ? 'Finalize seu perfil' : 'Entrar no Trisal Brasil'}
                      </span>
                      {step !== 'profile' && <ChristmasWreathBow size="sm" />}
                    </h2>
                    <p className="text-sm text-zinc-400 mt-1">
                      {step === 'credentials' &&
                        'Um toque com sua conta Google para criar ou acessar sua conta.'}
                      {step === 'otp' && 'Confirme o código SMS para validar seu DDD +55.'}
                      {step === 'profile' &&
                        'Escolha como quer aparecer e entre direto no feed.'}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs text-zinc-400 shrink-0">
                    {step === 'credentials' ? '01 / 02' : step === 'otp' ? 'SMS' : '02 / 02'}
                  </span>
                </div>

                {step === 'credentials' && (
                  <div className="space-y-5">
                    {/* Primary 1-Click Google Button */}
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={googleLoading}
                        className="w-full min-h-[54px] px-5 py-3 rounded-xl bg-white hover:bg-zinc-100 disabled:opacity-75 text-[#090A0D] font-semibold text-sm sm:text-base flex items-center justify-center gap-3 transition-colors cursor-pointer"
                      >
                        {googleLoading ? (
                          <Loader2 className="w-5 h-5 animate-spin text-[#090A0D]" />
                        ) : (
                          <GoogleLogo className="w-5 h-5 shrink-0" />
                        )}
                        <span>
                          {googleLoading ? 'Abrindo conta Google...' : 'Continuar com Google'}
                        </span>
                      </button>
                      <p className="text-xs text-zinc-400 text-center">
                        Cria sua conta automaticamente ou entra no seu perfil em segundos.
                      </p>
                      <div className="p-3 rounded-xl bg-[#090A0D] border border-white/[0.08] text-[11px] text-zinc-300 leading-relaxed space-y-1">
                        <p>
                          <strong className="text-white">Regra de conduta Trisal Brasil:</strong>{' '}
                          respeito, consentimento, não é não. É proibido vazar foto ou print de outro
                          membro.
                        </p>
                        <p className="text-zinc-200 font-medium">{INCLUSION_STATEMENT}</p>
                      </div>
                    </div>

                    {/* Subtle Divider */}
                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-white/[0.08]" />
                      <span className="text-[11px] text-zinc-500">ou</span>
                      <div className="h-px flex-1 bg-white/[0.08]" />
                    </div>

                    {/* Secondary +55 Phone Option */}
                    {!showPhoneForm ? (
                      <button
                        type="button"
                        onClick={() => {
                          setShowPhoneForm(true);
                          setAuthMethod('phone');
                          setErrorMsg('');
                        }}
                        className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#181B23] hover:bg-[#202430] border border-white/10 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Phone className="w-4 h-4 text-[#FF453A]" />
                        <span>Entrar com celular brasileiro (+55)</span>
                      </button>
                    ) : (
                      <form onSubmit={handlePhoneSubmit} className="space-y-3.5">
                        <div>
                          <label
                            htmlFor="phone-br"
                            className="block text-xs font-medium text-zinc-300 mb-2"
                          >
                            Número com DDD (somente Brasil)
                          </label>
                          <div className="flex items-center bg-[#090A0D] border border-white/10 focus-within:border-[#FF453A] rounded-xl overflow-hidden transition-colors">
                            <span className="px-3.5 py-3 text-sm font-mono-num text-zinc-400 border-r border-white/10 select-none">
                              +55
                            </span>
                            <input
                              id="phone-br"
                              type="tel"
                              inputMode="numeric"
                              value={phoneInput}
                              onChange={(e) => setPhoneInput(formatBrazilPhone(e.target.value))}
                              placeholder="(11) 99999-9999"
                              className="w-full px-3.5 py-3 bg-transparent text-white placeholder-zinc-600 text-base font-mono-num focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowPhoneForm(false);
                              setAuthMethod('google');
                              setErrorMsg('');
                            }}
                            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#202430] text-zinc-300 text-xs font-medium cursor-pointer"
                          >
                            Voltar
                          </button>
                          <button
                            type="submit"
                            disabled={phoneLoading}
                            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                          >
                            {phoneLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                <span>Receber código SMS</span>
                                <ArrowRight className="w-4 h-4" />
                              </>
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {step === 'otp' && (
                  <form onSubmit={handleOtpSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-[#181B23] border border-white/10 text-xs text-zinc-300">
                      Código enviado por SMS para{' '}
                      <strong className="text-white">+55 {phoneInput}</strong>
                    </div>

                    <div>
                      <label
                        htmlFor="otp-code"
                        className="block text-xs font-medium text-zinc-300 mb-2"
                      >
                        Código de 6 dígitos
                      </label>
                      <input
                        id="otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full px-4 py-3 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-center font-mono-num text-xl tracking-[0.35em] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setStep('credentials')}
                        className="min-h-[48px] px-4 py-3 rounded-xl bg-[#191C24] hover:bg-[#222631] text-zinc-300 text-sm font-medium cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="submit"
                        disabled={phoneLoading}
                        className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] disabled:opacity-70 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        {phoneLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <span>Confirmar celular</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {step === 'profile' && (
                  <form onSubmit={handleProfileSubmit} className="space-y-4">
                    {pendingGoogleAuth && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <GoogleLogo className="w-4 h-4 shrink-0" />
                          <span className="text-zinc-200 truncate">
                            {pendingGoogleAuth.email}
                          </span>
                        </div>
                        {onCancelPendingAuth && (
                          <button
                            type="button"
                            onClick={() => {
                              setStep('credentials');
                              onCancelPendingAuth();
                            }}
                            className="text-zinc-300 hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Trocar
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="prof-name"
                          className="block text-xs font-medium text-zinc-300 mb-1.5"
                        >
                          Nome / Apelido
                        </label>
                        <input
                          id="prof-name"
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          placeholder="Ex: Juliana & Beto"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="prof-ages"
                          className="block text-xs font-medium text-zinc-300 mb-1.5"
                        >
                          Idade(s) (18+)
                        </label>
                        <input
                          id="prof-ages"
                          type="text"
                          value={ages}
                          onChange={(e) => setAges(e.target.value)}
                          placeholder="Ex: 27 e 30"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm font-mono-num focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="prof-type"
                          className="block text-xs font-medium text-zinc-300 mb-1.5"
                        >
                          Seu perfil
                        </label>
                        <select
                          id="prof-type"
                          value={profileType}
                          onChange={(e) => setProfileType(e.target.value as ProfileType)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
                        >
                          {PROFILE_TYPES.map((type) => (
                            <option key={type} value={type} className="bg-[#12141A]">
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="prof-city"
                          className="block text-xs font-medium text-zinc-300 mb-1.5"
                        >
                          Cidade no Brasil
                        </label>
                        <select
                          id="prof-city"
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
                        O que você curte explorar
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {DYNAMIC_OPTIONS.slice(0, 4).map((dyn) => {
                          const active = selectedDynamics.includes(dyn);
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
                      <label
                        htmlFor="prof-bio"
                        className="block text-xs font-medium text-zinc-300 mb-1.5"
                      >
                        Bio direta (opcional)
                      </label>
                      <textarea
                        id="prof-bio"
                        rows={2}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Ex: Diretos ao ponto, curtimos química real e zero enrolação."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none resize-none"
                      />
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={discreetMode}
                          onChange={(e) => setDiscreetMode(e.target.checked)}
                          className="mt-0.5 accent-[#FF453A]"
                        />
                        <span>Ativar Modo Discreto (ocultar foto aberta até dar match)</span>
                      </label>

                      <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={acceptedCharter}
                          onChange={(e) => setAcceptedCharter(e.target.checked)}
                          className="mt-0.5 accent-[#FF453A]"
                        />
                        <span>
                          Confirmo ter 18+ anos e aceito a regra de conduta: respeito,
                          consentimento, não é não, e proibido vazar foto ou print de outro membro.
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>Entrar no feed agora</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {errorMsg && (
                  <p className="mt-4 text-xs text-[#FF6961] leading-relaxed" role="alert">
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-3">
                <PWAInstallButton variant="full" />
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Uso exclusivo para maiores de 18 anos no Brasil.{' '}
                  <a
                    href="#seguranca"
                    className="text-zinc-300 hover:text-white underline underline-offset-2"
                  >
                    Privacidade, discrição e LGPD
                  </a>{' '}
                  ativos desde o primeiro acesso.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Credibility Architecture (Spanish-Tech Precision) */}
      <section
        id="como-funciona"
        className="border-t border-white/[0.07] bg-[#0C0D12] py-16 md:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Tecnologia direta ao ponto para conexões adultas sem ruído.
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base mt-3">
              Inspirado no minimalismo de produto europeu: menos distrações, mais clareza sobre
              desejos, limites e reputação real.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
              <p className="font-mono-num text-xs text-[#FF453A]">01. Entrada imediata</p>
              <h3 className="font-display text-lg font-semibold text-white">
                Google ou Celular +55
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Sem formulários intermináveis. Entre em um clique com sua conta Google ou celular
                brasileiro e acesse o baralho da sua região em segundos.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
              <p className="font-mono-num text-xs text-[#FF453A]">02. Pegada Tinder a 3</p>
              <h3 className="font-display text-lg font-semibold text-white">
                Swipe fluido e intencional
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Arraste para curtir, passar ou enviar Conexão Prioritária para casais, singles e
                trisais com filtros por estado, raio e dinâmica desejada.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
              <p className="font-mono-num text-xs text-[#FF453A]">03. Liberdade com sigilo</p>
              <h3 className="font-display text-lg font-semibold text-white">
                Modo Discreto nativo
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Prefere privacidade total antes do match? Oculte fotos abertas até que haja
                interesse mútuo confirmado entre vocês.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy, Discretion & LGPD Manifesto */}
      <PrivacyTrustSection variant="landing" />

      {/* Brazil-Only Footer */}
      <footer
        id="brasil"
        className="border-t border-white/[0.07] py-10 text-xs text-zinc-500"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-white">Trisal Brasil</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Comunidade adulta consensual +18
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/sobre"
              onClick={(e) => {
                if (onOpenAbout) {
                  e.preventDefault();
                  onOpenAbout();
                }
              }}
              className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Sobre o Trisal Brasil
            </a>
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="No grupo do WhatsApp seu número pode ficar visível. Para sigilo total, use o chat do app."
              className="text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
            >
              Comunidade WhatsApp
            </a>
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Canal oficial no Telegram — seu número fica oculto."
              className="text-[#38BDF8] hover:text-sky-300 underline underline-offset-2"
            >
              Canal Telegram
            </a>
            <button
              type="button"
              onClick={() => setLegalTab('privacy')}
              className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Política de Privacidade (LGPD)
            </button>
            <button
              type="button"
              onClick={() => setLegalTab('terms')}
              className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Termos de Uso (18+)
            </button>
          </div>
          <p>
            São Paulo · Rio de Janeiro · Belo Horizonte · Florianópolis · Curitiba · Brasília ·
            Salvador
          </p>
        </div>
      </footer>

      <LegalModal
        isOpen={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />
    </main>
  );
};
