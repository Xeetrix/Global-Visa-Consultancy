'use client';

import { useMemo, useState } from 'react';
import { Bell, ExternalLink, Pin, Search } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { sanitizeExternalUrl } from '@/lib/security';
import type { NoticeItem } from '@/lib/types';

export function NoticesClient({ notices }: { notices: NoticeItem[] }) {
  const { lang, t } = useLanguage();
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(notices.map((n) => n.category).filter(Boolean)))],
    [notices]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notices.filter((n) => {
      if (category !== 'All' && n.category !== category) return false;
      if (!q) return true;
      return (
        n.title_en.toLowerCase().includes(q) ||
        (n.title_bn || '').toLowerCase().includes(q) ||
        n.summary_en.toLowerCase().includes(q) ||
        (n.summary_bn || '').toLowerCase().includes(q)
      );
    });
  }, [notices, category, query]);

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[1040px] mx-auto px-6 lg:px-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14] mb-2">
              {t('Official Announcements & Circulars', 'অফিশিয়াল নোটিশ ও সার্কুলার')}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0F1E36] text-balance mb-3">
              {t('Embassy Notices & Intake Deadlines', 'দূতাবাস আপডেট ও ইনটেক সময়সীমা')}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              {t(
                'Verified embassy rule changes, apostille windows, and admission cut-off dates published by our advisory desk.',
                'আমাদের অ্যাডভাইজরি ডেস্ক থেকে প্রকাশিত সর্বশেষ দূতাবাস আপডেট, অ্যাপোস্টিল ও ভর্তির শেষ তারিখ।'
              )}
            </p>
          </div>

          {notices.length > 0 && (
            <div className="relative w-full lg:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={t('Search notices', 'নোটিশ খুঁজুন')}
                placeholder={t('Search notices...', 'নোটিশ খুঁজুন...')}
                className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
              />
            </div>
          )}
        </div>

        {categories.length > 2 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#0F1E36] text-[#F3E5C2]'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F1E36] hover:border-[#D49B2A]/60'
                }`}
              >
                {cat === 'All' ? t('All Notices', 'সব নোটিশ') : cat}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-4">
          {notices.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2.5">
              <Bell className="w-7 h-7 text-[#D49B2A] mx-auto" aria-hidden="true" />
              <p className="text-base font-medium text-[#0F1E36]">
                {t('No notices published right now.', 'বর্তমানে কোনো নোটিশ প্রকাশিত নেই।')}
              </p>
              <p className="text-sm text-slate-500">
                {t(
                  'Enable browser notifications to receive instant alerts when new embassy circulars are posted.',
                  'নতুন সার্কুলার প্রকাশিত হওয়ার সাথে সাথেই জানতে ব্রাউজার নোটিফিকেশন চালু রাখুন।'
                )}
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              {t('No notices match your filter.', 'আপনার সার্চের সাথে কোনো নোটিশ মেলেনি।')}
            </div>
          ) : (
            filtered.map((notice) => {
              const safeAttachment = sanitizeExternalUrl(notice.attachment_drive_url);
              return (
                <article
                  key={notice.notice_id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 hover:border-[#D49B2A]/60 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2.5">
                      {notice.is_pinned && (
                        <span className="inline-flex items-center gap-1 text-[#9A6D14] font-semibold">
                          <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                          {t('Pinned', 'পিনকৃত')}
                        </span>
                      )}
                      <span className="font-medium text-[#0F1E36]">{notice.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{notice.notice_id}</span>
                    </div>
                    <span className="font-mono">{notice.publish_date}</span>
                  </div>

                  <h2 className="text-xl font-medium text-[#0F1E36] leading-snug">
                    {lang === 'bn' && notice.title_bn ? notice.title_bn : notice.title_en}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {lang === 'bn' && notice.summary_bn ? notice.summary_bn : notice.summary_en}
                  </p>

                  {safeAttachment && (
                    <div className="pt-2">
                      <a
                        href={safeAttachment}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6D14] hover:underline"
                      >
                        {t('View Circular Attachment (PDF)', 'সার্কুলার সংযুক্তি দেখুন (PDF)')}
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
