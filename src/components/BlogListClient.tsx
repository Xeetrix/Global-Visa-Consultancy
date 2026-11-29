'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { ResilientImage } from './ResilientImage';
import type { BlogPost } from '@/lib/types';

export function BlogListClient({ blogs }: { blogs: BlogPost[] }) {
  const { t } = useLanguage();

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[1120px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-slate-500 mb-3">
            {t('Knowledge Base & Immigration Guides', 'ভিসা গাইড ও প্রবন্ধ')}
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-3">
            {t('Visa Insights & Documentation Playbooks', 'ভিসা প্রসেসিং ও ডকুমেন্টেশন গাইড')}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t(
              'Actionable checklists published by our country specialists and updated directly from our editorial desk.',
              'আমাদের দেশভিত্তিক কাউন্সিলরদের তৈরি বাস্তবভিত্তিক চেকলিস্ট ও গাইডলাইন।'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {blogs.map((post) => (
            <article
              key={post.slug}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-52 w-full border-b border-slate-200 bg-[#0B1F3A]">
                  <ResilientImage
                    src={post.cover_image_url}
                    alt={post.title_en}
                    fallbackTitle={post.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                    <span>{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{post.published_at}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.author_name}</span>
                  </div>
                  <Link href={`/blog/${post.slug}`}>
                    <h2 className="text-2xl font-medium text-[#0B1F3A] hover:text-[#1D4ED8] mb-3">
                      {t(post.title_en, post.title_bn)}
                    </h2>
                  </Link>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {t(post.excerpt_en, post.excerpt_bn)}
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-[#F8F9FA]/60">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:underline"
                >
                  {t('Read Article', 'সম্পূর্ণ প্রবন্ধ পড়ুন')}
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
