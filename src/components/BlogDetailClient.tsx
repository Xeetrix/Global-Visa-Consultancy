'use client';

import { useState } from 'react';
import Link from 'next/link';
import Markdown from 'react-markdown';
import { ArrowLeft, ArrowRight, Check, Clock, Copy } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import BrandMediaSurface from './BrandMediaSurface';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import type { BlogPost } from '@/lib/types';

export function BlogDetailClient({
  post,
  relatedPosts = [],
}: {
  post: BlogPost;
  relatedPosts?: BlogPost[];
}) {
  const { lang, t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const title = lang === 'bn' && post.title_bn ? post.title_bn : post.title_en;
  const content = lang === 'bn' && post.content_bn ? post.content_bn : post.content_en;
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(1, Math.ceil(wordCount / 180));

  const copyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <article className="py-14 lg:py-20 bg-white">
      <div className="max-w-[820px] mx-auto px-6 lg:px-10 space-y-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F1E36]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            {t('Back to Immigration Guides', 'সব গাইডে ফিরে যান')}
          </Link>

          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1E36] border border-slate-200 hover:border-[#D49B2A] rounded-md cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {copied ? t('Link Copied', 'লিংক কপি হয়েছে') : t('Share Guide', 'লিংক কপি')}
          </button>
        </div>

        <header className="space-y-4 border-b border-slate-200 pb-8">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="font-semibold text-[#9A6D14]">{post.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{post.published_at}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {readMins} {t('min read', 'মিনিট পাঠ')}
            </span>
            {post.author_name && (
              <>
                <span aria-hidden="true">·</span>
                <span>{post.author_name}</span>
              </>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0F1E36] text-balance leading-[1.18]">
            {title}
          </h1>
        </header>

        {normalizeDriveImageUrl(post.cover_image_url) && (
          <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-slate-200">
            <BrandMediaSurface
              src={post.cover_image_url}
              alt={title}
              variant="blog-hero"
              priority
              eyebrow={post.category}
              title={title}
              className="h-full w-full"
            />
          </div>
        )}

        {/* Real Markdown Rendering (headings, bold, lists, links, blockquotes) */}
        <div
          className="text-base text-[#1E293B] leading-8 space-y-5
            [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-medium [&_h2]:text-[#0F1E36] [&_h2]:mt-8 [&_h2]:mb-3
            [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-medium [&_h3]:text-[#0F1E36] [&_h3]:mt-6 [&_h3]:mb-2
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2
            [&_strong]:font-semibold [&_strong]:text-[#0F1E36]
            [&_blockquote]:border-l-2 [&_blockquote]:border-[#D49B2A] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-slate-600
            [&_a]:text-[#9A6D14] [&_a]:underline [&_a]:underline-offset-4"
        >
          <Markdown>{content}</Markdown>
        </div>

        {/* Assessment Callout */}
        <div className="mt-10 p-6 sm:p-8 bg-[#F8FAFC] border border-[#F3E5C2] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-medium text-[#0F1E36]">
              {t('Need a tailored checklist for your profile?', 'আপনার প্রোফাইল অনুযায়ী চেকলিস্ট প্রয়োজন?')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t(
                'Book a free assessment and our counsellors will review your documents.',
                'ফ্রি অ্যাসেসমেন্ট বুক করুন, আমাদের কাউন্সেলর আপনার ডকুমেন্ট যাচাই করে দেবেন।'
              )}
            </p>
          </div>
          <Link
            href="/apply"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors shrink-0"
          >
            {t('Free Assessment', 'ফ্রি অ্যাসেসমেন্ট')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Related Guides */}
        {relatedPosts.length > 0 && (
          <section className="pt-8 border-t border-slate-200 space-y-4">
            <h2 className="text-lg font-medium text-[#0F1E36]">
              {t('More Immigration Guides', 'আরও ইমিগ্রেশন গাইড')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/blog/${rel.slug}`}
                  className="group p-4 bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#D49B2A]/60 rounded-lg transition-all space-y-2"
                >
                  <p className="text-[11px] font-semibold text-[#9A6D14]">{rel.category}</p>
                  <h3 className="text-sm font-medium text-[#0F1E36] group-hover:text-[#9A6D14] line-clamp-2 leading-snug">
                    {lang === 'bn' && rel.title_bn ? rel.title_bn : rel.title_en}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-400">{rel.published_at}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
