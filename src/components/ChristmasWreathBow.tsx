import React, { useEffect, useId, useState } from 'react';
import { DISGUISE_EVENT_NAME, isDisguiseActive } from '../lib/appDisguise';

export type ChristmasWreathSize = 'xs' | 'sm' | 'md' | 'lg';

interface ChristmasWreathBowProps {
  size?: ChristmasWreathSize;
  className?: string;
  decorative?: boolean;
}

const SIZE_CLASSES: Record<ChristmasWreathSize, string> = {
  xs: 'w-4 h-4',
  sm: 'w-6 h-6',
  md: 'w-7 h-7',
  lg: 'w-14 h-14',
};

const SPRIG_ANGLES = [
  0, 24, 48, 72, 96, 120, 144, 168, 192, 216, 240, 264, 288, 312, 336,
];

const BERRY_COORDS: ReadonlyArray<{ x: number; y: number; r: number; kind: 'red' | 'gold' }> = [
  { x: 16.5, y: 26, r: 2.1, kind: 'red' },
  { x: 18.8, y: 29.4, r: 1.6, kind: 'red' },
  { x: 47.4, y: 26.5, r: 2.0, kind: 'red' },
  { x: 45.2, y: 29.8, r: 1.5, kind: 'red' },
  { x: 20.5, y: 44.5, r: 2.0, kind: 'gold' },
  { x: 43.2, y: 45, r: 2.0, kind: 'gold' },
  { x: 32, y: 50.2, r: 1.9, kind: 'red' },
  { x: 28.6, y: 49.4, r: 1.3, kind: 'gold' },
  { x: 35.4, y: 49.4, r: 1.3, kind: 'gold' },
  { x: 14.2, y: 36, r: 1.8, kind: 'gold' },
  { x: 49.8, y: 36.2, r: 1.8, kind: 'gold' },
  { x: 21.8, y: 20.5, r: 1.6, kind: 'gold' },
  { x: 42.2, y: 20.5, r: 1.6, kind: 'gold' },
];

export const ChristmasWreathBow: React.FC<ChristmasWreathBowProps> = ({
  size = 'sm',
  className = '',
  decorative = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const [hidden, setHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isDisguiseActive();
  });

  useEffect(() => {
    const sync = () => setHidden(isDisguiseActive());
    sync();
    window.addEventListener(DISGUISE_EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISGUISE_EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (hidden) return null;

  const ribbonGradId = `cw-ribbon-${uid}`;
  const ribbonDarkId = `cw-ribbon-dark-${uid}`;
  const ribbonHiId = `cw-ribbon-hi-${uid}`;
  const goldGradId = `cw-gold-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${SIZE_CLASSES[size]} shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)] ${className}`}
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Guirlanda de Natal com laço vermelho'}
    >
      <defs>
        <linearGradient id={ribbonGradId} x1="18" y1="8" x2="46" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="48%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id={ribbonDarkId} x1="20" y1="18" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
        <linearGradient id={ribbonHiId} x1="14" y1="8" x2="32" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={goldGradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>

      {/* Pine wreath base shadow ring */}
      <circle cx="32" cy="34" r="18" stroke="#0B2E19" strokeWidth="10.5" />

      {/* Layered evergreen pine sprigs */}
      <g>
        {SPRIG_ANGLES.map((angle) => (
          <g key={`outer-${angle}`} transform={`rotate(${angle} 32 34)`}>
            <ellipse cx="32" cy="15.2" rx="4.2" ry="6.2" fill="#14532D" />
            <path d="M32 9.5L28.8 18.2L35.2 18.2Z" fill="#166534" />
            <path d="M27.4 13.5L32 20.4L30.2 11.4Z" fill="#15803D" />
            <path d="M36.6 13.5L32 20.4L33.8 11.4Z" fill="#15803D" />
          </g>
        ))}
        {SPRIG_ANGLES.map((angle) => (
          <g key={`inner-${angle}`} transform={`rotate(${angle + 12} 32 34)`}>
            <path d="M32 12.2L29.6 19.6L34.4 19.6Z" fill="#16A34A" opacity="0.88" />
            <path d="M32 14.2L30.5 18.6L33.5 18.6Z" fill="#22C55E" opacity="0.52" />
          </g>
        ))}
      </g>

      {/* Inner warm shadow cutout depth */}
      <circle cx="32" cy="34" r="12.2" stroke="#072112" strokeWidth="1.4" opacity="0.65" />

      {/* Red berries & warm gold mini-ornaments */}
      <g>
        {BERRY_COORDS.map((b, i) => (
          <g key={i}>
            <circle
              cx={b.x}
              cy={b.y}
              r={b.r}
              fill={b.kind === 'red' ? '#EF4444' : `url(#${goldGradId})`}
            />
            <circle
              cx={b.x - b.r * 0.32}
              cy={b.y - b.r * 0.32}
              r={b.r * 0.32}
              fill={b.kind === 'red' ? '#FECACA' : '#FEFCE8'}
              opacity="0.82"
            />
          </g>
        ))}
      </g>

      {/* Ribbon hanging notched tails */}
      <path
        d="M29.4 20.5L23.5 41.2L26.2 38.6L29.8 41.8L32.4 21.8Z"
        fill={`url(#${ribbonDarkId})`}
      />
      <path
        d="M34.6 20.5L40.5 41.2L37.8 38.6L34.2 41.8L31.6 21.8Z"
        fill={`url(#${ribbonGradId})`}
      />
      <path
        d="M28.6 21.5L24.2 39.2L26.6 36.8L29.1 22.8Z"
        fill="#EF4444"
        opacity="0.55"
      />
      <path
        d="M35.4 21.5L39.8 39.2L37.4 36.8L34.9 22.8Z"
        fill="#FCA5A5"
        opacity="0.28"
      />

      {/* Left sculpted bow loop */}
      <path
        d="M31.2 17.6C27.2 10.6 15.8 7.6 13.8 14.2C12 20.1 19.6 25.2 30.8 20.6Z"
        fill={`url(#${ribbonGradId})`}
      />
      <path
        d="M29.8 18.4C25.2 14.6 18.6 13.6 17.6 16.5C16.8 18.8 21.8 21.2 29.8 19.4Z"
        fill="#7F1D1D"
        opacity="0.45"
      />
      <path
        d="M28.8 15.6C24.8 11.4 17.4 10.4 15.6 13.6"
        stroke={`url(#${ribbonHiId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Right sculpted bow loop */}
      <path
        d="M32.8 17.6C36.8 10.6 48.2 7.6 50.2 14.2C52 20.1 44.4 25.2 33.2 20.6Z"
        fill={`url(#${ribbonGradId})`}
      />
      <path
        d="M34.2 18.4C38.8 14.6 45.4 13.6 46.4 16.5C47.2 18.8 42.2 21.2 34.2 19.4Z"
        fill="#7F1D1D"
        opacity="0.45"
      />
      <path
        d="M35.2 15.6C39.2 11.4 46.6 10.4 48.4 13.6"
        stroke={`url(#${ribbonHiId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />

      {/* Central knotted ribbon center */}
      <rect x="28.1" y="14.9" width="7.8" height="7.4" rx="2.9" fill="#B91C1C" />
      <rect x="28.9" y="15.5" width="6.2" height="6.1" rx="2.3" fill="#EF4444" />
      <path
        d="M30 16.8C31.2 16.2 32.8 16.2 34 16.8"
        stroke="#FECACA"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
};
