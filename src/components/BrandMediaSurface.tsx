'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BRAND_NAME_EN, DEFAULT_BRAND_LOGO } from '@/lib/brand';
import { getDriveImageCandidates } from '@/lib/visaPrograms';

interface BrandMediaSurfaceProps {
  src?: string | null;
  alt: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  variant?: 'hero' | 'country-card' | 'country-hero' | 'blog-card' | 'blog-hero' | 'avatar';
  className?: string;
  priority?: boolean;
  /** Optional overlay rendered strictly when the photo is actively showing (never duplicates fallback text) */
  imageOverlay?: ReactNode;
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
  imageOverlay,
}: BrandMediaSurfaceProps) {
  const candidates = useMemo(() => getDriveImageCandidates(src), [src]);
  const [attemptIdx, setAttemptIdx] = useState(0);

  // Reset retry chain whenever src changes (fixes sticky failure state after uploading a new cover photo)
  useEffect(() => {
    setAttemptIdx(0);
  }, [src]);

  const activeUrl = candidates[attemptIdx] || '';
  const showImage = Boolean(activeUrl);

  const handleImageError = () => {
    setAttemptIdx((prev) => prev + 1);
  };

  if (variant === 'avatar') {
    const initials = (title || alt || 'WW')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('');

    if (showImage) {
      return (
        <div
          className={`relative overflow-hidden rounded-full border border-[#F3E5C2] bg-[#F8FAFC] ${className}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeUrl}
            alt={alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={handleImageError}
            className="h-full w-full object-cover"
          />
        </div>
      );
    }

    return (
      <div
        className={`flex items-center justify-center rounded-full bg-gradient-to-br from-[#091324] to-[#0F1E36] font-serif text-sm font-semibold text-[#F3E5C2] ring-1 ring-[#D49B2A]/45 ${className}`}
        aria-label={alt}
      >
        {initials || 'WW'}
      </div>
    );
  }

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#091324] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onError={handleImageError}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {imageOverlay}
      </div>
    );
  }

  // Deep Satin Navy (#091324 -> #0F1E36) + Warm Amber Gold (#D49B2A / #F3E5C2) border & Logo Mark
  const isHero = variant === 'hero' || variant === 'country-hero' || variant === 'blog-hero';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#091324] via-[#0F1E36] to-[#162948] text-white ring-1 ring-inset ring-[#D49B2A]/45 ${className}`}
      aria-label={alt}
    >
      {/* Subtle architectural hairline grid with warm champagne gold tint */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(243,229,194,0.8) 1px, transparent 1px), linear-gradient(to bottom, rgba(243,229,194,0.8) 1px, transparent 1px)',
          backgroundSize: isHero ? '44px 44px' : '28px 28px',
        }}
      />
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#D49B2A]/18 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-12 h-52 w-52 rounded-full bg-[#F3E5C2]/10 blur-3xl" />
      {/* Top hairline gold accent */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D49B2A]/85 to-transparent" />

      <div
        className={`relative z-10 flex h-full flex-col justify-between ${
          isHero ? 'p-7 sm:p-9' : 'p-5'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F3E5C2]">
            {eyebrow || BRAND_NAME_EN}
          </span>
          <div
            className={`flex shrink-0 items-center justify-center rounded-xl border border-[#D49B2A]/50 bg-[#F8FAFC] shadow-sm ${
              isHero ? 'h-12 w-12 p-1.5' : 'h-10 w-10 p-1.5'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={DEFAULT_BRAND_LOGO}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        <div className="mt-auto pt-4">
          <div className="mb-3 h-0.5 w-10 rounded-full bg-[#D49B2A]" aria-hidden="true" />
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
            <p
              className={`mt-1.5 text-[#F3E5C2]/85 ${
                isHero ? 'text-sm max-w-md' : 'text-xs line-clamp-2'
              }`}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
