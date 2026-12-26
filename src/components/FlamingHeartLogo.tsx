import React, { useEffect, useId, useState } from 'react';
import { DISGUISE_EVENT_NAME, isDisguiseActive } from '../lib/appDisguise';

interface FlamingHeartLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  onGradient?: boolean;
  ignoreDisguise?: boolean;
  className?: string;
  decorative?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<FlamingHeartLogoProps['size']>, string> = {
  xs: 'w-6 h-7 -mt-1',
  sm: 'w-9 h-10 -mt-1.5',
  md: 'w-11 h-12 -mt-1.5',
  lg: 'w-28 h-32',
};

/**
 * Símbolo do coração Trisal Brasil com chama viva animada em camadas (SVG + CSS GPU-composited).
 * Respeita automaticamente o modo de camuflagem (Ícone Camuflado) e prefers-reduced-motion.
 */
export const FlamingHeartLogo: React.FC<FlamingHeartLogoProps> = ({
  size = 'sm',
  onGradient = false,
  ignoreDisguise = false,
  className = '',
  decorative = true,
}) => {
  const [isDisguised, setIsDisguised] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isDisguiseActive();
  });

  const rawId = useId();
  const uid = rawId.replace(/:/g, '');

  useEffect(() => {
    const sync = () => setIsDisguised(isDisguiseActive());
    sync();
    window.addEventListener(DISGUISE_EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISGUISE_EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (isDisguised && !ignoreDisguise) {
    return null;
  }

  const glowId = `${uid}-glow`;
  const heartGradId = `${uid}-heart`;
  const heartRimId = `${uid}-rim`;
  const outerFlameId = `${uid}-flame-outer`;
  const midFlameId = `${uid}-flame-mid`;
  const coreFlameId = `${uid}-flame-core`;
  const sideFlameId = `${uid}-flame-side`;
  const sheenId = `${uid}-sheen`;

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Coração em chamas Trisal Brasil'}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -top-1 rounded-full bg-gradient-to-t from-[#FD297B]/45 via-[#FF6A1A]/40 to-[#FDE047]/30 blur-md animate-tria-heart-glow"
      />
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative block w-full h-full overflow-visible"
        focusable="false"
      >
        <defs>
          {/* Ambient radial heat aura behind flame and upper heart */}
          <radialGradient id={glowId} cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#FFE066" stopOpacity={onGradient ? '0.62' : '0.45'} />
            <stop offset="38%" stopColor="#FF6B2B" stopOpacity={onGradient ? '0.35' : '0.32'} />
            <stop offset="72%" stopColor="#FD297B" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FD297B" stopOpacity="0" />
          </radialGradient>

          {/* Outer crimson-to-orange flame */}
          <linearGradient id={outerFlameId} x1="32" y1="48" x2="32" y2="5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C81D37" />
            <stop offset="35%" stopColor="#EA4312" />
            <stop offset="72%" stopColor="#FF6A1A" />
            <stop offset="100%" stopColor="#FF9B26" stopOpacity="0.88" />
          </linearGradient>

          {/* Secondary licking side tongues */}
          <linearGradient id={sideFlameId} x1="32" y1="48" x2="32" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DC2626" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F97316" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.82" />
          </linearGradient>

          {/* Mid luminous amber flame */}
          <linearGradient id={midFlameId} x1="32" y1="46" x2="32" y2="13" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF4F17" />
            <stop offset="45%" stopColor="#FF9500" />
            <stop offset="85%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.95" />
          </linearGradient>

          {/* Incandescent yellow-white inner core */}
          <linearGradient id={coreFlameId} x1="32" y1="45" x2="32" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE066" />
            <stop offset="55%" stopColor="#FEF9C3" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          {/* Sculpted glossy Trisal heart gradient */}
          <linearGradient id={heartGradId} x1="16" y1="70" x2="48" y2="34" gradientUnits="userSpaceOnUse">
            {onGradient ? (
              <>
                <stop offset="0%" stopColor="#881337" />
                <stop offset="46%" stopColor="#BE123C" />
                <stop offset="82%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#F97316" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#9F1239" />
                <stop offset="38%" stopColor="#E11D48" />
                <stop offset="72%" stopColor="#FD297B" />
                <stop offset="100%" stopColor="#FF7A45" />
              </>
            )}
          </linearGradient>

          {/* Warm firelight bounce along top rim of heart */}
          <linearGradient id={heartRimId} x1="32" y1="35" x2="32" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE082" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#FF6B35" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FD297B" stopOpacity="0" />
          </linearGradient>

          {/* Glossy specular sheen on left lobe */}
          <linearGradient id={sheenId} x1="16" y1="38" x2="26" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 1. Ambient pulsing heat glow */}
        <ellipse
          cx="32"
          cy="34"
          rx="25"
          ry="26"
          fill={`url(#${glowId})`}
          className="animate-tria-heart-glow"
        />

        {/* 2. Side flickering flame licks rising from heart lobes */}
        <path
          d="M24 44C17 39 14 31 18 24C19.5 21.5 21 19.8 20.4 17.6C24.5 21 26.8 26.2 26.2 31.8C27.2 29.2 28.4 27.6 29.6 25.5C30.4 31.5 31 38.5 29.5 44.5L24 44Z"
          fill={`url(#${sideFlameId})`}
          className="tria-flame-part animate-tria-flame-lick-left"
        />
        <path
          d="M40 44C47 39.2 50.2 31.6 46.5 24.5C45.1 21.8 43.4 20.3 43.8 18.2C39.8 21.6 37.6 26.6 38.1 32C37.1 29.6 35.8 27.9 34.7 26C33.8 32 33.4 38.8 35 44.5L40 44Z"
          fill={`url(#${sideFlameId})`}
          className="tria-flame-part animate-tria-flame-lick-right"
        />

        {/* 3. Main outer swaying flame plume */}
        <path
          d="M32 47C21.5 46 16.5 37.5 19.6 28.6C21.4 23.4 26.6 19.8 29 14.2C30.6 10.6 30.8 7.5 30.1 5.2C35.2 8.9 37.9 14.4 38.3 19.8C39.7 18.2 40.9 16.2 41.3 14.1C45.6 19.5 47.4 27.2 44.6 35C42.5 40.8 38.6 46.2 32 47Z"
          fill={`url(#${outerFlameId})`}
          className="tria-flame-part animate-tria-flame-outer"
        />

        {/* 4. Mid luminous orange-yellow flame tongue */}
        <path
          d="M32 46C24.8 45.2 21.2 38.8 23.6 31.8C25.1 27.4 28.8 24.3 30.7 19.5C31.7 16.9 31.9 14.5 31.5 12.6C35.2 15.8 37.3 20.6 37.6 25.2C38.6 23.9 39.2 22.6 39.5 21.2C41.8 25.3 42.4 31.2 40.5 36.6C38.9 41.1 36.2 45.4 32 46Z"
          fill={`url(#${midFlameId})`}
          className="tria-flame-part animate-tria-flame-mid"
        />

        {/* 5. Detached flame tip wisp licking upward */}
        <path
          d="M32.4 13.5C30.8 11.4 30.9 8.9 32.8 6.8C33.4 9.2 35.1 10.6 34.4 12.7C34.1 13.6 33.1 14 32.4 13.5Z"
          fill="#FFB02E"
          className="animate-tria-flame-wisp"
        />

        {/* 6. Incandescent inner white-yellow flame core */}
        <path
          d="M32 45.5C27.5 44.8 25.4 40.2 27.2 35.2C28.3 32.1 30.8 29.8 31.9 25.8C32.4 24.2 32.4 23 32.2 21.8C34.6 24.2 36.1 27.7 36.4 31.1C37.2 30.2 37.6 29.4 37.8 28.4C38.9 31.5 38.8 35.8 37.4 39.4C36.3 42.4 34.6 45 32 45.5Z"
          fill={`url(#${coreFlameId})`}
          className="tria-flame-part animate-tria-flame-core"
        />

        {/* 7. Sculpted Trisal heart body (foreground, lit from above by the fire) */}
        <path
          d="M32 72.5C31.2 72.5 30.4 72.2 29.8 71.7C21.6 64.9 10.5 55.2 10.5 44.2C10.5 37.2 16 32.2 22.4 32.2C26.4 32.2 29.9 34.2 32 37.4C34.1 34.2 37.6 32.2 41.6 32.2C48 32.2 53.5 37.2 53.5 44.2C53.5 55.2 42.4 64.9 34.2 71.7C33.6 72.2 32.8 72.5 32 72.5Z"
          fill={`url(#${heartGradId})`}
          stroke={onGradient ? 'rgba(255,255,255,0.68)' : 'rgba(255,190,120,0.42)'}
          strokeWidth={onGradient ? '1.2' : '0.9'}
        />

        {/* Warm orange-gold reflection right inside the top cleft where the flame sits */}
        <path
          d="M23.5 34.4C26.8 34.4 29.7 36.4 32 39.6C34.3 36.4 37.2 34.4 40.5 34.4C44.5 34.4 48.2 36.7 50.1 40.2C48.4 36.2 44.8 33.4 40.9 33.4C37.2 33.4 34 35.3 32 38.4C30 35.3 26.8 33.4 23.1 33.4C19.2 33.4 15.6 36.2 13.9 40.2C15.8 36.7 19.5 34.4 23.5 34.4Z"
          fill={`url(#${heartRimId})`}
        />

        {/* Subtle glowing inner heart core under the flame cleft */}
        <ellipse
          cx="32"
          cy="41.5"
          rx="6.2"
          ry="4.2"
          fill="#FFE082"
          fillOpacity="0.46"
          className="animate-tria-heart-glow"
        />

        {/* Glossy specular curve on left lobe */}
        <path
          d="M15.8 43.2C15.8 39.1 18.8 36.2 22.8 36.2C24.2 36.2 25.4 36.5 26.4 37.1C22.4 37.6 18.8 40.4 17.6 44.7C16.7 47.7 17.2 50.5 18.1 52.8C16.5 49.9 15.8 46.7 15.8 43.2Z"
          fill={`url(#${sheenId})`}
        />

        {/* 8. Drifting sparks / embers */}
        <circle
          cx="25"
          cy="22"
          r="1.35"
          fill="#FDE047"
          className="animate-tria-ember-1"
        />
        <circle
          cx="39"
          cy="23"
          r="1.15"
          fill="#FF9F1C"
          className="animate-tria-ember-2"
        />
        <circle
          cx="32"
          cy="17"
          r="1.05"
          fill="#FEF9C3"
          className="animate-tria-ember-3"
        />
      </svg>
    </span>
  );
};
