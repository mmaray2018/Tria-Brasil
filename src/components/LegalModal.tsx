import React, { useEffect, useState } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import { FOUNDER_EMAIL } from '../lib/supabase';

export type LegalTab = 'privacy' | 'terms';

interface LegalModalProps {
  isOpen: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
}) => {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Termos de Uso e Política de Privacidade"
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-[#12141A] border border-white/10 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'privacy'
                  ? 'bg-[#FF453A] text-white'
                  : 'bg-[#090A0D] text-zinc-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacidade (LGPD)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('terms')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'terms'
                  ? 'bg-[#FF453A] text-white'
                  : 'bg-[#090A0D] text-zinc-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Termos de Uso</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-9 h-9 rounded-lg bg-[#181B23] hover:bg-[#232836] text-zinc-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
          {tab === 'privacy' ? (
            <>
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-white">
                  Política de Privacidade — Trisal Brasil
                </h2>
                <p className="text-xs text-zinc-500">
                  Adequada à Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD) · Brasil
                </p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">1. Quais dados coletamos</h3>
                <p>
                  Coletamos apenas o necessário para operar a comunidade: dados de acesso (Google ou
                  SMS +55), informações do perfil que você escolhe preencher (apelido, idade, tipo
                  de perfil, cidade/UF, bio e preferências), fotos enviadas por você, interações
                  (swipes, matches, mensagens e avaliações) e registros técnicos mínimos de acesso
                  (país, estado, cidade e tipo de dispositivo — <strong>sem armazenar IP bruto</strong>).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">2. Como protegemos sua privacidade</h3>
                <p>
                  Seu e-mail e número de telefone <strong>não</strong> são exibidos em perfis
                  públicos. O acesso às suas conversas, pedidos e configurações é isolado por conta
                  no banco de dados. Selfies enviadas para verificação ficam em área privada e só
                  são acessadas pelo próprio titular e pela moderação responsável.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">3. Modo Discreto</h3>
                <p>
                  Quando ativado, sua foto de perfil permanece protegida na vitrine até que exista
                  match mútuo e desbloqueio voluntário na conversa.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">4. Seus direitos (LGPD)</h3>
                <p>
                  Você pode revisar, atualizar ou <strong>excluir definitivamente</strong> sua
                  conta e seus dados a qualquer momento direto em <strong>Meu Perfil → Excluir minha
                  conta e meus dados (LGPD)</strong>, sem burocracia. Não vendemos dados pessoais a
                  terceiros.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">5. Transparência sobre segurança</h3>
                <p>
                  Nenhum serviço conectado à internet garante risco absoluto. Trabalhamos com
                  tráfego criptografado (HTTPS), controles de acesso por conta, bloqueio automático
                  de comportamentos abusivos e minimização de dados.
                </p>
              </section>

              <section className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                <h3 className="font-semibold text-white">6. Canal de Privacidade e LGPD</h3>
                <p className="text-zinc-400">
                  Dúvidas ou solicitações relacionadas aos seus dados pessoais:{' '}
                  <strong className="text-zinc-200">{FOUNDER_EMAIL}</strong>.
                </p>
              </section>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-white">
                  Termos de Uso — Trisal Brasil
                </h2>
                <p className="text-xs text-zinc-500">
                  Comunidade adulta consensual · Exclusivo para maiores de 18 anos no Brasil
                </p>
              </div>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">1. Maioridade obrigatória (18+)</h3>
                <p>
                  O uso do Trisal Brasil é estritamente proibido para menores de 18 anos. Ao criar um
                  perfil, você declara ter capacidade civil plena e ser maior de idade segundo a
                  legislação brasileira.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">2. Consentimento e respeito</h3>
                <p>
                  Todas as interações devem ser voluntárias, respeitosas e consensuais. Assédio,
                  coerção, chantagem, compartilhamento de fotos íntimas sem autorização, extorsão ou
                  discurso de ódio resultam em bloqueio e exclusão imediata da conta.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">3. Proibições</h3>
                <p>
                  É proibido criar perfis falsos, se passar por terceiros, usar robôs/spam, publicar
                  conteúdo ilegal, oferecer serviços ilegais ou tentar manipular planos, créditos e
                  sistemas da plataforma.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">4. Fotos e verificação</h3>
                <p>
                  Você declara ter direitos sobre as imagens que enviar. Selfies enviadas para
                  verificação destinam-se exclusivamente a confirmar autenticidade e não são
                  exibidas publicamente.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-white">5. Segurança em encontros presenciais</h3>
                <p>
                  As avaliações da comunidade ajudam a aumentar a confiança, mas não substituem
                  cuidados pessoais. Sempre combine limites antes, prefira locais públicos no
                  primeiro encontro e avise alguém de confiança quando achar necessário.
                </p>
              </section>

              <section className="space-y-1.5 pt-2 border-t border-white/[0.08]">
                <h3 className="font-semibold text-white">6. Contato e denúncias</h3>
                <p className="text-zinc-400">
                  Canal oficial de suporte e denúncias:{' '}
                  <strong className="text-zinc-200">{FOUNDER_EMAIL}</strong>.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/[0.08] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[#181B23] hover:bg-[#232836] text-white text-xs font-semibold cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
