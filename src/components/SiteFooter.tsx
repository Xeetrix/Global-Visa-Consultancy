'use client';

import Link from 'next/link';
import { useLanguage } from './LanguageProvider';
import { sanitizeExternalUrl } from '@/lib/security';
import type { SiteSettings } from '@/lib/types';

interface SiteFooterProps {
  settings: SiteSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const { t } = useLanguage();

  const facebook = sanitizeExternalUrl(settings.facebook_url);
  const instagram = sanitizeExternalUrl(settings.instagram_url);
  const youtube = sanitizeExternalUrl(settings.youtube_url);
  const linkedin = sanitizeExternalUrl(settings.linkedin_url);

  return (
    <footer className="no-print border-t border-slate-200 bg-white text-[#0B1F3A]">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-slate-200">
          <div className="md:col-span-5 space-y-3">
            <p className="font-serif text-xl font-semibold tracking-tight">
              {t(settings.company_name, settings.company_name_bn)}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md">
              {t(settings.tagline, settings.tagline_bn)}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed pt-1">
              {t(settings.address, settings.address_bn)}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="font-semibold text-[#0B1F3A]">
              {t('Direct Desk & Hours', 'যোগাযোগ ও অফিস সময়')}
            </p>
            <p className="font-mono text-xs text-slate-600">
              {t(settings.phone, settings.phone_bn)}
            </p>
            <p className="font-mono text-xs text-slate-600">{settings.email}</p>
            <p className="text-xs text-slate-500">
              {t(settings.office_hours, settings.office_hours_bn)}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-medium text-slate-600">
              {facebook && (
                <a href={facebook} target="_blank" rel="noopener noreferrer" className="hover:text-[#0B1F3A] underline-offset-4 hover:underline">
                  Facebook
                </a>
              )}
              {instagram && (
                <a href={instagram} target="_blank" rel="noopener noreferrer" className="hover:text-[#0B1F3A] underline-offset-4 hover:underline">
                  Instagram
                </a>
              )}
              {youtube && (
                <a href={youtube} target="_blank" rel="noopener noreferrer" className="hover:text-[#0B1F3A] underline-offset-4 hover:underline">
                  YouTube
                </a>
              )}
              {linkedin && (
                <a href={linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#0B1F3A] underline-offset-4 hover:underline">
                  LinkedIn
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-semibold text-[#0B1F3A]">
              {t('Quick Links', 'গুরুত্বপূর্ণ লিংক')}
            </p>
            <nav aria-label="Footer navigation" className="flex flex-col gap-2 text-xs text-slate-600">
              <Link href="/apply" className="hover:text-[#0B1F3A]">
                {t('Free Visa Assessment', 'ফ্রি ভিসা অ্যাসেসমেন্ট')}
              </Link>
              <Link href="/track" className="hover:text-[#0B1F3A]">
                {t('Track File Status', 'ফাইল স্ট্যাটাস ট্র্যাক')}
              </Link>
              <Link href="/notices" className="hover:text-[#0B1F3A]">
                {t('Notices & Circulars', 'নোটিশ ও সার্কুলার')}
              </Link>
              <Link href="/blog" className="hover:text-[#0B1F3A]">
                {t('Visa Guides & Blog', 'ভিসা গাইড ও ব্লগ')}
              </Link>
              <Link href="/llms.txt" className="hover:text-[#0B1F3A]">
                AI Search Index (/llms.txt)
              </Link>
              <Link href="/admin" className="hover:text-[#1D4ED8] font-medium pt-1">
                {t('Staff & Admin Portal', 'স্টাফ ও এডমিন পোর্টাল')}
              </Link>
            </nav>
          </div>
        </div>

        <div className="pt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {t(settings.company_name, settings.company_name_bn)}.{' '}
            {t('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')}
          </p>
          <p className="max-w-2xl leading-relaxed">
            {t(settings.footer_disclaimer, settings.footer_disclaimer_bn)}
          </p>
        </div>
      </div>
    </footer>
  );
}
