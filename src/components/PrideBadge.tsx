import React from 'react';

interface PrideBadgeProps {
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

/**
 * Selo Orgulho discreto e opcional.
 * Só é renderizado quando a própria pessoa ativa a opção no perfil (padrão desligado).
 */
export const PrideBadge: React.FC<PrideBadgeProps> = ({
  size = 'sm',
  showLabel = false,
  className = '',
}) => {
  const dimensions = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';

  return (
    <span
      className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}
      title="Selo Orgulho"
      aria-label="Selo Orgulho"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`${dimensions} drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]`}
        aria-hidden="true"
      >
        <path
          d="M3 16.5a9 9 0 0 1 18 0"
          stroke="#E40303"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M5 16.5a7 7 0 0 1 14 0"
          stroke="#FF8C00"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M6.8 16.5a5.2 5.2 0 0 1 10.4 0"
          stroke="#FFED00"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M8.5 16.5a3.5 3.5 0 0 1 7 0"
          stroke="#008026"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M10.1 16.5a1.9 1.9 0 0 1 3.8 0"
          stroke="#24408E"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M11.6 16.5a0.4 0.4 0 0 1 0.8 0"
          stroke="#732982"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
      {showLabel && (
        <span className="text-[11px] font-medium text-zinc-200 leading-none">
          Orgulho
        </span>
      )}
    </span>
  );
};
