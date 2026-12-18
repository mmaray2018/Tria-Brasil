import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BRAZIL_CITIES, DYNAMIC_OPTIONS, HERO_IMAGE_URL } from '../data/brazilData';
import { AuthMethod, ProfileType, UserSession } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthEntryProps {
  onCompleteLogin: (session: UserSession) => void;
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

export const AuthEntry: React.FC<AuthEntryProps> = ({ onCompleteLogin }) => {
  const [authMethod, setAuthMethod] = useState<AuthMethod>('phone');
  const [step, setStep] = useState<'credentials' | 'otp' | 'profile'>('credentials');

  // Phone flow
  const [phoneInput, setPhoneInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('482910');

  // Google flow
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');

  // Quick profile setup
  const [profileName, setProfileName] = useState('');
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

  const selectedCity = BRAZIL_CITIES[cityIndex] || BRAZIL_CITIES[0];

  const handlePhoneSubmit = (e: React.FormEvent) => {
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
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpInput('');
    setStep('otp');
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (otpInput.trim() !== generatedOtp) {
      setErrorMsg('Código incorreto. Confira os 6 dígitos enviados.');
      return;
    }
    setStep('profile');
  };

  const handleGoogleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanEmail = googleEmail.trim() || 'contato@triabrasil.com.br';
    if (!cleanEmail.includes('@')) {
      setErrorMsg('Digite um e-mail Google válido.');
      return;
    }
    if (!profileName.trim()) {
      setProfileName(googleName.trim() || cleanEmail.split('@')[0]);
    }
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
    const session: UserSession = {
      id: `user_${Date.now()}`,
      name: profileName.trim(),
      ages: ages.trim() || '28',
      authMethod,
      email: authMethod === 'google' ? googleEmail.trim() || 'conta.google@gmail.com' : undefined,
      phone: authMethod === 'phone' ? `+55 ${formatBrazilPhone(cleanDigits)}` : undefined,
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
      verifiedSelfie: true,
      verifiedAge18: true,
      onlySameState: false,
      requireVerifiedChat: true,
      createdAt: new Date().toISOString(),
    };
    onCompleteLogin(session);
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
                sexual total, conversa direta e confiança real através de verificação por DDD +55,
                selfie e avaliações pós-encontro.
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
                    <p className="font-display text-2xl font-bold text-white">TRÍA Brasil</p>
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
                <div className="font-mono-num text-xs text-zinc-200 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                  98,4% perfis verificados +55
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
                    <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                      Entrada direta
                    </h2>
                    <p className="text-sm text-zinc-400 mt-1">
                      {step === 'credentials' && 'Entre em segundos com celular brasileiro ou Google.'}
                      {step === 'otp' && 'Confirme o código SMS para validar seu DDD +55.'}
                      {step === 'profile' && 'Defina quem você é e o que busca com liberdade.'}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs text-zinc-400">
                    {step === 'credentials' ? '01 / 02' : step === 'otp' ? 'SMS' : '02 / 02'}
                  </span>
                </div>

                {step === 'credentials' && (
                  <>
                    {/* Segmented Switcher */}
                    <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0C10] border border-white/[0.07] rounded-xl mb-6">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMethod('phone');
                          setErrorMsg('');
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                          authMethod === 'phone'
                            ? 'bg-[#1C2029] text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Phone className="w-4 h-4 text-[#FF453A]" />
                        <span>Celular +55</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMethod('google');
                          setErrorMsg('');
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                          authMethod === 'google'
                            ? 'bg-[#1C2029] text-white'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#EA4335"
                            d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
                          />
                        </svg>
                        <span>Google</span>
                      </button>
                    </div>

                    {authMethod === 'phone' ? (
                      <form onSubmit={handlePhoneSubmit} className="space-y-4">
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

                        <button
                          type="submit"
                          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>Receber código por SMS</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleGoogleConnect} className="space-y-4">
                        <div>
                          <label
                            htmlFor="google-email"
                            className="block text-xs font-medium text-zinc-300 mb-2"
                          >
                            E-mail da conta Google
                          </label>
                          <input
                            id="google-email"
                            type="email"
                            value={googleEmail}
                            onChange={(e) => setGoogleEmail(e.target.value)}
                            placeholder="seunome@gmail.com"
                            className="w-full px-3.5 py-3 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white placeholder-zinc-600 text-sm focus:outline-none transition-colors"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="google-name"
                            className="block text-xs font-medium text-zinc-300 mb-2"
                          >
                            Nome ou apelido do casal / single
                          </label>
                          <input
                            id="google-name"
                            type="text"
                            value={googleName}
                            onChange={(e) => setGoogleName(e.target.value)}
                            placeholder="Ex: Ana & Lucas ou Marina"
                            className="w-full px-3.5 py-3 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white placeholder-zinc-600 text-sm focus:outline-none transition-colors"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-zinc-200 text-[#090A0D] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="#EA4335"
                              d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-2H12z"
                            />
                          </svg>
                          <span>Continuar com Google</span>
                        </button>
                      </form>
                    )}
                  </>
                )}

                {step === 'otp' && (
                  <form onSubmit={handleOtpSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-[#181B23] border border-white/10 text-xs text-zinc-300 flex items-center justify-between gap-3">
                      <span>
                        Código enviado para <strong className="text-white">+55 {phoneInput}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOtpInput(generatedOtp)}
                        className="font-mono-num text-[#FF453A] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Usar {generatedOtp}
                      </button>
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
                        className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>Confirmar celular</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}

                {step === 'profile' && (
                  <form onSubmit={handleProfileSubmit} className="space-y-4">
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
                        Bio direta (desejos e estilo)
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
                          Confirmo ter 18+ anos e aceito o Pacto de Consentimento, Respeito e
                          Sigilo do TRÍA Brasil.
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
                  <p className="mt-3 text-xs text-[#FF6961]" role="alert">
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-white/[0.08] space-y-3">
                <PWAInstallButton variant="full" />
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Uso exclusivo para maiores de 18 anos em todo o território brasileiro.
                  Privacidade, sigilo e controle de visibilidade ativos desde o primeiro acesso.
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
                Sem formulários intermináveis. Valide seu DDD brasileiro ou conta Google e acesse
                o baralho de perfis da sua região em menos de um minuto.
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

      {/* Safety & Reviews Proof Section */}
      <section id="seguranca" className="border-t border-white/[0.07] py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                Avaliações que trazem segurança real antes de marcar.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Cada perfil carrega um histórico verificável de quem já conversou ou saiu.
                Transparência total para eliminar perfis falsos, falta de respeito ou quebras de
                sigilo.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Consentimento & Limites</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Nota dada por matches reais avaliando respeito aos acordos combinados antes e
                  durante o encontro.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                  <UserCheck className="w-4 h-4" />
                  <span>Fidelidade às Fotos</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Confirmação da comunidade de que as pessoas presentes correspondem às fotos
                  verificadas por selfie.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                  <EyeOff className="w-4 h-4" />
                  <span>Discrição & Sigilo</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Avaliação específica sobre preservação de identidade, zero registros não
                  autorizados e postura madura.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                  <Lock className="w-4 h-4" />
                  <span>Bloqueio e Denúncia Instantânea</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Qualquer comportamento inadequado remove o perfil imediatamente do seu círculo e
                  impacta o índice de confiança.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Brazil-Only Footer */}
      <footer
        id="brasil"
        className="border-t border-white/[0.07] py-10 text-xs text-zinc-500"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-white">TRÍA Brasil</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Comunidade adulta consensual +18
            </span>
          </div>
          <p>
            São Paulo · Rio de Janeiro · Belo Horizonte · Florianópolis · Curitiba · Brasília ·
            Salvador
          </p>
        </div>
      </footer>
    </main>
  );
};
