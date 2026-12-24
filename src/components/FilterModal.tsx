import React from 'react';
import { X } from 'lucide-react';
import { DiscoveryFilters, ProfileType } from '../types';
import { INCLUSION_STATEMENT } from '../lib/inclusion';

interface FilterModalProps {
  isOpen: boolean;
  filters: DiscoveryFilters;
  onChange: (next: DiscoveryFilters) => void;
  onReset: () => void;
  onClose: () => void;
}

const BRAZIL_STATES = [
  { code: 'ALL', label: 'Todo o Brasil' },
  { code: 'SP', label: 'São Paulo (SP)' },
  { code: 'RJ', label: 'Rio de Janeiro (RJ)' },
  { code: 'MG', label: 'Minas Gerais (MG)' },
  { code: 'SC', label: 'Santa Catarina (SC)' },
  { code: 'PR', label: 'Paraná (PR)' },
  { code: 'DF', label: 'Distrito Federal (DF)' },
  { code: 'BA', label: 'Bahia (BA)' },
  { code: 'RS', label: 'Rio Grande do Sul (RS)' },
];

const PROFILE_TYPE_OPTIONS: ProfileType[] = [
  'Casal H+M',
  'Mulher Single',
  'Homem Single',
  'Casal M+M',
  'Casal H+H',
  'Pessoa Não-Binária',
  'Trisal',
];

export const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  filters,
  onChange,
  onReset,
  onClose,
}) => {
  if (!isOpen) return null;

  const toggleType = (type: ProfileType) => {
    const exists = filters.profileTypes.includes(type);
    const nextTypes = exists
      ? filters.profileTypes.filter((t) => t !== type)
      : [...filters.profileTypes, type];
    onChange({ ...filters, profileTypes: nextTypes });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-[#12141A] border border-white/10 rounded-t-3xl sm:rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <h2 id="filter-modal-title" className="font-display text-lg font-bold text-white">
            Filtros de busca no Brasil
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar filtros"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* State */}
          <div>
            <label
              htmlFor="filter-state"
              className="block text-xs font-medium text-zinc-300 mb-2"
            >
              Estado / Região
            </label>
            <select
              id="filter-state"
              value={filters.state}
              onChange={(e) => onChange({ ...filters, state: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 text-white text-sm focus:border-[#FF453A] focus:outline-none"
            >
              {BRAZIL_STATES.map((st) => (
                <option key={st.code} value={st.code} className="bg-[#12141A]">
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          {/* Profile Types */}
          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">
              Quem você quer ver no baralho
            </span>
            <div className="flex flex-wrap gap-2">
              {PROFILE_TYPE_OPTIONS.map((type) => {
                const active = filters.profileTypes.includes(type);
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleType(type)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF453A]/15 border-[#FF453A] text-white'
                        : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1.5">
              Nenhum selecionado mostra todos os perfis consensuais. Ninguém é escondido automaticamente.
            </p>
            <p className="text-[11px] text-zinc-300 mt-2.5 pt-2.5 border-t border-white/[0.06]">
              {INCLUSION_STATEMENT}
            </p>
          </div>

          {/* Max Distance */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-zinc-300">Raio máximo</span>
              <span className="font-mono-num text-white font-semibold">
                {filters.maxDistanceKm >= 200 ? 'Brasil inteiro' : `${filters.maxDistanceKm} km`}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={200}
              step={5}
              value={filters.maxDistanceKm}
              onChange={(e) =>
                onChange({ ...filters, maxDistanceKm: Number(e.target.value) })
              }
              className="w-full accent-[#FF453A] cursor-pointer"
            />
          </div>

          {/* Minimum Safety Score */}
          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">
              Nota mínima de confiança e segurança
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[0, 4.0, 4.5, 4.8].map((score) => {
                const active = filters.minRating === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => onChange({ ...filters, minRating: score })}
                    className={`min-h-[44px] px-2 py-2 rounded-lg text-xs font-mono-num font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FF453A]/15 border-[#FF453A] text-white'
                        : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {score === 0 ? 'Todas' : `${score.toFixed(1)}+`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verified Only */}
          <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[#090A0D] border border-white/10 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Somente perfis verificados</p>
              <p className="text-xs text-zinc-400">
                Somente perfis com Selo Azul: verificação facial ao vivo com prova de vida, sem pedir RG/CNH.
              </p>
            </div>
            <input
              type="checkbox"
              checked={filters.onlyVerified}
              onChange={(e) => onChange({ ...filters, onlyVerified: e.target.checked })}
              className="w-5 h-5 accent-[#FF453A]"
            />
          </label>
        </div>

        <div className="px-6 py-4 border-t border-white/[0.08] flex items-center justify-between gap-3 bg-[#0E1015]">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            Limpar filtros
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Aplicar filtros
          </button>
        </div>
      </div>
    </div>
  );
};
