'use client';

import { useState } from 'react';
import { Globe2, ShieldCheck } from 'lucide-react';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';

interface BrandMediaSurfaceProps {
  src?: string | null;
  alt: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  variant?: 'hero' | 'country-card' | 'country-hero' | 'blog-card' | 'blog-hero' | 'avatar';
  className?: string;
  priority?: boolean;
}

export default function BrandMediaSurface({
  src,
  alt,
  eyebrow,
  title,
  subtitle,
  variant = 'country-card',
  className = '',
  priority = false,
}: BrandMediaSurfaceProps) {
  const [failed, setFailed] = useState(false);
  const cleanUrl = normalizeDriveImageUrl(src, 'image');
  const showImage = Boolean(cleanUrl) && !failed;

  if (variant === 'avatar') {
    const initials = (title || alt || 'VA')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');

    if (showImage) {
      return (
        <div className={`relative overflow-hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC] ${className}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cleanUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        </div>
      );
    }

    return (
      <div
        className={`flex items-center justify-center rounded-full bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] font-serif text-sm font-semibold text-white ${className}`}
        aria-label={alt}
      >
        {initials || 'VA'}
      </div>
    );
  }

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#0B1F3A] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cleanUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Clean Institutional Brand Gradient + Editorial Typographic Fallback
  const isHero = variant === 'hero' || variant === 'country-hero' || variant === 'blog-hero';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1F3A] via-[#102A4C] to-[#1E3A8A] text-white ${className}`}
      aria-label={alt}
    >
      {/* Subtle architectural grid lines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
          backgroundSize: isHero ? '44px 44px' : '28px 28px',
        }}
      />
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#3B82F6]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-12 h-52 w-52 rounded-full bg-[#1D4ED8]/25 blur-3xl" />

      <div className={`relative z-10 flex h-full flex-col justify-between ${isHero ? 'p-7 sm:p-9' : 'p-5'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-200/90">
            {eyebrow || 'Official Visa Desk'}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-blue-100">
            {isHero ? <ShieldCheck className="h-4 w-4" /> : <Globe2 className="h-4 w-4" />}
          </div>
        </div>

        <div className="mt-auto pt-4">
          {title ? (
            <p
              className={`font-serif font-semibold leading-tight text-white ${
                isHero ? 'text-2xl sm:text-3xl' : 'text-xl'
              }`}
            >
              {title}
            </p>
          ) : null}
          {subtitle ? (
            <p className={`mt-1.5 text-blue-100/80 ${isHero ? 'text-sm max-w-md' : 'text-xs line-clamp-2'}`}>
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
