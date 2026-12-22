import React, { useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  QrCode,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { BETA_FREE_MODE } from '../config';
import {
  BillingCycle,
  BoostOrder,
  OrderRecord,
  PaymentMethod,
  PlanTier,
  SubscriptionOrder,
  UserSession,
} from '../types';

interface PlansViewProps {
  session: UserSession;
  orders: OrderRecord[];
  onCreateOrder: (order: OrderRecord) => void;
}

interface PendingSelection {
  kind: 'subscription' | 'boost';
  planTier?: PlanTier;
  billingCycle?: BillingCycle;
  itemType?: BoostOrder['itemType'];
  quantity?: number;
  label: string;
  amountBrl: number;
}

const CYCLE_META: Record<
  BillingCycle,
  { label: string; months: number; discountLabel: string }
> = {
  monthly: { label: 'Mensal', months: 1, discountLabel: '' },
  quarterly: { label: 'Trimestral', months: 3, discountLabel: '-20%' },
  yearly: { label: 'Anual', months: 12, discountLabel: '-35%' },
};

const PLAN_MONTHLY_PRICE: Record<'plus' | 'black', Record<BillingCycle, number>> = {
  plus: {
    monthly: 34.9,
    quarterly: 27.9,
    yearly: 22.9,
  },
  black: {
    monthly: 59.9,
    quarterly: 47.9,
    yearly: 38.9,
  },
};

const BOOST_PACKAGES: {
  itemType: BoostOrder['itemType'];
  title: string;
  subtitle: string;
  quantity: number;
  priceBrl: number;
}[] = [
  {
    itemType: 'priority_pack',
    title: '5 Conexões Prioritárias',
    subtitle: 'Seu perfil aparece em destaque no topo de casais, singles ou trisais desejados.',
    quantity: 5,
    priceBrl: 19.9,
  },
  {
    itemType: 'local_boost',
    title: 'Destaque Local 24h',
    subtitle: 'Mais alcance na sua cidade e DDD durante 24 horas seguidas.',
    quantity: 1,
    priceBrl: 24.9,
  },
  {
    itemType: 'verification_fast_track',
    title: 'Verificação Prioritária',
    subtitle: 'Fila rápida para análise de selfie e confirmação de credibilidade.',
    quantity: 1,
    priceBrl: 14.9,
  },
];

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const PlansView: React.FC<PlansViewProps> = ({
  session,
  orders,
  onCreateOrder,
}) => {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [pending, setPending] = useState<PendingSelection | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const currentTier = session.planTier ?? 'free';

  const openSubscriptionCheckout = (tier: 'plus' | 'black') => {
    const monthlyEquiv = PLAN_MONTHLY_PRICE[tier][cycle];
    const total = Number((monthlyEquiv * CYCLE_META[cycle].months).toFixed(2));
    setCreatedOrder(null);
    setPaymentMethod('pix');
    setPending({
      kind: 'subscription',
      planTier: tier,
      billingCycle: cycle,
      label: `${tier === 'plus' ? 'Trisal Plus' : 'Trisal Black'} · ${CYCLE_META[cycle].label}`,
      amountBrl: total,
    });
  };

  const openBoostCheckout = (pkg: (typeof BOOST_PACKAGES)[number]) => {
    setCreatedOrder(null);
    setPaymentMethod('pix');
    setPending({
      kind: 'boost',
      itemType: pkg.itemType,
      quantity: pkg.quantity,
      label: pkg.title,
      amountBrl: pkg.priceBrl,
    });
  };

  const handleConfirmOrder = () => {
    if (!pending) return;
    const extRef = `TRIA-${Date.now().toString(36).toUpperCase()}`;
    const order: OrderRecord =
      pending.kind === 'subscription'
        ? ({
            id: `sub_${Date.now()}`,
            profileId: session.id,
            kind: 'subscription',
            planTier: pending.planTier ?? 'plus',
            billingCycle: pending.billingCycle ?? 'monthly',
            label: pending.label,
            amountBrl: pending.amountBrl,
            paymentMethod,
            status: 'pending_payment',
            externalReference: extRef,
            createdAt: new Date().toISOString(),
          } satisfies SubscriptionOrder)
        : ({
            id: `ord_${Date.now()}`,
            profileId: session.id,
            kind: 'boost',
            itemType: pending.itemType ?? 'priority_pack',
            quantity: pending.quantity ?? 1,
            label: pending.label,
            amountBrl: pending.amountBrl,
            paymentMethod,
            status: 'pending_payment',
            externalReference: extRef,
            createdAt: new Date().toISOString(),
          } satisfies BoostOrder);

    onCreateOrder(order);
    setCreatedOrder(order);
  };

  const handleCopyRef = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  if (BETA_FREE_MODE) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-12 space-y-8">
        <div className="space-y-3 text-center max-w-2xl mx-auto">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8]">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Acesso antecipado no Brasil</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Trisal Brasil em modo Beta Gratuito
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            Todos os recursos estão liberados sem custo para quem entrar nesta fase inicial. Sem
            mensalidade, sem cartão e sem cobranças escondidas.
          </p>
        </div>

        <article className="p-6 sm:p-8 rounded-2xl bg-[#12141A] border border-[#38BDF8]/30 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Tudo liberado no Beta</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Seu perfil já conta com acesso completo enquanto crescemos a comunidade.
              </p>
            </div>
            <span className="font-display text-lg font-bold text-emerald-400">Gratuito</span>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm text-zinc-200">
            {[
              'Descoberta, matches e chat pós-match liberados',
              'Modo Discreto com foto protegida até o match',
              'Verificação facial ao vivo com prova de vida',
              'Selo azul Verificado (aprovação automática ou revisão humana)',
              'Avaliações de segurança e bloqueio rápido',
              'Exclusão direta dos seus dados (LGPD)',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="p-4 rounded-xl bg-[#090A0D] border border-white/[0.07] text-xs text-zinc-300 leading-relaxed flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Quando os planos opcionais forem lançados no futuro, avisaremos com antecedência
              dentro do app — e os recursos de segurança, verificação, denúncias e exclusão de
              conta continuarão sempre gratuitos.
            </span>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-10 space-y-12">
      {/* Heading + Billing Cycle Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-zinc-400">
            Segurança, denúncias e avaliações continuam sempre gratuitos
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Planos Trisal e recursos avulsos via Pix
          </h1>
          <p className="text-sm sm:text-base text-zinc-400">
            Escolha recorrência com desconto ou compre créditos avulsos sem assinatura.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#12141A] border border-white/10 rounded-xl self-start md:self-auto">
          {(['monthly', 'quarterly', 'yearly'] as BillingCycle[]).map((key) => {
            const active = cycle === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCycle(key)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#1E222E] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {CYCLE_META[key].label}
                {CYCLE_META[key].discountLabel ? ` ${CYCLE_META[key].discountLabel}` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Subscription Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {/* Free Tier */}
        <article className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Essencial</h2>
              <p className="text-xs text-zinc-400 mt-1">Credibilidade e uso base sem custo.</p>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-num text-3xl font-bold text-white">R$ 0</span>
              <span className="text-xs text-zinc-400">/ sempre</span>
            </div>

            <ul className="space-y-2.5 text-sm text-zinc-300">
              {[
                'Cadastro direto com Google ou +55',
                'Baralho, matches e chat pós-match',
                'Modo Discreto de foto aberta',
                'Avaliações de segurança e bloqueio',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2">
            <span className="block w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#181B23] border border-white/10 text-zinc-400 text-sm font-medium text-center">
              {currentTier === 'free' ? 'Seu plano atual' : 'Incluído em todos'}
            </span>
          </div>
        </article>

        {/* Trisal Plus */}
        <article className="p-6 rounded-2xl bg-[#151821] border border-[#FF453A]/60 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#FF453A]">Mais escolhido</p>
              <h2 className="font-display text-xl font-bold text-white mt-0.5">Trisal Plus</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Mais controle, sigilo total e quem curtiu você.
              </p>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-3xl font-bold text-white">
                  {formatBRL(PLAN_MONTHLY_PRICE.plus[cycle])}
                </span>
                <span className="text-xs text-zinc-400">/ mês</span>
              </div>
              {cycle !== 'monthly' && (
                <p className="font-mono-num text-[11px] text-zinc-400 mt-1">
                  Cobrança única de{' '}
                  {formatBRL(PLAN_MONTHLY_PRICE.plus[cycle] * CYCLE_META[cycle].months)} (
                  {CYCLE_META[cycle].months} meses)
                </p>
              )}
            </div>

            <ul className="space-y-2.5 text-sm text-zinc-200">
              {[
                'Ver quem já curtiu seu perfil antes do match',
                'Modo Discreto Invisível (só quem você curtir te vê)',
                'Filtros avançados por dinâmica e desejo',
                'Desfazer swipes ilimitado',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#FF453A] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => openSubscriptionCheckout('plus')}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Assinar Trisal Plus
          </button>
        </article>

        {/* Trisal Black */}
        <article className="p-6 rounded-2xl bg-[#12141A] border border-white/10 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Trisal Black</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Prioridade máxima em capitais e eventos privados.
              </p>
            </div>

            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-3xl font-bold text-white">
                  {formatBRL(PLAN_MONTHLY_PRICE.black[cycle])}
                </span>
                <span className="text-xs text-zinc-400">/ mês</span>
              </div>
              {cycle !== 'monthly' && (
                <p className="font-mono-num text-[11px] text-zinc-400 mt-1">
                  Cobrança única de{' '}
                  {formatBRL(PLAN_MONTHLY_PRICE.black[cycle] * CYCLE_META[cycle].months)} (
                  {CYCLE_META[cycle].months} meses)
                </p>
              )}
            </div>

            <ul className="space-y-2.5 text-sm text-zinc-300">
              {[
                'Tudo incluído no Trisal Plus',
                '5 Conexões Prioritárias todos os meses',
                '2 Destaques Locais de 24h por mês',
                'Verificação prioritária e convites fechados',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => openSubscriptionCheckout('black')}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-[#090A0D] text-sm font-semibold transition-colors cursor-pointer"
          >
            Assinar Trisal Black
          </button>
        </article>
      </div>

      {/* One-Time Pix Microtransactions */}
      <div className="space-y-5 pt-4 border-t border-white/[0.08]">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Créditos avulsos via Pix
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Sem mensalidade. Ideal para impulsionar seu perfil em uma noite específica.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BOOST_PACKAGES.map((pkg) => (
            <div
              key={pkg.itemType}
              className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-white">
                    {pkg.title}
                  </span>
                  <Zap className="w-4 h-4 text-[#FF453A] shrink-0" />
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{pkg.subtitle}</p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                <span className="font-mono-num text-lg font-bold text-white">
                  {formatBRL(pkg.priceBrl)}
                </span>
                <button
                  type="button"
                  onClick={() => openBoostCheckout(pkg)}
                  className="min-h-[40px] px-4 py-1.5 rounded-lg bg-[#1A1E28] hover:bg-[#232836] border border-white/10 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Comprar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Order History */}
      {orders.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-white/[0.08]">
          <h2 className="font-display text-lg font-bold text-white">
            Histórico de pedidos ({orders.length})
          </h2>
          <div className="divide-y divide-white/[0.06] rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
            {orders.map((order) => (
              <div
                key={order.id}
                className="px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm"
              >
                <div>
                  <p className="font-semibold text-white">{order.label}</p>
                  <p className="font-mono-num text-[11px] text-zinc-400 mt-0.5">
                    Ref: {order.externalReference} · {order.paymentMethod === 'pix' ? 'Pix' : 'Cartão'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono-num font-bold text-white">
                    {formatBRL(order.amountBrl)}
                  </p>
                  <p className="text-[11px] text-amber-300 mt-0.5">
                    {order.status === 'pending_payment'
                      ? 'Aguardando pagamento'
                      : order.status === 'active'
                        ? 'Ativo'
                        : 'Cancelado'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <div className="w-full sm:max-w-md bg-[#12141A] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <h3 id="checkout-modal-title" className="font-display text-base font-bold text-white">
                Finalizar pedido
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPending(null);
                  setCreatedOrder(null);
                }}
                aria-label="Fechar checkout"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-xl bg-[#090A0D] border border-white/[0.08] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-zinc-400">Item selecionado</p>
                  <p className="font-display text-sm font-bold text-white mt-0.5">
                    {pending.label}
                  </p>
                </div>
                <span className="font-mono-num text-xl font-bold text-white">
                  {formatBRL(pending.amountBrl)}
                </span>
              </div>

              {!createdOrder ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('pix')}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'pix'
                          ? 'bg-[#FF453A]/15 border-[#FF453A] text-white'
                          : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <QrCode className="w-4 h-4 text-[#FF453A]" />
                      <span>Pix</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'card'
                          ? 'bg-[#FF453A]/15 border-[#FF453A] text-white'
                          : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-[#FF453A]" />
                      <span>Cartão</span>
                    </button>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      Seu pedido fica registrado com status pendente até a confirmação do
                      pagamento. Segurança, denúncias e avaliações seguem sempre gratuitos.
                    </span>
                  </p>

                  <button
                    type="button"
                    onClick={handleConfirmOrder}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Gerar pedido {paymentMethod === 'pix' ? 'Pix' : 'no cartão'}
                  </button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/25 space-y-2 text-xs text-emerald-200">
                    <p className="font-semibold text-white">Pedido registrado com sucesso</p>
                    <p>
                      Referência:{' '}
                      <strong className="font-mono-num text-white">
                        {createdOrder.externalReference}
                      </strong>
                    </p>
                    <p className="text-zinc-300">
                      Guarde esta referência no seu histórico. Assim que o pagamento for
                      confirmado, seu plano ou crédito será ativado automaticamente na conta.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyRef(createdOrder.externalReference)}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#191C24] hover:bg-[#222631] border border-white/10 text-zinc-100 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{copiedRef ? 'Referência copiada' : 'Copiar referência'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPending(null);
                        setCreatedOrder(null);
                      }}
                      className="min-h-[44px] px-5 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-semibold cursor-pointer"
                    >
                      Concluir
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
