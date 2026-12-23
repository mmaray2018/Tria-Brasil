import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Globe,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { GpsErrorKind, LocalGpsRecord } from '../lib/geo';

interface LocationGateProps {
  mode: 'required' | 'outside_brazil';
  currentRecord: LocalGpsRecord | null;
  onRequestLocation: () => Promise<{
    ok: boolean;
    errorKind: GpsErrorKind;
    errorMessage?: string;
  }>;
  onLogout: () => void;
}

export const LocationGate: React.FC<LocationGateProps> = ({
  mode,
  currentRecord,
  onRequestLocation,
  onLogout,
}) => {
  const [busy, setBusy] = useState(false);
  const [errorKind, setErrorKind] = useState<GpsErrorKind>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const handleActivate = async () => {
    setBusy(true);
    setErrorMessage(null);
    setErrorKind(null);
    try {
      const res = await onRequestLocation();
      if (!res.ok) {
        setErrorKind(res.errorKind);
        setErrorMessage(res.errorMessage ?? 'Não foi possível ativar sua localização.');
      }
    } finally {
      setBusy(false);
    }
  };

  const isOutside = mode === 'outside_brazil';

  return (
    <section className="max-w-lg mx-auto px-4 py-12 sm:py-20">
      <div className="p-6 sm:p-8 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-6 text-center shadow-xl shadow-black/40">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto border ${
            isOutside
              ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
              : 'bg-[#FD297B]/15 border-[#FF5864]/35 text-[#FF655B]'
          }`}
        >
          {isOutside ? <Globe className="w-8 h-8" /> : <MapPin className="w-8 h-8" />}
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            {isOutside
              ? 'Localização detectada fora do Brasil'
              : 'Ative sua localização para continuar'}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {isOutside
              ? 'Para proteger a comunidade contra perfis falsos, o acesso ao Trisal Brasil exige localização ativa dentro do Brasil. Se você estiver usando VPN, desligue e tente novamente.'
              : 'Assim como nos principais apps de relacionamento, o Trisal Brasil exige localização ativa no celular ou no PC para confirmar sua região e aumentar a segurança de todo mundo.'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#0D0F15] border border-white/[0.08] text-left space-y-2 text-xs text-zinc-300">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Privacidade garantida (LGPD):</strong> seu endereço
              exato nunca é exibido nem salvo — usamos apenas a região aproximada (~5 km) para
              confirmar distância e estado.
            </span>
          </div>
          {isOutside && currentRecord?.updatedAt && (
            <p className="text-[11px] text-amber-200/80 pl-6">
              Última verificação detectada fora do território brasileiro.
            </p>
          )}
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-left space-y-2 text-xs text-rose-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
            {errorKind === 'denied' && (
              <p className="text-[11px] text-zinc-300 pl-6 leading-relaxed">
                <strong>No PC (Chrome/Edge):</strong> clique no ícone de cadeado ou ajustes ao
                lado do endereço do site → <em>Localização</em> → escolha <em>Permitir</em> e
                atualize a página. <strong>No celular:</strong> abra Configurações → Privacidade →
                Localização e libere para o navegador/app.
              </p>
            )}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleActivate()}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl tria-gradient text-white text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verificando localização…</span>
              </>
            ) : isOutside ? (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Verificar localização novamente</span>
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4" />
                <span>Ativar localização agora</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setInfoOpen((prev) => !prev)}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <span>Como usamos sua localização?</span>
            <ChevronDown
              className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                infoOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {infoOpen && (
            <div className="p-4 rounded-xl bg-[#0D0F15] border border-white/[0.08] text-left space-y-2 text-xs text-zinc-300 leading-relaxed">
              <p>
                <strong className="text-white">• Região aproximada (~5 km):</strong> arredondamos
                sua posição antes de salvar para que seu endereço exato nunca fique exposto.
              </p>
              <p>
                <strong className="text-white">• Zero venda de dados:</strong> não temos parceiros
                de propaganda nem compartilhamos sua localização com anunciantes.
              </p>
              <p>
                <strong className="text-white">• Mais segurança no Brasil:</strong> confirma que a
                pessoa está realmente no país e ajuda a evitar perfis falsos.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-transparent hover:bg-white/5 text-xs font-medium text-zinc-400 hover:text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair da conta</span>
          </button>
        </div>
      </div>
    </section>
  );
};
