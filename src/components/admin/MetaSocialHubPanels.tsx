'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe2,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { ConfirmDialogOptions } from '../ConfirmDialog';
import MediaUploader from './MediaUploader';
import { DEFAULT_BRAND_LOGO } from '@/lib/brand';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import type {
  MetaChannelReadiness,
  MetaCommentItem,
  MetaLivePost,
  MetaOverviewResponse,
} from '@/lib/metaHub';
import type { BlogPost, CountryProgram, NoticeItem, SiteSettings } from '@/lib/types';

export type MetaFetchFn = <T>(url: string) => Promise<T | null>;
export type MetaPostFn = (
  action: string,
  payload: Record<string, unknown>,
  successMessage?: string
) => Promise<{ ok: boolean; data?: unknown; message?: string; error?: string }>;

function formatShortDate(iso: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

// ============================================================
// SUB-TAB 1: OVERVIEW & MODERN PAGE INSIGHTS
// ============================================================
export function MetaOverviewPanel({
  overview,
  loading,
  rangeDays,
  onChangeRange,
  onOpenPostComments,
  lang,
}: {
  overview: MetaOverviewResponse | null;
  loading: boolean;
  rangeDays: 7 | 28 | 90;
  onChangeRange: (r: 7 | 28 | 90) => void;
  onOpenPostComments: (post: MetaLivePost) => void;
  lang: 'en' | 'bn';
}) {
  const bn = lang === 'bn';

  const chartMeta = useMemo(() => {
    const series = overview?.series || [];
    if (series.length === 0) return null;
    const maxVal = Math.max(
      1,
      ...series.map((p) => Math.max(p.views, p.engagements, p.visits))
    );
    const width = 640;
    const height = 160;
    const padX = 12;
    const padY = 14;
    const stepX = series.length > 1 ? (width - padX * 2) / (series.length - 1) : 0;

    const toPoints = (getter: (p: (typeof series)[number]) => number) =>
      series
        .map((p, idx) => {
          const x = padX + idx * stepX;
          const y = height - padY - (getter(p) / maxVal) * (height - padY * 2);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    return {
      width,
      height,
      viewsLine: toPoints((p) => p.views),
      engagementsLine: toPoints((p) => p.engagements),
      firstDate: series[0]?.date || '',
      lastDate: series[series.length - 1]?.date || '',
      maxVal,
    };
  }, [overview]);

  if (loading && !overview) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-52 rounded-lg bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const kpis = overview?.kpis || {
    followers: 0,
    mediaViews: 0,
    pageVisits: 0,
    engagements: 0,
    postsCount: 0,
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Range Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F1E36]">
            {bn ? 'ফেসবুক পেজ ইনসাইটস ও পারফরম্যান্স' : 'Facebook Page Insights & Performance'}
          </h3>
          <p className="text-slate-500 mt-0.5">
            {bn
              ? 'Meta Graph API v22.0+ লাইভ অ্যানালিটিক্স ও সাম্প্রতিক পোস্টের এনগেজমেন্ট'
              : 'Live Meta Graph API v22.0+ analytics and recent post engagement'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {([7, 28, 90] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChangeRange(r)}
              className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rangeDays === r
                  ? 'bg-[#0F1E36] text-[#F3E5C2]'
                  : 'text-slate-600 hover:text-[#0F1E36]'
              }`}
            >
              {bn ? `গত ${r} দিন` : `Last ${r}d`}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">{bn ? 'মোট পেজ ফলোয়ার' : 'Total Page Followers'}</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-1">
            {kpis.followers.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {overview?.readiness.instagramConnected
              ? `IG: ${(overview.readiness.instagram?.followersCount || 0).toLocaleString('en-US')}`
              : bn
              ? 'Instagram যুক্ত করলে একসাথে দেখাবে'
              : 'IG auto-syncs once linked'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">
            {bn ? `মিডিয়া ভিউ (${rangeDays} দিন)` : `Media Views (${rangeDays}d)`}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-1">
            {kpis.mediaViews.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {bn ? 'আধুনিক page_media_view মেট্রিক' : 'Modern v22.0 media_view metric'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">
            {bn ? `পোস্ট এনগেজমেন্ট (${rangeDays} দিন)` : `Post Engagements (${rangeDays}d)`}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#9A6D14] mt-1">
            {kpis.engagements.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {bn ? 'রিঅ্যাকশন · কমেন্ট · শেয়ার' : 'Reactions · Comments · Shares'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">
            {bn ? `পেজ ভিজিট (${rangeDays} দিন)` : `Page Profile Visits (${rangeDays}d)`}
          </p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-1">
            {kpis.pageVisits.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            <span className="font-mono tabular-nums">{kpis.postsCount}</span>{' '}
            {bn ? 'টি সাম্প্রতিক পোস্ট' : 'recent live posts'}
          </p>
        </div>
      </div>

      {/* Daily Trend Chart */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h4 className="text-xs font-semibold text-[#0F1E36]">
            {bn ? 'দৈনিক ভিউ ও এনগেজমেন্ট ট্রেন্ড' : 'Daily Views & Engagement Trend'}
          </h4>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#0F1E36] inline-block" />
              {bn ? 'মিডিয়া ভিউ' : 'Media Views'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-[#D49B2A] inline-block" />
              {bn ? 'এনগেজমেন্ট' : 'Engagements'}
            </span>
          </div>
        </div>

        {chartMeta ? (
          <div>
            <svg
              viewBox={`0 0 ${chartMeta.width} ${chartMeta.height}`}
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label="Daily Page Views and Engagements Chart"
            >
              <line
                x1="12"
                y1={chartMeta.height - 14}
                x2={chartMeta.width - 12}
                y2={chartMeta.height - 14}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <polyline
                fill="none"
                stroke="#0F1E36"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartMeta.viewsLine}
              />
              <polyline
                fill="none"
                stroke="#D49B2A"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartMeta.engagementsLine}
              />
            </svg>
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>{chartMeta.firstDate}</span>
              <span>
                Peak: {chartMeta.maxVal.toLocaleString('en-US')}
              </span>
              <span>{chartMeta.lastDate}</span>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-slate-500">
            {overview?.insightsNotice ||
              (bn
                ? 'নতুন পেজে ভিজিটর ও পোস্ট ভিউ শুরু হলেই এখানে দৈনিক গ্রাফ দেখাবে।'
                : 'Daily trend lines will populate automatically as your Page receives views and interactions.')}
          </div>
        )}
      </div>

      {/* Top Performing Recent Posts Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
          <h4 className="font-semibold text-[#0F1E36]">
            {bn ? 'শীর্ষ পারফর্মিং সাম্প্রতিক পোস্ট' : 'Top Performing Recent Posts'}
          </h4>
          <span className="font-mono text-[11px] text-slate-500">
            {overview?.topPosts.length || 0} {bn ? 'টি পোস্ট' : 'posts'}
          </span>
        </div>

        {!overview || overview.topPosts.length === 0 ? (
          <div className="p-6 text-center text-slate-500">
            {bn
              ? 'এখনো কোনো পাবলিশ করা পোস্ট পাওয়া যায়নি। "পোস্ট ও শিডিউলিং" ট্যাব থেকে আপনার প্রথম পোস্ট প্রকাশ করুন।'
              : 'No published posts found yet. Use the Composer & Schedule tab to publish your first post.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">{bn ? 'পোস্ট' : 'Post'}</th>
                  <th className="px-4 py-2.5 font-medium text-right">{bn ? 'রিঅ্যাকশন' : 'Reactions'}</th>
                  <th className="px-4 py-2.5 font-medium text-right">{bn ? 'কমেন্ট' : 'Comments'}</th>
                  <th className="px-4 py-2.5 font-medium text-right">{bn ? 'শেয়ার' : 'Shares'}</th>
                  <th className="px-4 py-2.5 font-medium text-right">{bn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.topPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#F8FAFC]/70">
                    <td className="px-4 py-3 max-w-md">
                      <p className="text-[#0F1E36] font-medium line-clamp-1">{post.message}</p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {post.platform} · {formatShortDate(post.createdTime)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F1E36]">
                      {post.reactionsCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F1E36]">
                      {post.commentsCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F1E36]">
                      {post.sharesCount}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenPostComments(post)}
                          className="text-[#9A6D14] hover:underline font-semibold cursor-pointer"
                        >
                          {bn ? 'কমেন্ট দেখুন' : 'Comments'}
                        </button>
                        {post.permalinkUrl && (
                          <a
                            href={post.permalinkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-slate-500 hover:text-[#0F1E36]"
                          >
                            {bn ? 'দেখুন' : 'View'}
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// SUB-TAB 2: MULTI-PLATFORM COMPOSER, CMS QUICK-FILL & SCHEDULER
// ============================================================
export function MetaComposerPanel({
  token,
  readiness,
  scheduledPosts,
  countries,
  blogs,
  notices,
  settings,
  canPublish,
  onMetaPost,
  onRefreshFeed,
  onRequestConfirm,
  lang,
}: {
  token: string;
  readiness: MetaChannelReadiness | null;
  scheduledPosts: MetaLivePost[];
  countries: CountryProgram[];
  blogs: BlogPost[];
  notices: NoticeItem[];
  settings: SiteSettings;
  canPublish: boolean;
  onMetaPost: MetaPostFn;
  onRefreshFeed: () => Promise<void>;
  onRequestConfirm: (opts: ConfirmDialogOptions) => Promise<boolean>;
  lang: 'en' | 'bn';
}) {
  const bn = lang === 'bn';
  const [fbEnabled, setFbEnabled] = useState(true);
  const [igEnabled, setIgEnabled] = useState(false);
  const [customPerPlatform, setCustomPerPlatform] = useState(false);
  const [title, setTitle] = useState('');
  const [fbCaption, setFbCaption] = useState('');
  const [igCaption, setIgCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [mode, setMode] = useState<'publish_now' | 'schedule'>('publish_now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const brandLogo = normalizeDriveImageUrl(settings.logo_url) || DEFAULT_BRAND_LOGO;
  const pageName = readiness?.page?.name || settings.company_name || 'Wasia World';

  const handleQuickFill = (val: string) => {
    if (!val) return;
    const [kind, id] = val.split('::');
    if (kind === 'country') {
      const c = countries.find((item) => item.slug === id);
      if (!c) return;
      const url = `${siteOrigin}/countries/${c.slug}`;
      setTitle(`${c.name_en} Visa Programs`);
      setLinkUrl(url);
      if (c.cover_image_url) setImageUrl(c.cover_image_url);
      const caption = [
        `🌍 ${c.name_en}${c.name_bn ? ` (${c.name_bn})` : ''} — ${c.visa_types}`,
        c.short_summary_en || c.short_summary_bn,
        `Full requirements, processing time & FAQs:\n${url}`,
        `— ${pageName}`,
      ]
        .filter(Boolean)
        .join('\n\n');
      setFbCaption(caption);
      setIgCaption(caption);
    } else if (kind === 'blog') {
      const b = blogs.find((item) => item.slug === id);
      if (!b) return;
      const url = `${siteOrigin}/blog/${b.slug}`;
      setTitle(b.title_en);
      setLinkUrl(url);
      if (b.cover_image_url) setImageUrl(b.cover_image_url);
      const caption = [
        `📘 ${b.title_en}`,
        b.title_bn,
        b.excerpt_en || b.excerpt_bn,
        `Read full guide:\n${url}`,
        `— ${pageName}`,
      ]
        .filter(Boolean)
        .join('\n\n');
      setFbCaption(caption);
      setIgCaption(caption);
    } else if (kind === 'notice') {
      const n = notices.find((item) => item.notice_id === id);
      if (!n) return;
      const url = `${siteOrigin}/notices`;
      setTitle(n.title_en);
      setLinkUrl(url);
      const caption = [
        `📢 ${n.title_en}`,
        n.title_bn,
        n.summary_en || n.summary_bn,
        `Details:\n${url}`,
        `— ${pageName}`,
      ]
        .filter(Boolean)
        .join('\n\n');
      setFbCaption(caption);
      setIgCaption(caption);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const platforms: ('Facebook' | 'Instagram')[] = [];
    if (fbEnabled) platforms.push('Facebook');
    if (igEnabled) platforms.push('Instagram');

    if (platforms.length === 0) return;

    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title:
        mode === 'schedule'
          ? bn
            ? 'Meta-তে পোস্ট শিডিউল করবেন?'
            : 'Schedule Post on Meta?'
          : bn
          ? `${platforms.join(' ও ')}-এ এখনই পাবলিশ করবেন?`
          : `Publish Now to ${platforms.join(' & ')}?`,
      description:
        mode === 'schedule'
          ? bn
            ? `পোস্টটি নির্ধারিত সময় (${scheduledAt}) অনুযায়ী Meta সার্ভারে শিডিউল হবে।`
            : `This post will be queued natively on Meta for ${scheduledAt}.`
          : bn
          ? `"${title || fbCaption.slice(0, 50)}" সরাসরি লাইভ প্রকাশ হবে।`
          : `"${title || fbCaption.slice(0, 50)}" will be published live immediately.`,
      confirmLabel:
        mode === 'schedule'
          ? bn
            ? 'হ্যাঁ, শিডিউল করুন'
            : 'Schedule Now'
          : bn
          ? 'হ্যাঁ, পাবলিশ করুন'
          : 'Publish Live',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;

    setSubmitting(true);
    const res = await onMetaPost('publish_post', {
      platforms,
      title: title.trim() || fbCaption.slice(0, 70),
      facebookCaption: fbCaption,
      instagramCaption: customPerPlatform ? igCaption : fbCaption,
      imageUrl,
      linkUrl,
      mode,
      scheduledAt: mode === 'schedule' ? scheduledAt : undefined,
    });
    setSubmitting(false);

    if (res.ok) {
      setTitle('');
      setFbCaption('');
      setIgCaption('');
      setImageUrl('');
      setLinkUrl('');
      setScheduledAt('');
      await onRefreshFeed();
    }
  };

  const handleCancelScheduled = async (post: MetaLivePost) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: bn ? 'শিডিউল করা পোস্ট বাতিল করবেন?' : 'Cancel Scheduled Post?',
      description: bn
        ? 'এই শিডিউল করা পোস্টটি Meta থেকে স্থায়ীভাবে মুছে ফেলা হবে।'
        : 'This scheduled post will be permanently deleted from your Meta Page queue.',
      confirmLabel: bn ? 'হ্যাঁ, বাতিল করুন' : 'Delete Scheduled Post',
      cancelLabel: bn ? 'থাকুক' : 'Keep',
    });
    if (!confirmed) return;
    const res = await onMetaPost('delete_post', { postId: post.id }, 'Scheduled post removed.');
    if (res.ok) await onRefreshFeed();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
      {/* Left 7 Cols: Composer Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#0F1E36]">
              {bn ? 'মাল্টি-প্ল্যাটফর্ম পোস্ট কম্পোজার' : 'Multi-Platform Post Composer'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {bn
                ? 'একই জায়গা থেকে Facebook ও Instagram-এ পাবলিশ বা শিডিউল করুন'
                : 'Publish immediately or schedule natively on Meta from one editor'}
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={customPerPlatform}
              onChange={(e) => setCustomPerPlatform(e.target.checked)}
              className="accent-[#0F1E36]"
            />
            <span>{bn ? 'আলাদা ক্যাপশন লিখুন' : 'Customize per platform'}</span>
          </label>
        </div>

        {/* Channel Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFbEnabled((v) => !v)}
            className={`min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md border font-medium transition-colors cursor-pointer ${
              fbEnabled
                ? 'bg-[#0F1E36] text-[#F3E5C2] border-[#0F1E36]'
                : 'bg-white text-slate-600 border-slate-300'
            }`}
          >
            {fbEnabled && <Check className="w-3.5 h-3.5 text-[#D49B2A]" />}
            <span>Facebook Page</span>
          </button>

          <button
            type="button"
            onClick={() => setIgEnabled((v) => !v)}
            disabled={!readiness?.instagramConnected}
            className={`min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md border font-medium transition-colors ${
              !readiness?.instagramConnected
                ? 'bg-[#F8FAFC] text-slate-400 border-slate-200 cursor-not-allowed'
                : igEnabled
                ? 'bg-[#0F1E36] text-[#F3E5C2] border-[#0F1E36] cursor-pointer'
                : 'bg-white text-slate-600 border-slate-300 cursor-pointer'
            }`}
          >
            {igEnabled && readiness?.instagramConnected && (
              <Check className="w-3.5 h-3.5 text-[#D49B2A]" />
            )}
            <span>
              Instagram Business{' '}
              {!readiness?.instagramConnected && (bn ? '(লিংক করলে চালু হবে)' : '(Auto-enables when linked)')}
            </span>
          </button>
        </div>

        {/* Quick Fill from Website CMS */}
        <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F1E36] shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#D49B2A]" aria-hidden="true" />
            {bn ? 'ওয়েবসাইট CMS থেকে অটো-ফিল:' : 'Quick Fill from CMS:'}
          </span>
          <select
            aria-label="Quick fill from website CMS"
            defaultValue=""
            onChange={(e) => {
              handleQuickFill(e.target.value);
              e.target.value = '';
            }}
            className="flex-1 h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs text-[#1E293B]"
          >
            <option value="">
              {bn ? 'দেশ, ব্লগ বা নোটিশ সিলেক্ট করুন...' : 'Pick a Country, Blog Guide, or Notice...'}
            </option>
            {countries.length > 0 && (
              <optgroup label={bn ? 'দেশসমূহ' : 'Countries'}>
                {countries.map((c) => (
                  <option key={c.slug} value={`country::${c.slug}`}>
                    {c.name_en} ({c.visa_types})
                  </option>
                ))}
              </optgroup>
            )}
            {blogs.length > 0 && (
              <optgroup label={bn ? 'ব্লগ গাইডস' : 'Blog Guides'}>
                {blogs.map((b) => (
                  <option key={b.slug} value={`blog::${b.slug}`}>
                    {b.title_en}
                  </option>
                ))}
              </optgroup>
            )}
            {notices.length > 0 && (
              <optgroup label={bn ? 'নোটিশ' : 'Notices'}>
                {notices.map((n) => (
                  <option key={n.notice_id} value={`notice::${n.notice_id}`}>
                    {n.title_en}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Internal Title & Link */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-[#0F1E36] mb-1">
              {bn ? 'ক্যাম্পেইন শিরোনাম (ক্যালেন্ডারের জন্য)' : 'Campaign Title (for Calendar)'}
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={bn ? 'যেমন: জার্মানি স্টুডেন্ট ভিসা আপডেট' : 'e.g., Germany Student Intake Open'}
              className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-[#0F1E36] mb-1">
              {bn ? 'ওয়েবসাইট লিংক (ঐচ্ছিক)' : 'Website CTA Link (optional)'}
            </label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://yourdomain.com/countries/..."
              className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {/* Captions */}
        <div>
          <label className="block font-medium text-[#0F1E36] mb-1">
            {customPerPlatform
              ? bn
                ? 'Facebook ক্যাপশন *'
                : 'Facebook Caption *'
              : bn
              ? 'পোস্ট ক্যাপশন *'
              : 'Post Caption *'}
          </label>
          <textarea
            required
            rows={5}
            value={fbCaption}
            onChange={(e) => setFbCaption(e.target.value)}
            placeholder={
              bn
                ? 'আপনার পোস্টের বিস্তারিত লিখুন (বাংলা বা ইংরেজি)...'
                : 'Write your engaging post copy in English or Bangla...'
            }
            className="w-full p-3 bg-[#F8FAFC] border border-slate-300 rounded-md leading-relaxed"
          />
        </div>

        {customPerPlatform && (
          <div>
            <label className="block font-medium text-[#0F1E36] mb-1">
              {bn ? 'Instagram ক্যাপশন (হ্যাশট্যাগসহ)' : 'Instagram Caption (with Hashtags)'}
            </label>
            <textarea
              rows={4}
              value={igCaption}
              onChange={(e) => setIgCaption(e.target.value)}
              placeholder="#StudyAbroad #VisaConsultancyBangladesh"
              className="w-full p-3 bg-[#F8FAFC] border border-slate-300 rounded-md leading-relaxed"
            />
          </div>
        )}

        {/* Creative Media Uploader */}
        <MediaUploader
          token={token}
          bucket="marketing"
          aspect="wide"
          label={bn ? 'পোস্টের ছবি / ব্যানার' : 'Post Image / Creative'}
          hint={
            bn
              ? 'সরাসরি ছবি আপলোড করুন অথবা পাবলিক HTTPS লিংক দিন (Instagram-এর জন্য ছবি বাধ্যতামূলক)।'
              : 'Upload to Google Drive or paste a public HTTPS image URL (required for Instagram).'
          }
          value={imageUrl}
          onChange={setImageUrl}
        />

        {/* Publish Mode & Schedule Time */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setMode('publish_now')}
                className={`min-h-[34px] px-3 py-1 rounded font-medium cursor-pointer ${
                  mode === 'publish_now'
                    ? 'bg-[#0F1E36] text-[#F3E5C2]'
                    : 'text-slate-600'
                }`}
              >
                {bn ? 'এখনই পাবলিশ' : 'Publish Now'}
              </button>
              <button
                type="button"
                onClick={() => setMode('schedule')}
                className={`min-h-[34px] px-3 py-1 rounded font-medium cursor-pointer ${
                  mode === 'schedule'
                    ? 'bg-[#0F1E36] text-[#F3E5C2]'
                    : 'text-slate-600'
                }`}
              >
                {bn ? 'Meta শিডিউল' : 'Schedule on Meta'}
              </button>
            </div>

            {mode === 'schedule' && (
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="h-9 px-2.5 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={!canPublish || submitting || (!fbEnabled && !igEnabled)}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {mode === 'schedule' ? (
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Send className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {submitting
                ? bn
                  ? 'প্রসেসিং...'
                  : 'Sending...'
                : mode === 'schedule'
                ? bn
                  ? 'Meta-তে শিডিউল করুন'
                  : 'Schedule Post'
                : bn
                ? 'সরাসরি পাবলিশ করুন'
                : 'Publish Live'}
            </span>
          </button>
        </div>
      </form>

      {/* Right 5 Cols: Live Preview + Scheduled Posts Queue */}
      <div className="lg:col-span-5 space-y-5">
        {/* Live Post Preview */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-[#0F1E36]">
              {bn ? 'লাইভ পোস্ট প্রিভিউ' : 'Live Post Preview'}
            </span>
            <span className="text-[11px] text-slate-400">
              {fbEnabled && igEnabled ? 'Facebook · Instagram' : fbEnabled ? 'Facebook' : 'Instagram'}
            </span>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={readiness?.page?.pictureUrl || brandLogo}
                alt={pageName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-200 bg-[#F8FAFC]"
              />
              <div>
                <p className="font-semibold text-[#0F1E36]">{pageName}</p>
                <p className="text-[11px] text-slate-400">
                  {mode === 'schedule' && scheduledAt
                    ? `Scheduled · ${scheduledAt.replace('T', ' ')}`
                    : bn
                    ? 'এখনই প্রকাশিত হবে · পাবলিক'
                    : 'Publishing Now · Public'}
                </p>
              </div>
            </div>

            <p className="text-xs text-[#1E293B] whitespace-pre-line leading-relaxed">
              {fbCaption ||
                (bn
                  ? 'বামপাশে ক্যাপশন লিখলে এখানে পোস্টের প্রিভিউ দেখাবে...'
                  : 'Your live caption preview will appear here as you compose...')}
            </p>

            {imageUrl ? (
              <div className="rounded-md overflow-hidden border border-slate-200 bg-[#091324] aspect-[16/10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={normalizeDriveImageUrl(imageUrl)}
                  alt="Post preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-slate-200 bg-[#F8FAFC] py-6 text-center text-slate-400 flex flex-col items-center gap-1">
                <ImageIcon className="w-5 h-5" aria-hidden="true" />
                <span>{bn ? 'ছবি যোগ করলে এখানে দেখাবে' : 'Attached image preview'}</span>
              </div>
            )}

            {linkUrl && (
              <p className="text-[11px] font-mono text-[#9A6D14] truncate">{linkUrl}</p>
            )}
          </div>
        </div>

        {/* Native Meta Scheduled Queue */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
            <span className="font-semibold text-[#0F1E36]">
              {bn ? 'Meta শিডিউল কিউ' : 'Meta Scheduled Queue'} ({scheduledPosts.length})
            </span>
            <button
              type="button"
              onClick={() => void onRefreshFeed()}
              className="text-[11px] text-[#9A6D14] hover:underline font-medium cursor-pointer"
            >
              {bn ? 'রিফ্রেশ' : 'Refresh'}
            </button>
          </div>
          {scheduledPosts.length === 0 ? (
            <div className="p-5 text-center text-slate-500">
              {bn
                ? 'কোনো শিডিউল করা পোস্ট নেই। কমপক্ষে ১০ মিনিট পরের সময় দিয়ে শিডিউল করুন।'
                : 'No scheduled posts queued on Meta right now.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scheduledPosts.map((sp) => (
                <div key={sp.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[#0F1E36] font-medium line-clamp-2">{sp.message}</p>
                    <p className="text-[11px] font-mono text-amber-700 mt-1">
                      {sp.scheduledPublishTime
                        ? formatShortDate(new Date(sp.scheduledPublishTime * 1000).toISOString())
                        : 'Scheduled'}
                    </p>
                  </div>
                  {canPublish && (
                    <button
                      type="button"
                      onClick={() => void handleCancelScheduled(sp)}
                      aria-label="Delete scheduled post"
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SUB-TAB 3: LIVE FEED & COMMENT MODERATION
// ============================================================
export function MetaFeedCommentsPanel({
  posts,
  loadingFeed,
  selectedPost,
  onSelectPost,
  comments,
  loadingComments,
  canEngage,
  canCreateLead,
  onRefreshFeed,
  onRefreshComments,
  onMetaPost,
  onRequestConfirm,
  lang,
}: {
  posts: MetaLivePost[];
  loadingFeed: boolean;
  selectedPost: MetaLivePost | null;
  onSelectPost: (post: MetaLivePost) => void;
  comments: MetaCommentItem[];
  loadingComments: boolean;
  canEngage: boolean;
  canCreateLead: boolean;
  onRefreshFeed: () => Promise<void>;
  onRefreshComments: (postId: string) => Promise<void>;
  onMetaPost: MetaPostFn;
  onRequestConfirm: (opts: ConfirmDialogOptions) => Promise<boolean>;
  lang: 'en' | 'bn';
}) {
  const bn = lang === 'bn';
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);

  const handleReply = async (commentId: string) => {
    const text = (replyDrafts[commentId] || '').trim();
    if (!text) return;
    setBusyCommentId(commentId);
    const res = await onMetaPost('reply_comment', { commentId, message: text }, 'Reply posted.');
    setBusyCommentId(null);
    if (res.ok && selectedPost) {
      setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
      await onRefreshComments(selectedPost.id);
    }
  };

  const handleToggleHide = async (c: MetaCommentItem) => {
    setBusyCommentId(c.id);
    const res = await onMetaPost('hide_comment', { commentId: c.id, isHidden: !c.isHidden });
    setBusyCommentId(null);
    if (res.ok && selectedPost) {
      await onRefreshComments(selectedPost.id);
    }
  };

  const handleDeleteComment = async (c: MetaCommentItem) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: bn ? 'কমেন্ট ডিলিট করবেন?' : 'Delete Public Comment?',
      description: bn
        ? `"${c.authorName}"-এর কমেন্টটি Facebook থেকে স্থায়ীভাবে মুছে ফেলা হবে।`
        : `Permanently delete this comment by ${c.authorName} from Facebook?`,
      confirmLabel: bn ? 'হ্যাঁ, ডিলিট করুন' : 'Delete Comment',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    setBusyCommentId(c.id);
    const res = await onMetaPost('delete_comment', { commentId: c.id }, 'Comment deleted.');
    setBusyCommentId(null);
    if (res.ok && selectedPost) {
      await onRefreshComments(selectedPost.id);
    }
  };

  const handleSaveCommenterAsLead = async (c: MetaCommentItem) => {
    await onMetaPost('convert_social_to_lead', {
      full_name: c.authorName,
      phone: 'Facebook Commenter',
      source: 'Facebook Comment',
      notes: `Comment on post: "${c.message}"`,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      {/* Left 5 Cols: Published Posts Feed */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
          <span className="font-semibold text-[#0F1E36]">
            {bn ? 'লাইভ পোস্টসমূহ' : 'Live Published Posts'} ({posts.length})
          </span>
          <button
            type="button"
            onClick={() => void onRefreshFeed()}
            className="inline-flex items-center gap-1 text-[#9A6D14] hover:underline font-medium cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            {bn ? 'রিফ্রেশ' : 'Refresh'}
          </button>
        </div>

        {loadingFeed && posts.length === 0 ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            {bn ? 'কোনো লাইভ পোস্ট পাওয়া যায়নি।' : 'No live posts found on your Page yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {posts.map((post) => {
              const active = selectedPost?.id === post.id;
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onSelectPost(post)}
                  className={`w-full text-left p-3.5 transition-colors flex gap-3 cursor-pointer ${
                    active ? 'bg-[#F3E5C2]/35' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  {post.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.imageUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded bg-[#091324] text-[#F3E5C2] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#0F1E36] line-clamp-2">{post.message}</p>
                    <p className="text-[11px] font-mono text-slate-500 mt-1.5 tabular-nums">
                      {post.platform} · {formatShortDate(post.createdTime)}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] font-mono text-slate-600 mt-1 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3 h-3 text-[#D49B2A]" aria-hidden="true" />
                        {post.reactionsCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-[#0F1E36]" aria-hidden="true" />
                        {post.commentsCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Share2 className="w-3 h-3 text-slate-400" aria-hidden="true" />
                        {post.sharesCount}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right 7 Cols: Selected Post Comments & Direct Reply */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
        <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between gap-2">
          <span className="font-semibold text-[#0F1E36] truncate">
            {selectedPost
              ? bn
                ? `কমেন্ট ও রিপ্লাই (${comments.length})`
                : `Comments & Replies (${comments.length})`
              : bn
              ? 'একটি পোস্ট সিলেক্ট করুন'
              : 'Select a Post to Moderate Comments'}
          </span>
          {selectedPost?.permalinkUrl && (
            <a
              href={selectedPost.permalinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#9A6D14] hover:underline font-medium shrink-0"
            >
              <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
              {bn ? 'ফেসবুকে দেখুন' : 'Open on Meta'}
            </a>
          )}
        </div>

        {!selectedPost ? (
          <div className="p-10 text-center text-slate-500">
            {bn
              ? 'বামপাশের তালিকা থেকে যেকোনো পোস্টে ক্লিক করে সব কমেন্ট দেখুন, রিপ্লাই দিন বা কমেন্টকারীকে সরাসরি CRM লিডে যুক্ত করুন।'
              : 'Click any post on the left to read comments, reply as your Page, moderate spam, or convert inquiries into CRM leads.'}
          </div>
        ) : loadingComments ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            {bn ? 'এই পোস্টে এখনো কোনো কমেন্ট আসেনি।' : 'No comments on this post yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {comments.map((c) => (
              <div key={c.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0F1E36]">{c.authorName}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatShortDate(c.createdTime)}
                      </span>
                      {c.isHidden && (
                        <span className="text-[11px] font-medium text-amber-700">
                          · {bn ? 'লুকানো' : 'Hidden'}
                        </span>
                      )}
                    </div>
                    <p className="text-[#1E293B] mt-1 leading-relaxed">{c.message}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {canCreateLead && (
                      <button
                        type="button"
                        onClick={() => void handleSaveCommenterAsLead(c)}
                        title={bn ? 'CRM লিড হিসেবে সেভ করুন' : 'Save commenter as CRM Lead'}
                        className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 border border-[#D49B2A]/60 bg-[#F3E5C2]/40 text-[#091324] font-medium rounded hover:bg-[#F3E5C2] cursor-pointer"
                      >
                        <UserPlus className="w-3 h-3" aria-hidden="true" />
                        <span>+ CRM</span>
                      </button>
                    )}
                    {canEngage && (
                      <>
                        <button
                          type="button"
                          disabled={busyCommentId === c.id}
                          onClick={() => void handleToggleHide(c)}
                          aria-label={c.isHidden ? 'Unhide comment' : 'Hide comment'}
                          className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-500 hover:text-[#0F1E36] cursor-pointer"
                        >
                          {c.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={busyCommentId === c.id}
                          onClick={() => void handleDeleteComment(c)}
                          aria-label="Delete comment"
                          className="min-h-[32px] min-w-[32px] flex items-center justify-center text-slate-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Existing Nested Replies */}
                {c.replies.length > 0 && (
                  <div className="ml-4 pl-3 border-l border-slate-200 space-y-2">
                    {c.replies.map((r) => (
                      <div key={r.id} className="text-[11px]">
                        <span className="font-semibold text-[#0F1E36]">{r.authorName}</span>{' '}
                        <span className="font-mono text-slate-400">· {formatShortDate(r.createdTime)}</span>
                        <p className="text-slate-600 mt-0.5">{r.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Direct Reply Box */}
                {canEngage && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      value={replyDrafts[c.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleReply(c.id);
                        }
                      }}
                      placeholder={bn ? 'পেজ থেকে সরাসরি রিপ্লাই লিখুন...' : 'Reply publicly as your Page...'}
                      className="flex-1 h-9 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                    />
                    <button
                      type="button"
                      disabled={busyCommentId === c.id || !(replyDrafts[c.id] || '').trim()}
                      onClick={() => void handleReply(c.id)}
                      className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3 h-3" aria-hidden="true" />
                      <span>{bn ? 'রিপ্লাই' : 'Reply'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
