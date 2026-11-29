'use client';

import { useState } from 'react';
import { MessageCircle, X, ArrowUpRight } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { normalizeDigits } from '@/lib/security';
import type { SiteSettings } from '@/lib/types';

interface WhatsAppWidgetProps {
  settings: SiteSettings;
}

export function WhatsAppWidget({ settings }: WhatsAppWidgetProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const phoneDigits = normalizeDigits(settings.whatsapp_number || settings.phone);
  const buildWaUrl = (message: string) =>
    `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;

  const menuOptions = [
    {
      num: '1',
      label: t('1. South Korea (D-2 / D-4 / E-7)', '১. দক্ষিণ কোরিয়া (D-2 / D-4 / E-7)'),
      msg: '1 — Hello, I would like information about South Korea study/work visa programs.',
    },
    {
      num: '2',
      label: t('2. Europe (Germany / Schengen)', '২. ইউরোপ (জার্মানি / শেনজেন)'),
      msg: '2 — Hello, I would like information about Europe study or Germany Opportunity Card visas.',
    },
    {
      num: '3',
      label: t('3. United Kingdom (Study / Skilled Work)', '৩. যুক্তরাজ্য (স্টাডি / স্কিল্ড ওয়ার্ক)'),
      msg: '3 — Hello, I would like information about UK Student or Skilled Worker visas.',
    },
  ];

  return (
    <div className="no-print fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp quick visa menu"
          className="w-80 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
        >
          <div className="bg-[#0B1F3A] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">
                {t('WhatsApp Quick Menu', 'হোয়াটসঅ্যাপ কুইক মেনু')}
              </p>
              <p className="text-xs text-slate-300">
                {t(settings.company_name, settings.company_name_bn)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp menu"
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              {t(settings.whatsapp_menu_intro, settings.whatsapp_menu_intro_bn)}
            </p>

            <div className="space-y-2">
              {menuOptions.map((opt) => (
                <a
                  key={opt.num}
                  href={buildWaUrl(opt.msg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-[#0B1F3A] bg-[#F8F9FA] hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
                >
                  <span>{opt.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>

            <a
              href={buildWaUrl('Hello, I want to book a free visa assessment consultation.')}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center py-2 px-3 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md transition-colors"
            >
              {t('Chat Directly on WhatsApp', 'সরাসরি হোয়াটসঅ্যাপে মেসেজ দিন')}
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#16A34A] hover:bg-[#15803D] shadow-md rounded-md transition-colors cursor-pointer whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4" aria-hidden="true" />
        <span>WhatsApp</span>
      </button>
    </div>
  );
}
