'use client';

import { useEffect, useMemo, useState } from 'react';
import { BRAND_NAME_EN, DEFAULT_BRAND_LOGO } from '@/lib/brand';
import { getDriveImageCandidates } from '@/lib/visaPrograms';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle = BRAND_NAME_EN,
}: ResilientImageProps) {
  const candidates = useMemo(() => getDriveImageCandidates(src), [src]);
  const [attemptIdx, setAttemptIdx] = useState(0);

  useEffect(() => {
    setAttemptIdx(0);
  }, [src]);

  const activeUrl = candidates[attemptIdx] || '';

  if (!activeUrl) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#091324] via-[#0F1E36] to-[#193052] text-[#F3E5C2] border border-[#D49B2A]/30 p-6 ${className}`}
      >
        <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#D49B2A]/50 p-1.5 mb-2.5 flex items-center justify-center shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={DEFAULT_BRAND_LOGO}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-contain"
          />
        </div>
        <p className="font-serif text-sm tracking-tight text-center text-[#F3E5C2]">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={activeUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setAttemptIdx((prev) => prev + 1)}
      className={className}
    />
  );
}
