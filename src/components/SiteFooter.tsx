'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, MapPin, Phone, Clock, ExternalLink } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { sanitizeExternalUrl } from '@/lib/security';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import { BRAND_NAME_BN, BRAND_NAME_EN, DEFAULT_BRAND_LOGO } from '@/lib/brand';
import type { SiteSettings } from '@/lib/types';

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const { lang, t } = useLanguage();
  const [logoFailed, setLogoFailed] = useState(false);

  const companyName =
    (lang === 'bn' && settings.company_name_bn ? settings.company_name_bn : settings.company_name) ||
    t(BRAND_NAME_EN, BRAND_NAME_BN);
  const tagline = lang === 'bn' && settings.tagline_bn ? settings.tagline_bn : settings.tagline;
  const address = lang === 'bn' && settings.address_bn ? settings.address_bn : settings.address;
  const hours =
    lang === 'bn' && settings.office_hours_bn ? settings.office_hours_bn : settings.office_hours;
  const phoneDisplay = lang === 'bn' && settings.phone_bn ? settings.phone_bn : settings.phone;
  const uploadedLogoSrc = normalizeDriveImageUrl(settings.logo_url);
  const resolvedLogoSrc = uploadedLogoSrc && !logoFailed ? uploadedLogoSrc : DEFAULT_BRAND_LOGO;
  const disclaimer =
    (lang === 'bn' && settings.footer_disclaimer_bn
      ? settings.footer_disclaimer_bn
      : settings.footer_disclaimer) ||
    t(
      'All official payments are accepted strictly via verified bKash or Bank Transfer with an official receipt.',
      'সকল অফিশিয়াল পেমেন্ট শুধুমাত্র ভেরিফায়েড বিকাশ অথবা ব্যাংক ট্রান্সফারের মাধ্যমে রিসিটসহ গ্রহণ করা হয়।'
    );

  const socials = [
    { label: 'Facebook', url: sanitizeExternalUrl(settings.facebook_url) },
    { label: 'Instagram', url: sanitizeExternalUrl(settings.instagram_url) },
    { label: 'YouTube', url: sanitizeExternalUrl(settings.youtube_url) },
    { label: 'LinkedIn', url: sanitizeExternalUrl(settings.linkedin_url) },
  ].filter((s) => Boolean(s.url));

  const hasContactDetails = Boolean(address || settings.phone || settings.email || hours);

  return (
    <footer className="no-print bg-[#091324] text-slate-200 border-t border-[#D49B2A]/35">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className={`${hasContactDetails ? 'md:col-span-5' : 'md:col-span-7'} space-y-4`}>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D49B2A]/50 bg-[#F8FAFC] p-1.5 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedLogoSrc}
                  alt={companyName}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (uploadedLogoSrc && !logoFailed) setLogoFailed(true);
                  }}
                  className="h-full w-full object-contain"
                />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-white tracking-tight">
                {companyName}
              </h2>
            </div>
            {tagline && <p className="text-sm text-slate-300 leading-relaxed max-w-md">{tagline}</p>}
            {socials.length > 0 && (
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#F3E5C2] hover:text-[#D49B2A] transition-colors"
                  >
                    {s.label}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className={`${hasContactDetails ? 'md:col-span-3' : 'md:col-span-5'} space-y-3`}>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F3E5C2]/80">
              {t('Consultancy Portal', 'কনসালটেন্সি পোর্টাল')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#countries" className="text-slate-300 hover:text-[#F3E5C2] transition-colors">
                  {t('Destination Programs', 'গন্তব্য প্রোগ্রাম')}
                </Link>
              </li>
              <li>
                <Link href="/apply" className="text-slate-300 hover:text-[#F3E5C2] transition-colors">
                  {t('Free Visa Assessment', 'ফ্রি ভিসা অ্যাসেসমেন্ট')}
                </Link>
              </li>
              <li>
                <Link href="/track" className="text-slate-300 hover:text-[#F3E5C2] transition-colors">
                  {t('Track File Status', 'ফাইল স্ট্যাটাস ট্র্যাক')}
                </Link>
              </li>
              <li>
                <Link href="/notices" className="text-slate-300 hover:text-[#F3E5C2] transition-colors">
                  {t('Official Notices', 'অফিশিয়াল নোটিশ')}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-slate-300 hover:text-[#F3E5C2] transition-colors">
                  {t('Immigration Guides', 'ইমিগ্রেশন গাইড')}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-slate-400 hover:text-[#D49B2A] transition-colors text-xs">
                  {t('Staff Operations Login', 'স্টাফ অপারেশন লগইন')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Column (Auto-hides cleanly when empty) */}
          {hasContactDetails && (
            <div className="md:col-span-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F3E5C2]/80">
                {t('Head Office', 'প্রধান কার্যালয়')}
              </h3>
              <ul className="space-y-3 text-sm text-slate-300">
                {address && (
                  <li className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#D49B2A] shrink-0 mt-1" aria-hidden="true" />
                    <span>{address}</span>
                  </li>
                )}
                {settings.phone && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#D49B2A] shrink-0" aria-hidden="true" />
                    <a
                      href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                      className="font-mono hover:text-[#F3E5C2] transition-colors"
                    >
                      {phoneDisplay}
                    </a>
                  </li>
                )}
                {settings.email && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#D49B2A] shrink-0" aria-hidden="true" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-[#F3E5C2] transition-colors break-all"
                    >
                      {settings.email}
                    </a>
                  </li>
                )}
                {hours && (
                  <li className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#D49B2A] shrink-0" aria-hidden="true" />
                    <span>{hours}</span>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p className="max-w-2xl leading-relaxed">{disclaimer}</p>
          <p className="shrink-0 text-[#F3E5C2]/80">
            &copy; {new Date().getFullYear()} {companyName}
          </p>
        </div>
      </div>
    </footer>
  );
}
