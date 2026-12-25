import React from 'react';
import { Crown } from 'lucide-react';
import { isFounderVipActive, FounderVipLike } from '../lib/founderVip';

interface FounderVipBadgeProps {
  record?: FounderVipLike | null;
  isActive?: boolean;
  vipNumber?: number | null;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  showNumber?: boolean;
  className?: string;
}

/**
 * Selo dourado discreto de VIP Fundador (Primeiros 100).
 * Aparece somente quando o passaporte está ativo e dentro da validade.
 */
export const FounderVipBadge: React.FC<FounderVipBadgeProps> = ({
  record,
  isActive,
  vipNumber,
  size = 'sm',
  showLabel = true,
  showNumber = false,
  className = '',
}) => {
  const active = record !== undefined ? isFounderVipActive(record) : Boolean(isActive);
  if (!active) return null;

  const num = record?.founderVipNumber ?? vipNumber ?? null;
  const labelText = showNumber && num ? `VIP #${num}` : 'VIP';
  const titleText = num
    ? `Passaporte VIP Fundador #${num} de 100 (1 ano grátis)`
    : 'Passaporte VIP Fundador (Primeiros 100)';

  const sizeClass =
    size === 'md'
      ? 'px-2 py-0.5 text-[11px] gap-1'
      : 'px-1.5 py-0.5 text-[10px] gap-0.5';
  const iconClass = size === 'md' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  return (
    <span
      title={titleText}
      aria-label={titleText}
      className={`inline-flex items-center rounded-md bg-gradient-to-r from-amber-500/25 via-yellow-400/25 to-amber-500/25 border border-amber-400/50 text-amber-200 font-bold tracking-wide leading-none whitespace-nowrap shadow-sm ${sizeClass} ${className}`}
    >
      <Crown className={`${iconClass} text-amber-300 fill-amber-300/30 shrink-0`} aria-hidden="true" />
      {showLabel && <span>{labelText}</span>}
    </span>
  );
};
