'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import { BRAND_NAME_BN, BRAND_NAME_EN, DEFAULT_BRAND_LOGO } from '@/lib/brand';
import type { SiteSettings } from '@/lib/types';

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const pathname = usePathname();

  const companyName =
    (lang === 'bn' && settings.company_name_bn ? settings.company_name_bn : settings.company_name) ||
    t(BRAND_NAME_EN, BRAND_NAME_BN);
  const tagline = lang === 'bn' && settings.tagline_bn ? settings.tagline_bn : settings.tagline;
  const uploadedLogoSrc = normalizeDriveImageUrl(settings.logo_url);
  const resolvedLogoSrc = uploadedLogoSrc && !logoFailed ? uploadedLogoSrc : DEFAULT_BRAND_LOGO;

  const navLinks = [
    { href: '/#countries', label: t('Countries', 'দেশসমূহ'), match: '/countries' },
    { href: '/notices', label: t('Notices', 'নোটিশ'), match: '/notices' },
    { href: '/blog', label: t('Blog', 'ব্লগ'), match: '/blog' },
    { href: '/track', label: t('Track File', 'ফাইল ট্র্যাক'), match: '/track' },
  ];

  const isActive = (match: string) => pathname === match || pathname.startsWith(`${match}/`);

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Brand Identity */}
        <Link href="/" className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedLogoSrc}
            alt={companyName}
            referrerPolicy="no-referrer"
            onError={() => {
              if (uploadedLogoSrc && !logoFailed) setLogoFailed(true);
            }}
            className="h-9 sm:h-11 w-auto max-w-[110px] sm:max-w-[140px] object-contain shrink-0"
          />
          <div className="flex flex-col min-w-0">
            <span className="font-serif text-base sm:text-xl font-semibold tracking-tight text-[#0F1E36] leading-tight truncate">
              {companyName}
            </span>
            {tagline && (
              <span className="text-[11px] text-[#1E293B]/70 hidden sm:block leading-tight mt-0.5 max-w-[220px] xl:max-w-[300px] truncate">
                {tagline}
              </span>
            )}
          </div>
        </Link>

        {/* Zone 2: Clean Desktop Navigation (4 primary links) */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {navLinks.map((item) => {
            const active = isActive(item.match);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative text-sm font-medium transition-colors whitespace-nowrap py-1 ${
                  active ? 'text-[#0F1E36] font-semibold' : 'text-[#1E293B]/80 hover:text-[#0F1E36]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#D49B2A] rounded-full"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher + Primary CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center border border-slate-200 rounded-md p-0.5 bg-[#F8FAFC]"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#0F1E36] text-white'
                  : 'text-[#1E293B]/75 hover:text-[#0F1E36]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              aria-pressed={lang === 'bn'}
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                lang === 'bn'
                  ? 'bg-[#0F1E36] text-white'
                  : 'text-[#1E293B]/75 hover:text-[#0F1E36]'
              }`}
            >
              বাংলা
            </button>
          </div>

          <Link
            href="/apply"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors whitespace-nowrap shadow-xs"
          >
            {t('Free Assessment', 'ফ্রি অ্যাসেসমেন্ট')}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center h-10 w-10 text-[#0F1E36] border border-slate-200 rounded-md hover:bg-[#F3E5C2]/30 cursor-pointer shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="lg:hidden border-t border-slate-200 bg-white overflow-hidden"
          >
            <div className="px-6 py-4 space-y-1.5">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block py-2.5 text-sm font-medium border-b border-slate-100 ${
                    isActive(item.match) ? 'text-[#9A6D14] font-semibold' : 'text-[#0F1E36]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-3 flex flex-col gap-2">
                <Link
                  href="/apply"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md"
                >
                  {t('Book Free Assessment', 'ফ্রি অ্যাসেসমেন্ট বুক করুন')}
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[40px] items-center justify-center px-4 py-2 text-xs font-medium text-[#0F1E36] border border-slate-200 rounded-md hover:bg-[#F8FAFC]"
                >
                  {t('Staff Portal', 'স্টাফ পোর্টাল')}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
