'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import type { SiteSettings } from '@/lib/types';

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const pathname = usePathname();

  const companyName =
    (lang === 'bn' && settings.company_name_bn ? settings.company_name_bn : settings.company_name) ||
    t('Visa Advisory Portal', 'ভিসা কনসালটেন্সি পোর্টাল');
  const tagline = lang === 'bn' && settings.tagline_bn ? settings.tagline_bn : settings.tagline;
  const logoSrc = normalizeDriveImageUrl(settings.logo_url);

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
          {logoSrc && !logoFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt={companyName}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-9 sm:h-10 w-auto max-w-[110px] sm:max-w-[140px] object-contain shrink-0"
            />
          ) : (
            <div className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 rounded-md bg-[#0B1F3A] text-white flex items-center justify-center font-serif text-sm sm:text-base font-semibold tracking-tight group-hover:bg-[#1D4ED8] transition-colors">
              {companyName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col min-w-0">
            <span className="font-serif text-base sm:text-xl font-semibold tracking-tight text-[#0B1F3A] leading-tight truncate">
              {companyName}
            </span>
            {tagline && (
              <span className="text-[11px] text-slate-500 hidden sm:block leading-tight mt-0.5 max-w-[220px] xl:max-w-[300px] truncate">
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
                  active ? 'text-[#1D4ED8]' : 'text-slate-700 hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#1D4ED8] rounded-full"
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
            className="inline-flex items-center border border-slate-200 rounded-md p-0.5 bg-[#F8F9FA]"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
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
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              বাংলা
            </button>
          </div>

          <Link
            href="/apply"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shadow-xs"
          >
            {t('Free Assessment', 'ফ্রি অ্যাসেসমেন্ট')}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center h-10 w-10 text-[#0B1F3A] border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer shrink-0"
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
                    isActive(item.match) ? 'text-[#1D4ED8]' : 'text-[#0B1F3A]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-3 flex flex-col gap-2">
                <Link
                  href="/apply"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-md"
                >
                  {t('Book Free Assessment', 'ফ্রি অ্যাসেসমেন্ট বুক করুন')}
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-md"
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
