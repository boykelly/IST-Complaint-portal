import React, { useState } from 'react';
import { ATU_CREST_PNG_PATH, ATU_LOGO_PNG_PATH } from '../../lib/atuLogoData.ts';

interface UniversityMonogramProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  customLogoUrl?: string;
  variant?: 'crest' | 'full';
  showFallbackOnFailure?: boolean;
}

export const UniversityMonogram: React.FC<UniversityMonogramProps> = ({
  className = '',
  size = 'md',
  customLogoUrl,
  variant = 'crest',
  showFallbackOnFailure = true,
}) => {
  const [imageError, setImageError] = useState(false);

  // Determine active logo source
  const source = customLogoUrl && customLogoUrl.trim()
    ? customLogoUrl
    : variant === 'full'
    ? ATU_LOGO_PNG_PATH
    : ATU_CREST_PNG_PATH;

  if (!imageError && source) {
    let sizeClasses = '';
    if (variant === 'full') {
      sizeClasses =
        size === 'sm'
          ? 'h-8 w-auto max-w-[120px]'
          : size === 'lg'
          ? 'h-14 w-auto max-w-[220px]'
          : size === 'xl'
          ? 'h-18 w-auto max-w-[280px]'
          : size === '2xl'
          ? 'h-24 w-auto max-w-[360px]'
          : 'h-11 w-auto max-w-[170px]';
    } else {
      sizeClasses =
        size === 'sm'
          ? 'w-8 h-8'
          : size === 'lg'
          ? 'w-14 h-14'
          : size === 'xl'
          ? 'w-20 h-20'
          : size === '2xl'
          ? 'w-28 h-28'
          : 'w-11 h-11';
    }

    return (
      <div className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        <img
          src={source}
          alt="Accra Technical University Logo"
          className={`${sizeClasses} object-contain filter drop-shadow-xs`}
          onError={() => {
            if (showFallbackOnFailure) {
              setImageError(true);
            }
          }}
        />
      </div>
    );
  }

  // Graceful monogram fallback if image cannot be loaded
  const dimensions =
    size === 'sm'
      ? { box: 'w-8 h-8 text-[10px]' }
      : size === 'lg'
      ? { box: 'w-14 h-14 text-sm' }
      : size === 'xl'
      ? { box: 'w-20 h-20 text-lg' }
      : size === '2xl'
      ? { box: 'w-28 h-28 text-2xl' }
      : { box: 'w-11 h-11 text-xs' };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 rounded-lg bg-[#002147] text-[#D4AF37] shadow-sm border border-[#D4AF37]/30 ${dimensions.box} ${className}`}
      aria-label="Accra Technical University Emblem"
    >
      <div className="absolute inset-0.5 rounded-[6px] border border-[#D4AF37]/20 pointer-events-none" />
      <div className="flex flex-col items-center justify-center font-serif font-black tracking-tighter leading-none select-none">
        <span className="tracking-widest font-bold">ATU</span>
        <span className="text-[7px] text-amber-200/80 font-sans tracking-tight uppercase font-medium mt-0.5">
          IST
        </span>
      </div>
    </div>
  );
};
