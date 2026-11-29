'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { ResilientImage } from './ResilientImage';
import type { BlogPost } from '@/lib/types';

export function BlogDetailClient({ post }: { post: BlogPost }) {
  const { t } = useLanguage();
  const paragraphs = t(post.content_en, post.content_bn).split(/\n\n+/).filter(Boolean);

  return (
    <article className="py-12 lg:py-16">
      <div className="max-w-[820px] mx-auto px-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#0B1F3A] mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t('Back to Visa Guides', 'সব প্রবন্ধে ফিরে যান')}
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
          <span>{post.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{post.published_at}</span>
          <span aria-hidden="true">·</span>
          <span>{post.author_name}</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-6">
          {t(post.title_en, post.title_bn)}
        </h1>

        <div className="h-64 sm:h-80 rounded-lg overflow-hidden border border-slate-200 mb-8 bg-[#0B1F3A]">
          <ResilientImage
            src={post.cover_image_url}
            alt={post.title_en}
            fallbackTitle={post.category}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-5 text-base text-slate-700 leading-relaxed pb-10 border-b border-slate-200">
          {paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="mt-8 bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0B1F3A]">
              {t('Need personalized guidance on this pathway?', 'এই বিষয়ে সরাসরি পরামর্শ চান?')}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {t('Book a free assessment with our specialist desk.', 'আমাদের কাউন্সিলরের সাথে ফ্রি অ্যাসেসমেন্ট বুক করুন।')}
            </p>
          </div>
          <Link
            href="/apply"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap"
          >
            {t('Free Assessment', 'ফ্রি অ্যাসেসমেন্ট')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
