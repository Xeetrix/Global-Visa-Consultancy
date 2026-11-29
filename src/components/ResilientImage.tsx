'use client';

import { useState } from 'react';
import { Globe } from 'lucide-react';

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
  fallbackTitle = 'Visa Advisory',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#132C50] to-[#1E3A5F] text-white/85 p-6 ${className}`}
      >
        <Globe className="w-7 h-7 stroke-[1.5] mb-2.5 text-white/70" aria-hidden="true" />
        <p className="font-serif text-sm tracking-tight text-center">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
