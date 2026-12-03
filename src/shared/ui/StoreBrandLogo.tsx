import React, { useState } from 'react';
import { getPartner, type PartnerLogoFit } from '../config/partners';
import { resolveApiAssetUrl } from '../api/hissaApi';

export interface StoreBrandLogoProps {
  storeId: string;
  name: string;
  logoUrl?: string;
  logoFit?: PartnerLogoFit | string;
  className?: string;
}

/**
 * Square partner logo tile. Size and radius default to 48px / rounded-2xl and
 * can be overridden through `className` (e.g. `w-10 h-10 rounded-xl`).
 */
export const StoreBrandLogo: React.FC<StoreBrandLogoProps> = ({
  storeId,
  name,
  logoUrl,
  logoFit,
  className = '',
}) => {
  const partner = getPartner(storeId);
  const [remoteFailed, setRemoteFailed] = useState(false);

  const size = [
    className.includes('w-') ? '' : 'w-12',
    className.includes('h-') ? '' : 'h-12',
    className.includes('rounded-') ? '' : 'rounded-2xl',
  ].join(' ');
  const base = `${size} shrink-0 overflow-hidden ring-1 ring-black/5 dark:ring-white/10 ${className}`;

  // Prefer bundled high-res assets when backend returns relative `/brands/*` paths,
  // while supporting custom uploaded URLs (e.g. `/api/...` or `https://...`) with fallback.
  const isCustomRemoteLogo =
    Boolean(logoUrl) && !logoUrl!.startsWith('/brands/') && !remoteFailed;
  const src = isCustomRemoteLogo
    ? resolveApiAssetUrl(logoUrl!)
    : partner?.logo ?? '';
  const effectiveFit = (logoFit === 'inset' || logoFit === 'bleed'
    ? logoFit
    : partner?.logoFit) ?? 'bleed';

  if (!src) {
    return (
      <div
        className={`${base} flex items-center justify-center bg-gray-100 dark:bg-gray-800 font-bold text-base text-gray-700 dark:text-gray-200`}
        aria-hidden="true"
      >
        {name.charAt(0)}
      </div>
    );
  }

  return (
    <div
      className={`${base} flex items-center justify-center bg-white ${effectiveFit === 'inset' ? 'p-1.5' : ''}`}
      title={name || partner?.name}
    >
      <img
        src={src}
        alt={name || partner?.name || ''}
        loading="lazy"
        decoding="async"
        onError={() => {
          if (isCustomRemoteLogo) setRemoteFailed(true);
        }}
        className={effectiveFit === 'inset' ? 'max-w-full max-h-full object-contain' : 'w-full h-full object-cover'}
      />
    </div>
  );
};
