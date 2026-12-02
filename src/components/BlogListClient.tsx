'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import BrandMediaSurface from './BrandMediaSurface';
import type { BlogPost } from '@/lib/types';

export function BlogListClient({ blogs }: { blogs: BlogPost[] }) {
  const { lang, t } = useLanguage();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(blogs.map((b) => b.category).filter(Boolean)))],
    [blogs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blogs.filter((b) => {
      if (category !== 'All' && b.category !== category) return false;
      if (!q) return true;
      return (
        b.title_en.toLowerCase().includes(q) ||
        (b.title_bn || '').toLowerCase().includes(q) ||
        b.excerpt_en.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [blogs, category, query]);

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14] mb-2">
              {t('Knowledge Hub & Visa Guides', 'ইমিগ্রেশন গাইড ও প্রবন্ধ')}
            </p>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0F1E36] text-balance mb-3">
              {t('Study & Work Visa Guides', 'স্টাডি ও ওয়ার্ক ভিসা গাইডলাইন')}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              {t(
                'Research-backed checklists, legalization procedures, and embassy compliance articles.',
                'সত্যায়ন প্রক্রিয়া, ডকুমেন্ট চেকলিস্ট ও দূতাবাস কমপ্লায়েন্স বিষয়ক বিস্তারিত গাইড।'
              )}
            </p>
          </div>

          {blogs.length > 0 && (
            <div className="relative w-full lg:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={t('Search guides', 'গাইড খুঁজুন')}
                placeholder={t('Search guides & checklists...', 'গাইড বা চেকলিস্ট খুঁজুন...')}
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
                {cat === 'All' ? t('All Guides', 'সব গাইড') : cat}
              </button>
            ))}
          </div>
        )}

        {blogs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#D49B2A] mx-auto" aria-hidden="true" />
            <p className="text-base font-medium text-[#0F1E36]">
              {t('No guides published yet.', 'এখনও কোনো গাইড প্রকাশিত হয়নি।')}
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {t(
                'Check back soon for embassy checklists and visa updates, or book a free consultation directly.',
                'শীঘ্রই নতুন ভিসা গাইড ও চেকলিস্ট প্রকাশিত হবে। জরুরি প্রয়োজনে ফ্রি অ্যাসেসমেন্ট বুক করুন।'
              )}
            </p>
            <Link
              href="/apply"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors"
            >
              {t('Book Free Assessment', 'ফ্রি অ্যাসেসমেন্ট বুক করুন')}
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            {t('No guides match your search criteria.', 'আপনার সার্চের সাথে কোনো গাইড মেলেনি।')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#D49B2A]/60 hover:shadow-md transition-all"
              >
                <div className="relative h-48 w-full overflow-hidden">
                  <BrandMediaSurface
                    src={post.cover_image_url}
                    alt={post.title_en}
                    variant="blog-card"
                    eyebrow={post.category}
                    title={lang === 'bn' && post.title_bn ? post.title_bn : post.title_en}
                    className="h-full w-full"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-[#9A6D14]">{post.category}</span>
                      <span className="font-mono">{post.published_at}</span>
                    </div>
                    <h2 className="text-lg font-medium text-[#0F1E36] group-hover:text-[#9A6D14] transition-colors leading-snug">
                      {lang === 'bn' && post.title_bn ? post.title_bn : post.title_en}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {lang === 'bn' && post.excerpt_bn ? post.excerpt_bn : post.excerpt_en}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F1E36] group-hover:text-[#9A6D14]">
                    {t('Read Full Guide', 'বিস্তারিত পড়ুন')}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
