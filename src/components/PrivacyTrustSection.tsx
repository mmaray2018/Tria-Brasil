import React from 'react';
import {
  CheckCircle2,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';

interface PrivacyTrustSectionProps {
  variant?: 'landing' | 'compact';
}

const PRIVACY_PILLARS = [
  {
    icon: KeyRound,
    title: 'Acesso discreto sem senha própria',
    description:
      'Entrada em 1 clique via Google ou celular +55. O Trisal Brasil não cria nem armazena senhas em texto para o seu perfil.',
  },
  {
    icon: EyeOff,
    title: 'E-mail e celular fora da vitrine',
    description:
      'Outros membros nunca veem seu e-mail privado ou número de telefone. Apenas os dados que você escolhe exibir ficam públicos.',
  },
  {
    icon: Lock,
    title: 'Modo Discreto e dados isolados',
    description:
      'Fotos podem ficar desfocadas até o match mútuo. No banco de dados, cada conta só acessa as próprias conversas, swipes e pedidos.',
  },
  {
    icon: Trash2,
    title: 'Exclusão real quando você quiser',
    description:
      'Direito de eliminação pela LGPD: remova seu perfil, swipes, matches e histórico direto em Meu Perfil, sem burocracia.',
  },
];

const SAFETY_STANDARDS = [
  {
    icon: ShieldCheck,
    title: 'Consentimento & Limites',
    description:
      'Avaliações pós-encontro mostram quem respeita os acordos combinados antes e durante o encontro.',
  },
  {
    icon: UserCheck,
    title: 'Fidelidade às Fotos',
    description:
      'Selo Azul com verificação facial ao vivo e prova de vida (sem pedir RG/CNH e sem guardar a selfie após aprovação), junto ao retorno da comunidade.',
  },
  {
    icon: CheckCircle2,
    title: 'Bloqueio e Denúncia Rápida',
    description:
      'Qualquer desrespeito permite bloquear imediatamente e retirar o perfil do seu círculo.',
  },
];

export const PrivacyTrustSection: React.FC<PrivacyTrustSectionProps> = ({
  variant = 'landing',
}) => {
  if (variant === 'compact') {
    return (
      <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#FF453A]">Central de Privacidade & LGPD</p>
          <h3 className="font-display text-base font-bold text-white">
            Discrição real. Seus dados continuam sendo seus.
          </h3>
        </div>

        <div className="space-y-3 pt-1">
          {PRIVACY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="flex items-start gap-3 text-xs">
                <Icon className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">{pillar.title}</p>
                  <p className="text-zinc-400 leading-relaxed mt-0.5">{pillar.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="pt-3 border-t border-white/[0.07] text-[11px] text-zinc-500 leading-relaxed">
          Transparência: nenhum aplicativo na internet garante risco zero. Nossa proteção real
          consiste em coletar apenas o necessário, isolar o acesso por usuário e permitir a
          exclusão dos seus dados logo abaixo.
        </p>
      </div>
    );
  }

  return (
    <section
      id="seguranca"
      className="border-t border-white/[0.07] bg-[#090A0D] py-16 md:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Editorial Privacy Manifesto */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold text-[#FF453A] tracking-wide">
              Privacidade & Segurança (LGPD)
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.1] text-balance">
              Discrição real. Pessoas reais. Zero exposição.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Privacidade não é recurso pago: é a regra do Trisal Brasil. Sem promessas exageradas —
              mostramos exatamente o que protege sua identidade e o que você controla desde o
              primeiro acesso.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PRIVACY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2.5"
                >
                  <div className="flex items-center gap-2.5 text-white text-sm font-semibold">
                    <Icon className="w-4 h-4 text-[#FF453A] shrink-0" />
                    <span>{pillar.title}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Community Standards + Transparency Bar */}
        <div className="pt-10 border-t border-white/[0.07] grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAFETY_STANDARDS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="p-5 rounded-2xl bg-[#101218] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-400">
          <p className="leading-relaxed max-w-3xl">
            <strong className="text-zinc-200">Compromisso de transparência:</strong> nenhum serviço
            online promete imunidade absoluta. Por isso, guardamos o mínimo de dados, mantemos
            tráfego criptografado (HTTPS), não expomos seu e-mail a outros membros e oferecemos
            exclusão direta de conta pela LGPD.
          </p>
          <span className="font-mono-num text-[11px] text-zinc-500 whitespace-nowrap shrink-0">
            18+ · Brasil · LGPD
          </span>
        </div>
      </div>
    </section>
  );
};
