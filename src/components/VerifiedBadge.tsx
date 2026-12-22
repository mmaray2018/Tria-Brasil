import React from 'react';
import { BadgeCheck } from 'lucide-react';

interface VerifiedBadgeProps {
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  label = 'Verificado',
  size = 'sm',
  className = '',
}) => {
  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const textSize = size === 'md' ? 'text-xs' : 'text-[11px]';

  return (
    <span
      title="Identidade verificada por reconhecimento facial e aprovação humana Trisal Brasil"
      className={`inline-flex items-center gap-1 font-semibold text-[#38BDF8] whitespace-nowrap ${textSize} ${className}`}
    >
      <BadgeCheck className={`${iconSize} shrink-0 text-[#38BDF8]`} />
      {label ? <span>{label}</span> : null}
    </span>
  );
};
