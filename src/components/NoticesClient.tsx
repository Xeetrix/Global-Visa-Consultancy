'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { sanitizeExternalUrl } from '@/lib/security';
import type { NoticeItem } from '@/lib/types';

export function NoticesClient({ notices }: { notices: NoticeItem[] }) {
  const { t } = useLanguage();
  const [category, setCategory] = useState('All');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(notices.map((n) => n.category).filter(Boolean)))],
    [notices]
  );

  const visible = useMemo(() => {
    const list = category === 'All' ? notices : notices.filter((n) => n.category === category);
    return [...list].sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));
  }, [notices, category]);

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[1040px] mx-auto px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-3">
              {t('Official Announcements', 'অফিশিয়াল ঘোষণা ও সার্কুলার')}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A]">
              {t('Notices & Embassy Circulars', 'নোটিশ ও অ্যাম্বাসি সার্কুলার')}
            </h1>
          </div>

          <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-md self-start md:self-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer transition-colors ${
                  category === cat
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {visible.map((item) => {
            const attachment = sanitizeExternalUrl(item.attachment_drive_url);
            return (
              <article
                key={item.notice_id}
                className="bg-white border border-slate-200 rounded-lg p-6"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                  <span className="font-mono">{item.publish_date}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                  {item.is_pinned && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#1D4ED8]">{t('Pinned', 'পিনকৃত')}</span>
                    </>
                  )}
                </div>
                <h2 className="text-xl font-medium text-[#0B1F3A] mb-2">
                  {t(item.title_en, item.title_bn)}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  {t(item.summary_en, item.summary_bn)}
                </p>
                {attachment && (
                  <a
                    href={attachment}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                  >
                    {t('View Circular Attachment (Google Drive)', 'সার্কুলার ফাইল দেখুন (Google Drive)')}
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
