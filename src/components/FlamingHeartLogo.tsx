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
 * Símbolo do coração Trisal Brasil com chama viva animada.
 * Cada camada da chama usa um elemento HTML/SVG independente animado via CSS GPU transform
 * (sem transform-box: fill-box em sub-paths), garantindo movimento fluido no iOS Safari e Android Chrome.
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

  const heartGradId = `${uid}-heart`;
  const heartRimId = `${uid}-rim`;
  const outerFlameId = `${uid}-flame-outer`;
  const midFlameId = `${uid}-flame-mid`;
  const coreFlameId = `${uid}-flame-core`;
  const sideFlameLId = `${uid}-flame-side-l`;
  const sideFlameRId = `${uid}-flame-side-r`;
  const sheenId = `${uid}-sheen`;

  return (
    <span
      className={`relative inline-block shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'Coração em chamas Trisal Brasil'}
    >
      {/* 1. Pulsing ambient firelight halo (HTML layer — smooth on all mobile WebKit/Blink) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-0.5 -top-1 rounded-full bg-gradient-to-t from-[#FD297B]/40 via-[#FF6A1A]/42 to-[#FDE047]/30 blur-md animate-tria-heart-glow"
      />

      {/* 2. Left flickering side flame lick */}
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible tria-flame-html-origin animate-tria-flame-lick-left"
        focusable="false"
      >
        <defs>
          <linearGradient id={sideFlameLId} x1="22" y1="45" x2="22" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DC2626" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#F97316" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        <path
          d="M24 44C16.5 39 13.5 30.8 17.8 23.2C19.4 20.5 21 18.8 20.2 16.4C24.8 20.4 27 25.8 26.2 31.8C27.2 29.2 28.4 27.4 29.8 25C30.6 31.4 31.2 38.6 29.6 44.6L24 44Z"
          fill={`url(#${sideFlameLId})`}
        />
      </svg>

      {/* 3. Right flickering side flame lick */}
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible tria-flame-html-origin animate-tria-flame-lick-right"
        focusable="false"
      >
        <defs>
          <linearGradient id={sideFlameRId} x1="42" y1="45" x2="42" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DC2626" stopOpacity="0.96" />
            <stop offset="55%" stopColor="#F97316" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.86" />
          </linearGradient>
        </defs>
        <path
          d="M40 44C47.5 39 50.6 31 46.6 23.6C45.1 20.8 43.4 19.2 44 17C39.6 20.8 37.5 26 38.1 31.8C37.1 29.4 35.8 27.6 34.6 25.6C33.8 32 33.4 38.8 35 44.6L40 44Z"
          fill={`url(#${sideFlameRId})`}
        />
      </svg>

      {/* 4. Main outer swaying flame plume */}
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible tria-flame-html-origin animate-tria-flame-outer"
        focusable="false"
      >
        <defs>
          <linearGradient id={outerFlameId} x1="32" y1="48" x2="32" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C81D37" />
            <stop offset="35%" stopColor="#EA4312" />
            <stop offset="72%" stopColor="#FF6A1A" />
            <stop offset="100%" stopColor="#FFA31A" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <path
          d="M32 47C21 46 16 37 19.4 27.8C21.3 22.6 26.8 18.8 29.2 12.8C30.8 8.8 30.8 5.8 30 3.5C35.5 7.4 38.2 13.4 38.6 19C40 17.4 41.2 15.2 41.6 12.8C46.2 18.6 48 26.8 45 34.8C42.8 40.8 38.8 46.2 32 47Z"
          fill={`url(#${outerFlameId})`}
        />
      </svg>

      {/* 5. Mid luminous orange-amber flame tongue */}
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible tria-flame-html-origin animate-tria-flame-mid"
        focusable="false"
      >
        <defs>
          <linearGradient id={midFlameId} x1="32" y1="46" x2="32" y2="11" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF4F17" />
            <stop offset="45%" stopColor="#FF9500" />
            <stop offset="85%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <path
          d="M32 46C24.6 45.2 21 38.6 23.5 31.4C25 26.8 28.9 23.4 30.8 18.4C31.8 15.8 32 13.2 31.5 11.2C35.4 14.6 37.5 19.6 37.8 24.4C38.8 23.1 39.4 21.8 39.7 20.2C42.2 24.6 42.8 30.8 40.7 36.4C39 41 36.3 45.4 32 46Z"
          fill={`url(#${midFlameId})`}
        />
      </svg>

      {/* 6. Detached flame tip wisp rising from apex */}
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible animate-tria-flame-wisp"
        focusable="false"
      >
        <path
          d="M32.4 13.5C30.4 11 30.6 8 32.8 5.6C33.6 8.4 35.6 10 34.8 12.6C34.4 13.7 33.2 14.1 32.4 13.5Z"
          fill="#FFB02E"
        />
      </svg>

      {/* 7. Incandescent inner white-yellow flame core */}
      <svg
        width="64"
        height="78"
        viewBox="0 0 64 78"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible tria-flame-html-origin animate-tria-flame-core"
        focusable="false"
      >
        <defs>
          <linearGradient id={coreFlameId} x1="32" y1="45" x2="32" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE066" />
            <stop offset="55%" stopColor="#FEF9C3" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
        <path
          d="M32 45.5C27.2 44.8 25.2 40 27 34.8C28.2 31.4 30.8 29 31.9 24.8C32.4 23.2 32.4 22 32.2 20.6C34.8 23.2 36.2 27 36.6 30.6C37.4 29.6 37.8 28.8 38 27.6C39.2 31 39 35.4 37.6 39.2C36.4 42.4 34.6 45 32 45.5Z"
          fill={`url(#${coreFlameId})`}
        />
      </svg>

      {/* 8. Sculpted glossy Trisal heart body (foreground) */}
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

          <linearGradient id={heartRimId} x1="32" y1="35" x2="32" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFE082" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#FF6B35" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FD297B" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={sheenId} x1="16" y1="38" x2="26" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M32 72.5C31.2 72.5 30.4 72.2 29.8 71.7C21.6 64.9 10.5 55.2 10.5 44.2C10.5 37.2 16 32.2 22.4 32.2C26.4 32.2 29.9 34.2 32 37.4C34.1 34.2 37.6 32.2 41.6 32.2C48 32.2 53.5 37.2 53.5 44.2C53.5 55.2 42.4 64.9 34.2 71.7C33.6 72.2 32.8 72.5 32 72.5Z"
          fill={`url(#${heartGradId})`}
          stroke={onGradient ? 'rgba(255,255,255,0.68)' : 'rgba(255,190,120,0.45)'}
          strokeWidth={onGradient ? '1.2' : '0.9'}
        />

        <path
          d="M23.5 34.4C26.8 34.4 29.7 36.4 32 39.6C34.3 36.4 37.2 34.4 40.5 34.4C44.5 34.4 48.2 36.7 50.1 40.2C48.4 36.2 44.8 33.4 40.9 33.4C37.2 33.4 34 35.3 32 38.4C30 35.3 26.8 33.4 23.1 33.4C19.2 33.4 15.6 36.2 13.9 40.2C15.8 36.7 19.5 34.4 23.5 34.4Z"
          fill={`url(#${heartRimId})`}
        />

        <ellipse cx="32" cy="41.5" rx="6.5" ry="4.2" fill="#FFE082" fillOpacity="0.48" />

        <path
          d="M15.8 43.2C15.8 39.1 18.8 36.2 22.8 36.2C24.2 36.2 25.4 36.5 26.4 37.1C22.4 37.6 18.8 40.4 17.6 44.7C16.7 47.7 17.2 50.5 18.1 52.8C16.5 49.9 15.8 46.7 15.8 43.2Z"
          fill={`url(#${sheenId})`}
        />
      </svg>

      {/* 9. Rising HTML sparks / embers (razor-sharp 60fps on iOS & Android) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[34%] top-[24%] w-[3px] h-[3px] rounded-full bg-[#FDE047] animate-tria-ember-1"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[62%] top-[26%] w-[2.5px] h-[2.5px] rounded-full bg-[#FF9F1C] animate-tria-ember-2"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[49%] top-[18%] w-[2.5px] h-[2.5px] rounded-full bg-[#FEF9C3] animate-tria-ember-3"
      />
    </span>
  );
};
