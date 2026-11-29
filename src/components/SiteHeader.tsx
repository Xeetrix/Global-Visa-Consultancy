'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { sanitizeExternalUrl } from '@/lib/security';
import type { SiteSettings } from '@/lib/types';

interface SiteHeaderProps {
  settings: SiteSettings;
}

export function SiteHeader({ settings }: SiteHeaderProps) {
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const logoSrc = sanitizeExternalUrl(settings.logo_url);
  const brandName = t(settings.company_name, settings.company_name_bn);

  const navItems = [
    { href: '/#countries', label: t('Countries', 'দেশসমূহ') },
    { href: '/track', label: t('Track File', 'ফাইল ট্র্যাক') },
    { href: '/#success', label: t('Success', 'সাফল্য') },
    { href: '/notices', label: t('Notices', 'নোটিশ') },
    { href: '/blog', label: t('Blog', 'ব্লগ') },
  ];

  return (
    <header className="no-print sticky top-0 z-40 bg-[#F8F9FA]/95 backdrop-blur-sm border-b border-slate-200/90">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] rounded-sm"
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-8 w-auto max-w-[150px] object-contain"
            />
          ) : (
            brandName
          )}
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors duration-150 whitespace-nowrap shrink-0 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] rounded-sm"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language switch"
            className="hidden sm:inline-flex items-center p-0.5 bg-slate-200/75 rounded-md"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-2 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'bn' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              বাংলা
            </button>
          </div>

          <Link
            href="/apply"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] transition-colors duration-150 rounded-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {t('Free Assessment', 'ফ্রি অ্যাসেসমেন্ট')}
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-[#0B1F3A] hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs text-slate-500">{t('Language', 'ভাষা')}</span>
            <div className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-md">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  lang === 'en' ? 'bg-white text-[#0B1F3A]' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  lang === 'bn' ? 'bg-white text-[#0B1F3A]' : 'text-slate-600'
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-medium text-slate-700 hover:text-[#0B1F3A]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/apply"
              onClick={() => setMobileOpen(false)}
              className="mt-2 w-full py-2.5 px-4 text-center text-sm font-medium text-white bg-[#0B1F3A] rounded-md"
            >
              {t('Free Assessment', 'ফ্রি অ্যাসেসমেন্ট')}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
