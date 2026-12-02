'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, X, ArrowUpRight, PhoneCall } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import type { CountryProgram, SiteSettings } from '@/lib/types';

export function WhatsAppWidget({
  settings,
  countries = [],
}: {
  settings: SiteSettings;
  countries?: CountryProgram[];
}) {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);

  const digits = (settings.whatsapp_number || settings.phone || '').replace(/\D+/g, '');
  const companyName =
    lang === 'bn' && settings.company_name_bn ? settings.company_name_bn : settings.company_name;

  if (!digits) return null;

  const buildWaUrl = (message: string) =>
    `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  // 100% dynamically built from live Google Sheets Countries (zero hardcoded country names!)
  const dynamicCountryOptions = countries.slice(0, 5).map((country, idx) => {
    const labelName = lang === 'bn' && country.name_bn ? country.name_bn : country.name_en;
    const visaShort = country.visa_types.split('/')[0]?.trim() || '';
    return {
      id: country.slug,
      label: `${idx + 1}. ${labelName}${visaShort ? ` — ${visaShort}` : ''}`,
      msg: `${idx + 1} — Hello ${settings.company_name}, I would like information about ${country.name_en} (${country.visa_types}).`,
    };
  });

  const menuOptions = [
    ...dynamicCountryOptions,
    {
      id: 'general',
      label: t('General Eligibility Assessment', 'সাধারণ ভিসা যোগ্যতা যাচাই'),
      msg: `Hello ${settings.company_name}, I would like to book a free visa eligibility assessment.`,
    },
    {
      id: 'track',
      label: t('Check Existing File Status', 'চলমান ফাইলের আপডেট জানুন'),
      msg: `Hello ${settings.company_name}, I would like an update on my ongoing visa application file.`,
    },
  ];

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="mb-3 w-80 max-w-[calc(100vw-2.5rem)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="bg-[#091324] text-white border-b border-[#D49B2A]/25 px-4 py-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{companyName}</p>
                <p className="text-[11px] text-[#F3E5C2]/80 mt-0.5">
                  {t('WhatsApp Advisory Desk', 'হোয়াটসঅ্যাপ অ্যাডভাইজরি ডেস্ক')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close WhatsApp menu"
                className="text-slate-300 hover:text-[#F3E5C2] p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'bn' && settings.whatsapp_menu_intro_bn
                  ? settings.whatsapp_menu_intro_bn
                  : settings.whatsapp_menu_intro ||
                    t(
                      'Select a destination or topic to start a direct chat with our counsellors.',
                      'আমাদের কাউন্সেলরদের সাথে সরাসরি কথা বলতে নিচের একটি বিষয় বেছে নিন।'
                    )}
              </p>

              <div className="space-y-1.5 pt-0.5 max-h-64 overflow-y-auto">
                {menuOptions.map((opt) => (
                  <a
                    key={opt.id}
                    href={buildWaUrl(opt.msg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-[#0F1E36] bg-[#F8FAFC] hover:bg-[#F3E5C2]/35 hover:border-[#D49B2A]/60 border border-slate-200/80 rounded-lg transition-colors"
                  >
                    <span className="truncate">{opt.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#9A6D14]" aria-hidden="true" />
                  </a>
                ))}
              </div>

              {settings.phone && (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{t('Direct Hotline', 'সরাসরি হটলাইন')}</span>
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 font-mono text-[#0F1E36] hover:text-[#9A6D14]"
                  >
                    <PhoneCall className="w-3 h-3" aria-hidden="true" />
                    {lang === 'bn' && settings.phone_bn ? settings.phone_bn : settings.phone}
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('Open WhatsApp Desk', 'হোয়াটসঅ্যাপ ডেস্ক খুলুন')}
        className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
      >
        <MessageCircle className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t('WhatsApp Desk', 'হোয়াটসঅ্যাপ')}</span>
      </button>
    </div>
  );
}
