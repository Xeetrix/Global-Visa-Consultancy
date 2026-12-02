'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Inbox,
  Megaphone,
  MessageSquare,
  Pause,
  PenSquare,
  Play,
  RefreshCw,
  Search,
  Send,
  UserPlus,
  Users,
} from 'lucide-react';
import type { ConfirmDialogOptions } from '../ConfirmDialog';
import { hasPermission } from '@/lib/permissions';
import { DEFAULT_BRAND_LOGO } from '@/lib/brand';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import {
  MetaComposerPanel,
  MetaFeedCommentsPanel,
  MetaOverviewPanel,
  type MetaPostFn,
} from './MetaSocialHubPanels';
import type {
  MetaAdsReport,
  MetaCommentItem,
  MetaInboxMessage,
  MetaInboxThread,
  MetaLeadFormItem,
  MetaLivePost,
  MetaOverviewResponse,
} from '@/lib/metaHub';
import type {
  BlogPost,
  CountryProgram,
  NoticeItem,
  PermissionKey,
  SiteSettings,
} from '@/lib/types';

type SubTabId = 'overview' | 'composer' | 'feed' | 'inbox' | 'leads' | 'ads';

interface SyncedLeadPreview {
  metaLeadId: string;
  full_name: string;
  phone: string;
  email: string;
  target_country: string;
  visa_category: string;
  created_time: string;
}

function formatTime(iso: string): string {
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

export function MetaSocialHubTab({
  token,
  permissions,
  settings,
  countries,
  blogs,
  notices,
  lang = 'en',
  onNotify,
  onRefreshBundle,
  onRequestConfirm,
}: {
  token: string;
  permissions: PermissionKey[];
  settings: SiteSettings;
  countries: CountryProgram[];
  blogs: BlogPost[];
  notices: NoticeItem[];
  lang?: 'en' | 'bn';
  onNotify: (type: 'ok' | 'err', text: string) => void;
  onRefreshBundle: () => Promise<void>;
  onRequestConfirm: (opts: ConfirmDialogOptions) => Promise<boolean>;
}) {
  const bn = lang === 'bn';
  const [subTab, setSubTab] = useState<SubTabId>('overview');
  const [rangeDays, setRangeDays] = useState<7 | 28 | 90>(28);

  // Overview & Live Feed State
  const [overview, setOverview] = useState<MetaOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [posts, setPosts] = useState<MetaLivePost[]>([]);
  const [scheduledPosts, setScheduledPosts] = useState<MetaLivePost[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [selectedPost, setSelectedPost] = useState<MetaLivePost | null>(null);
  const [comments, setComments] = useState<MetaCommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Unified Inbox State
  const [inboxChannel, setInboxChannel] = useState<'all' | 'messenger' | 'instagram'>('all');
  const [inboxSearch, setInboxSearch] = useState('');
  const [threads, setThreads] = useState<MetaInboxThread[]>([]);
  const [inboxWarning, setInboxWarning] = useState<string | undefined>(undefined);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [activeThread, setActiveThread] = useState<MetaInboxThread | null>(null);
  const [messages, setMessages] = useState<MetaInboxMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Lead Ads State
  const [leadForms, setLeadForms] = useState<MetaLeadFormItem[]>([]);
  const [leadFormsWarning, setLeadFormsWarning] = useState<string | undefined>(undefined);
  const [loadingForms, setLoadingForms] = useState(false);
  const [selectedForm, setSelectedForm] = useState<MetaLeadFormItem | null>(null);
  const [formLeads, setFormLeads] = useState<SyncedLeadPreview[]>([]);
  const [loadingFormLeads, setLoadingFormLeads] = useState(false);
  const [syncingLeads, setSyncingLeads] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Ads Reporting State
  const [adsReport, setAdsReport] = useState<MetaAdsReport | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [datePreset, setDatePreset] = useState<string>('last_30d');
  const [loadingAds, setLoadingAds] = useState(false);

  // Permissions
  const canPublish = hasPermission(permissions, 'marketing.publish_meta');
  const canEngage = hasPermission(permissions, ['meta.engage', 'marketing.publish_meta']);
  const canSyncLeads = hasPermission(permissions, ['meta.leads_sync', 'crm.create']);
  const canViewAds = hasPermission(permissions, ['meta.ads_view', 'meta.hub_view', 'marketing.publish_meta']);

  const metaGet = useCallback(
    async <T,>(query: string): Promise<T | null> => {
      try {
        const res = await fetch(`/api/admin/meta?${query}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
        if (!res.ok || !json.ok) {
          onNotify('err', json.error || 'Unable to load Meta data.');
          return null;
        }
        return json.data ?? null;
      } catch {
        onNotify('err', 'Network error while communicating with Meta.');
        return null;
      }
    },
    [token, onNotify]
  );

  const metaPost: MetaPostFn = useCallback(
    async (action, payload, successMessage) => {
      try {
        const res = await fetch('/api/admin/meta', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action, payload }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          data?: unknown;
          message?: string;
          error?: string;
        };
        if (!res.ok || !json.ok) {
          const errMsg = json.error || 'Meta action failed.';
          onNotify('err', errMsg);
          return { ok: false, error: errMsg, data: json.data };
        }
        onNotify('ok', json.message || successMessage || 'Completed.');
        if (action === 'sync_lead_ads' || action === 'convert_social_to_lead' || action === 'publish_post') {
          void onRefreshBundle();
        }
        return { ok: true, data: json.data, message: json.message };
      } catch {
        onNotify('err', 'Network error completing Meta action.');
        return { ok: false, error: 'Network error' };
      }
    },
    [token, onNotify, onRefreshBundle]
  );

  // Loaders
  const loadOverview = useCallback(
    async (days: 7 | 28 | 90, force = false) => {
      setLoadingOverview(true);
      const data = await metaGet<MetaOverviewResponse>(
        `view=overview&range=${days}${force ? '&refresh=1' : ''}`
      );
      if (data) setOverview(data);
      setLoadingOverview(false);
    },
    [metaGet]
  );

  const loadFeed = useCallback(async () => {
    setLoadingFeed(true);
    const data = await metaGet<{ posts: MetaLivePost[]; scheduledPosts: MetaLivePost[] }>('view=feed');
    if (data) {
      setPosts(data.posts || []);
      setScheduledPosts(data.scheduledPosts || []);
    }
    setLoadingFeed(false);
  }, [metaGet]);

  const loadComments = useCallback(
    async (postId: string) => {
      setLoadingComments(true);
      const data = await metaGet<{ comments: MetaCommentItem[] }>(
        `view=comments&postId=${encodeURIComponent(postId)}`
      );
      setComments(data?.comments || []);
      setLoadingComments(false);
    },
    [metaGet]
  );

  const loadInbox = useCallback(
    async (ch: 'all' | 'messenger' | 'instagram') => {
      setLoadingInbox(true);
      const data = await metaGet<{ threads: MetaInboxThread[]; warning?: string }>(
        `view=inbox&channel=${ch}`
      );
      setThreads(data?.threads || []);
      setInboxWarning(data?.warning);
      setLoadingInbox(false);
    },
    [metaGet]
  );

  const loadMessages = useCallback(
    async (threadId: string) => {
      setLoadingMessages(true);
      const data = await metaGet<{ messages: MetaInboxMessage[] }>(
        `view=messages&threadId=${encodeURIComponent(threadId)}`
      );
      setMessages(data?.messages || []);
      setLoadingMessages(false);
    },
    [metaGet]
  );

  const loadLeadForms = useCallback(async () => {
    setLoadingForms(true);
    const data = await metaGet<{ forms: MetaLeadFormItem[]; warning?: string }>('view=lead_forms');
    setLeadForms(data?.forms || []);
    setLeadFormsWarning(data?.warning);
    setLoadingForms(false);
  }, [metaGet]);

  const loadFormLeads = useCallback(
    async (form: MetaLeadFormItem) => {
      setSelectedForm(form);
      setLoadingFormLeads(true);
      const data = await metaGet<{ leads: SyncedLeadPreview[] }>(
        `view=form_leads&formId=${encodeURIComponent(form.id)}&formName=${encodeURIComponent(form.name)}`
      );
      setFormLeads(data?.leads || []);
      setLoadingFormLeads(false);
    },
    [metaGet]
  );

  const loadAds = useCallback(
    async (accId?: string, preset = datePreset) => {
      setLoadingAds(true);
      const q = `view=ads&datePreset=${encodeURIComponent(preset)}${
        accId ? `&accountId=${encodeURIComponent(accId)}` : ''
      }`;
      const data = await metaGet<MetaAdsReport>(q);
      if (data) {
        setAdsReport(data);
        if (data.account?.id && !accId) setSelectedAccountId(data.account.id);
      }
      setLoadingAds(false);
    },
    [metaGet, datePreset]
  );

  // Initial Overview Load
  useEffect(() => {
    void loadOverview(rangeDays, false);
  }, [loadOverview, rangeDays]);

  // Lazy load sub-tab data on first visit
  useEffect(() => {
    if (subTab === 'composer' || subTab === 'feed') {
      if (posts.length === 0 && scheduledPosts.length === 0) void loadFeed();
    } else if (subTab === 'inbox') {
      void loadInbox(inboxChannel);
    } else if (subTab === 'leads') {
      void loadLeadForms();
    } else if (subTab === 'ads') {
      void loadAds(selectedAccountId || undefined, datePreset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const readiness = overview?.readiness || null;
  const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const webhookUrl = `${siteUrl}/api/webhooks/meta`;

  const filteredThreads = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.participantName.toLowerCase().includes(q) ||
        t.snippet.toLowerCase().includes(q)
    );
  }, [threads, inboxSearch]);

  const quickReplies = useMemo(() => {
    const company = settings.company_name || 'Wasia World';
    const address = settings.address || 'Dhaka Office';
    const hours = settings.office_hours || 'Sat–Thu, 10 AM – 6 PM';
    return [
      {
        label: bn ? 'অফিসের ঠিকানা ও সময়' : 'Office Address & Hours',
        text: `Assalamu Alaikum! Welcome to ${company}. Office: ${address} (${hours}). Phone: ${settings.phone || 'Contact our desk'}.`,
      },
      {
        label: bn ? 'ফ্রি অ্যাসেসমেন্ট লিংক' : 'Free Assessment Link',
        text: `Please submit your free visa eligibility assessment here so our senior counsellor can call you: ${siteUrl}/apply`,
      },
      {
        label: bn ? 'ফাইল ট্র্যাকার লিংক' : 'File Tracker Link',
        text: `You can check your live passport & visa application stage anytime here: ${siteUrl}/track`,
      },
    ];
  }, [settings, siteUrl, bn]);

  const handleSendInboxReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    setSendingReply(true);
    const res = await metaPost(
      'send_message',
      { recipientId: activeThread.participantId, text: replyText.trim() },
      'Reply sent.'
    );
    setSendingReply(false);
    if (res.ok) {
      setReplyText('');
      await loadMessages(activeThread.id);
    }
  };

  const handleConvertThreadToLead = async (thread: MetaInboxThread) => {
    await metaPost('convert_social_to_lead', {
      full_name: thread.participantName,
      phone: 'Via Messenger / IG DM',
      email: thread.participantEmail || '',
      source: thread.platform === 'Instagram' ? 'Instagram DM' : 'Facebook Messenger',
      notes: `Last message: "${thread.snippet}"`,
    });
  };

  const handleSyncLeadAds = async (formId?: string) => {
    setSyncingLeads(true);
    await metaPost('sync_lead_ads', { formId: formId || '' });
    setSyncingLeads(false);
    await loadLeadForms();
  };

  const handleToggleCampaign = async (campaignId: string, name: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    const confirmed = await onRequestConfirm({
      variant: nextStatus === 'PAUSED' ? 'danger' : 'confirm',
      title:
        nextStatus === 'PAUSED'
          ? bn
            ? 'অ্যাড ক্যাম্পেইন পজ করবেন?'
            : 'Pause Meta Ad Campaign?'
          : bn
          ? 'অ্যাড ক্যাম্পেইন চালু করবেন?'
          : 'Resume Meta Ad Campaign?',
      description: `"${name}" will be set to ${nextStatus} immediately in Meta Ads Manager.`,
      confirmLabel: nextStatus === 'PAUSED' ? 'Pause Campaign' : 'Resume Campaign',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    const res = await metaPost('toggle_ad_campaign', { campaignId, status: nextStatus });
    if (res.ok) {
      await loadAds(selectedAccountId || undefined, datePreset);
    }
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      window.setTimeout(() => setCopiedWebhook(false), 2500);
    } catch {
      onNotify('err', 'Could not copy to clipboard.');
    }
  };

  const subTabs: { id: SubTabId; labelEn: string; labelBn: string; icon: typeof BarChart3 }[] = [
    { id: 'overview', labelEn: 'Overview & Insights', labelBn: 'ইনসাইটস ও ওভারভিউ', icon: BarChart3 },
    { id: 'composer', labelEn: 'Composer & Schedule', labelBn: 'পোস্ট ও শিডিউলিং', icon: PenSquare },
    { id: 'feed', labelEn: 'Live Feed & Comments', labelBn: 'পোস্ট ও কমেন্ট', icon: MessageSquare },
    { id: 'inbox', labelEn: 'Unified Inbox', labelBn: 'ইনবক্স মেসেজ', icon: Inbox },
    { id: 'leads', labelEn: 'Lead Ads → CRM', labelBn: 'লিড অ্যাডস → CRM', icon: Users },
    ...(canViewAds
      ? [{ id: 'ads' as SubTabId, labelEn: 'Ad Campaigns', labelBn: 'অ্যাড ক্যাম্পেইন', icon: Megaphone }]
      : []),
  ];

  const brandLogo = normalizeDriveImageUrl(settings.logo_url) || DEFAULT_BRAND_LOGO;

  return (
    <div className="space-y-6 text-xs">
      {/* Live Meta Connection & Channel Readiness Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={readiness?.page?.pictureUrl || brandLogo}
              alt={readiness?.page?.name || 'Meta Page'}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg object-cover border border-[#D49B2A]/40 bg-[#F8FAFC] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[#0F1E36] truncate">
                  {readiness?.page?.name || (bn ? 'Meta সোশ্যাল হাব' : 'Meta Social Hub')}
                </h2>
                {readiness?.facebookConnected ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {bn ? 'কানেক্টেড' : 'Connected'}
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-amber-700">
                    {bn ? 'সংযোগ যাচাই প্রয়োজন' : 'Connection Pending'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {readiness?.page
                  ? `${readiness.page.category} · ${readiness.page.followersCount.toLocaleString('en-US')} followers`
                  : bn
                  ? 'Facebook, Instagram, ইনবক্স, লিড অ্যাডস এবং অ্যাড ক্যাম্পেইন এক ড্যাশবোর্ডে'
                  : 'Unified Facebook, Instagram, Inbox, Lead Ads & Ad Campaigns Control Center'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {readiness?.page?.link && (
              <a
                href={readiness.page.link}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-[#0F1E36] rounded-md font-medium hover:border-[#0F1E36] whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{bn ? 'ফেসবুক পেজ' : 'Open Page'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => void loadOverview(rangeDays, true)}
              disabled={loadingOverview}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F1E36] hover:bg-[#193052] text-[#F3E5C2] rounded-md font-medium disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{bn ? 'লাইভ সিঙ্ক' : 'Refresh Live'}</span>
            </button>
          </div>
        </div>

        {/* 4-Channel Status Row (Zero-Pill Clean Text Metadata) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-md px-3 py-2.5">
            <p className="text-[11px] text-slate-500">Facebook Page</p>
            <p
              className={`font-semibold mt-0.5 ${
                readiness?.facebookConnected ? 'text-[#16A34A]' : 'text-amber-700'
              }`}
            >
              {readiness?.facebookConnected
                ? bn
                  ? 'সক্রিয় ও প্রস্তুত'
                  : 'Active & Ready'
                : bn
                ? 'কনফিগার প্রয়োজন'
                : 'Not Connected'}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-md px-3 py-2.5">
            <p className="text-[11px] text-slate-500">Instagram Business</p>
            <p
              className={`font-semibold mt-0.5 ${
                readiness?.instagramConnected ? 'text-[#16A34A]' : 'text-[#9A6D14]'
              }`}
            >
              {readiness?.instagramConnected
                ? `@${readiness.instagram?.username || 'connected'}`
                : bn
                ? 'প্রস্তুত (লিংক করলেই চালু)'
                : 'Ready (Auto-links from Page)'}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-md px-3 py-2.5">
            <p className="text-[11px] text-slate-500">Meta Ad Accounts</p>
            <p
              className={`font-semibold mt-0.5 ${
                readiness?.adsConnected ? 'text-[#16A34A]' : 'text-[#9A6D14]'
              }`}
            >
              {readiness?.adsConnected
                ? `${readiness.adAccounts.length} ${bn ? 'টি অ্যাকাউন্ট যুক্ত' : 'account(s) linked'}`
                : bn
                ? 'প্রস্তুত (Ad Account অ্যাসাইন করুন)'
                : 'Ready (Assign Ad Account)'}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-slate-200 rounded-md px-3 py-2.5">
            <p className="text-[11px] text-slate-500">WhatsApp Business</p>
            <p
              className={`font-semibold mt-0.5 ${
                readiness?.whatsappConnected ? 'text-[#16A34A]' : 'text-[#9A6D14]'
              }`}
            >
              {readiness?.whatsappConnected
                ? bn
                  ? 'পেজের সাথে যুক্ত'
                  : 'Linked to Page'
                : bn
                ? 'প্রস্তুত (পরে যুক্ত করুন)'
                : 'Ready to Connect Later'}
            </p>
          </div>
        </div>

        {readiness?.warning && (
          <div className="px-3.5 py-2.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            {readiness.warning}
          </div>
        )}
      </div>

      {/* Segmented Sub-Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Meta Social Hub sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200"
      >
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(t.id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0F1E36] text-[#F3E5C2]'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F1E36] hover:border-slate-300'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 ${active ? 'text-[#D49B2A]' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              <span>{bn ? t.labelBn : t.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Animated Active Panel */}
      <motion.div
        key={subTab}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* 1. OVERVIEW & INSIGHTS */}
        {subTab === 'overview' && (
          <MetaOverviewPanel
            overview={overview}
            loading={loadingOverview}
            rangeDays={rangeDays}
            onChangeRange={(r) => setRangeDays(r)}
            onOpenPostComments={(post) => {
              setSelectedPost(post);
              setSubTab('feed');
              void loadComments(post.id);
            }}
            lang={lang}
          />
        )}

        {/* 2. COMPOSER & SCHEDULER */}
        {subTab === 'composer' && (
          <MetaComposerPanel
            token={token}
            readiness={readiness}
            scheduledPosts={scheduledPosts}
            countries={countries}
            blogs={blogs}
            notices={notices}
            settings={settings}
            canPublish={canPublish}
            onMetaPost={metaPost}
            onRefreshFeed={loadFeed}
            onRequestConfirm={onRequestConfirm}
            lang={lang}
          />
        )}

        {/* 3. LIVE FEED & COMMENT MODERATION */}
        {subTab === 'feed' && (
          <MetaFeedCommentsPanel
            posts={posts}
            loadingFeed={loadingFeed}
            selectedPost={selectedPost}
            onSelectPost={(p) => {
              setSelectedPost(p);
              void loadComments(p.id);
            }}
            comments={comments}
            loadingComments={loadingComments}
            canEngage={canEngage}
            canCreateLead={canSyncLeads}
            onRefreshFeed={loadFeed}
            onRefreshComments={loadComments}
            onMetaPost={metaPost}
            onRequestConfirm={onRequestConfirm}
            lang={lang}
          />
        )}

        {/* 4. UNIFIED MESSENGER & INSTAGRAM INBOX */}
        {subTab === 'inbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 4 Cols: Thread List */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
              <div className="p-3 bg-[#F8FAFC] border-b border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
                    {(['all', 'messenger', 'instagram'] as const).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => {
                          setInboxChannel(ch);
                          void loadInbox(ch);
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                          inboxChannel === ch
                            ? 'bg-[#0F1E36] text-[#F3E5C2]'
                            : 'text-slate-600'
                        }`}
                      >
                        {ch === 'all' ? (bn ? 'সব' : 'All') : ch === 'messenger' ? 'Messenger' : 'IG'}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadInbox(inboxChannel)}
                    className="text-[11px] text-[#9A6D14] hover:underline font-medium cursor-pointer"
                  >
                    {bn ? 'রিফ্রেশ' : 'Refresh'}
                  </button>
                </div>

                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    value={inboxSearch}
                    onChange={(e) => setInboxSearch(e.target.value)}
                    placeholder={bn ? 'নাম বা মেসেজ খুঁজুন...' : 'Search sender or snippet...'}
                    className="w-full h-9 pl-8 pr-3 bg-white border border-slate-300 rounded-md text-xs"
                  />
                </div>
              </div>

              {loadingInbox ? (
                <div className="p-4 space-y-2.5">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-14 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : filteredThreads.length === 0 ? (
                <div className="p-6 text-center text-slate-500 space-y-1">
                  <p>{bn ? 'এখনো কোনো ইনবক্স মেসেজ পাওয়া যায়নি।' : 'No inbox conversations found yet.'}</p>
                  {inboxWarning && <p className="text-[11px] text-amber-700">{inboxWarning}</p>}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                  {filteredThreads.map((t) => {
                    const selected = activeThread?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActiveThread(t);
                          void loadMessages(t.id);
                        }}
                        className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                          selected ? 'bg-[#F3E5C2]/35' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F1E36] truncate">
                            {t.participantName}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">
                            {formatTime(t.updatedTime)}
                          </span>
                        </div>
                        <p className="text-slate-600 line-clamp-1 mt-1">{t.snippet || '(Attachment)'}</p>
                        <p className="text-[10px] font-mono text-[#9A6D14] mt-1">
                          {t.platform}
                          {t.unreadCount > 0 ? ` · ${t.unreadCount} unread` : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 8 Cols: Active Conversation Transcript + Reply */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-h-[480px]">
              {!activeThread ? (
                <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-500">
                  <Inbox className="w-8 h-8 text-[#D49B2A] mb-2" aria-hidden="true" />
                  <p className="font-semibold text-[#0F1E36]">
                    {bn ? 'একটি কনভার্সেশন সিলেক্ট করুন' : 'Select a Conversation'}
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    {bn
                      ? 'বামপাশ থেকে যেকোনো Messenger বা Instagram মেসেজে ক্লিক করে সরাসরি রিপ্লাই দিন অথবা ১ ক্লিকে CRM লিড বানান।'
                      : 'Choose a Messenger or Instagram thread on the left to reply directly or add the inquiry to your CRM pipeline.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F1E36]">{activeThread.participantName}</p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {activeThread.platform} · ID: {activeThread.participantId}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {canSyncLeads && (
                        <button
                          type="button"
                          onClick={() => void handleConvertThreadToLead(activeThread)}
                          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 bg-[#D49B2A] hover:bg-[#BC8720] text-[#091324] font-semibold rounded-md cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{bn ? 'CRM লিডে যোগ করুন' : 'Add to CRM Pipeline'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void loadMessages(activeThread.id)}
                        aria-label="Reload messages"
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center border border-slate-300 rounded-md text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px] bg-[#F8FAFC]/50">
                    {loadingMessages ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="h-12 bg-slate-200/70 rounded animate-pulse w-2/3" />
                        ))}
                      </div>
                    ) : messages.length === 0 ? (
                      <p className="text-center text-slate-400 py-8">
                        {bn ? 'কোনো মেসেজ নেই।' : 'No messages loaded.'}
                      </p>
                    ) : (
                      messages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col ${m.isFromPage ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                              m.isFromPage
                                ? 'bg-[#0F1E36] text-[#F8FAFC]'
                                : 'bg-white border border-slate-200 text-[#1E293B]'
                            }`}
                          >
                            {m.message && <p className="whitespace-pre-line">{m.message}</p>}
                            {m.attachmentUrl && (
                              <a
                                href={m.attachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 underline mt-1 text-[#D49B2A]"
                              >
                                Attachment <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 mt-1">
                            {m.fromName} · {formatTime(m.createdTime)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Quick Replies + Composer */}
                  {canEngage && (
                    <form
                      onSubmit={handleSendInboxReply}
                      className="p-3.5 bg-white border-t border-slate-200 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-slate-400 mr-1">
                          {bn ? 'কুইক রিপ্লাই:' : 'Quick Reply:'}
                        </span>
                        {quickReplies.map((qr) => (
                          <button
                            key={qr.label}
                            type="button"
                            onClick={() => setReplyText(qr.text)}
                            className="px-2.5 py-1 text-[11px] border border-slate-200 bg-[#F8FAFC] hover:border-[#D49B2A] text-[#0F1E36] rounded cursor-pointer"
                          >
                            {qr.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          required
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={
                            bn
                              ? 'মেসেজ লিখুন (২৪ ঘণ্টার স্ট্যান্ডার্ড মেসেজিং উইন্ডো)...'
                              : 'Type your reply (within Meta 24-hour messaging window)...'
                          }
                          className="flex-1 h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                        />
                        <button
                          type="submit"
                          disabled={sendingReply || !replyText.trim()}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md disabled:opacity-50 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{sendingReply ? '...' : bn ? 'পাঠান' : 'Send'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* 5. FACEBOOK LEAD ADS → CRM AUTO-SYNC */}
        {subTab === 'leads' && (
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[#0F1E36]">
                  {bn ? 'ফেসবুক লিড অ্যাডস → CRM অটো-সিঙ্ক' : 'Facebook Lead Ads → CRM Pipeline Sync'}
                </h3>
                <p className="text-slate-500 mt-1 max-w-2xl">
                  {bn
                    ? 'আপনার Facebook পেজের সব Lead Generation Form থেকে নতুন লিডগুলো ডুপ্লিকেট বাদ দিয়ে সরাসরি CRM Pipeline-এ নিয়ে আসুন।'
                    : 'Pull submissions from all Facebook Instant Lead Forms directly into your CRM Pipeline with automatic duplicate protection.'}
                </p>
              </div>

              {canSyncLeads && (
                <button
                  type="button"
                  disabled={syncingLeads}
                  onClick={() => void handleSyncLeadAds()}
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {syncingLeads
                      ? bn
                        ? 'সিঙ্ক হচ্ছে...'
                        : 'Syncing Leads...'
                      : bn
                      ? 'সব নতুন লিড CRM-এ সিঙ্ক করুন'
                      : 'Sync All New Leads to CRM'}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Forms List */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-[#0F1E36]">
                    {bn ? 'লিড ফর্মসমূহ' : 'Instant Lead Forms'} ({leadForms.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadLeadForms()}
                    className="text-[#9A6D14] hover:underline font-medium cursor-pointer"
                  >
                    {bn ? 'রিফ্রেশ' : 'Refresh'}
                  </button>
                </div>

                {loadingForms ? (
                  <div className="p-4 space-y-2.5">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-14 bg-slate-100 rounded animate-pulse" />
                    ))}
                  </div>
                ) : leadForms.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 space-y-1">
                    <p>
                      {bn
                        ? 'এখনো কোনো Facebook Lead Form তৈরি করা হয়নি।'
                        : 'No Facebook Lead Forms found on this Page yet.'}
                    </p>
                    {leadFormsWarning && (
                      <p className="text-[11px] text-amber-700">{leadFormsWarning}</p>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {leadForms.map((f) => (
                      <div
                        key={f.id}
                        className={`p-3.5 flex items-center justify-between gap-3 ${
                          selectedForm?.id === f.id ? 'bg-[#F3E5C2]/35' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void loadFormLeads(f)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <p className="font-semibold text-[#0F1E36] truncate">{f.name}</p>
                          <p className="font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {f.status} · {f.leadsCount} leads · {f.createdTime.slice(0, 10)}
                          </p>
                        </button>
                        {canSyncLeads && (
                          <button
                            type="button"
                            disabled={syncingLeads}
                            onClick={() => void handleSyncLeadAds(f.id)}
                            className="min-h-[34px] px-3 py-1 border border-slate-300 hover:border-[#0F1E36] text-[#0F1E36] font-medium rounded cursor-pointer shrink-0"
                          >
                            {bn ? 'সিঙ্ক' : 'Sync'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Form Leads Preview */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 font-semibold text-[#0F1E36]">
                  {selectedForm
                    ? `${selectedForm.name} (${formLeads.length})`
                    : bn
                    ? 'ফর্মের লিড প্রিভিউ'
                    : 'Form Submissions Preview'}
                </div>

                {!selectedForm ? (
                  <div className="p-8 text-center text-slate-500">
                    {bn
                      ? 'যেকোনো লিড ফর্মে ক্লিক করে সাবমিশনগুলো প্রিভিউ দেখুন।'
                      : 'Select any Lead Form on the left to inspect recent submissions.'}
                  </div>
                ) : loadingFormLeads ? (
                  <div className="p-4 space-y-2.5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
                    ))}
                  </div>
                ) : formLeads.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">
                    {bn ? 'এই ফর্মে এখনো কোনো লিড জমা পড়েনি।' : 'No lead submissions in this form yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">{bn ? 'আবেদনকারী' : 'Applicant'}</th>
                          <th className="px-4 py-2.5 font-medium">{bn ? 'ফোন / ইমেইল' : 'Contact'}</th>
                          <th className="px-4 py-2.5 font-medium">{bn ? 'দেশ / ভিসা' : 'Target'}</th>
                          <th className="px-4 py-2.5 font-medium text-right">{bn ? 'সময়' : 'Submitted'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {formLeads.map((l) => (
                          <tr key={l.metaLeadId}>
                            <td className="px-4 py-2.5 font-medium text-[#0F1E36]">{l.full_name}</td>
                            <td className="px-4 py-2.5 font-mono text-slate-600">
                              {l.phone}
                              {l.email ? <span className="block text-[10px] text-slate-400">{l.email}</span> : null}
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">
                              {l.target_country} · {l.visa_category}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono text-slate-400">
                              {formatTime(l.created_time)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Real-Time Webhook Setup Reference */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
              <h4 className="font-semibold text-[#0F1E36]">
                {bn
                  ? 'রিয়েল-টাইম অটোমেটিক Lead Ads ওয়েবহুক (ঐচ্ছিক সেটআপ)'
                  : 'Real-Time Lead Ads Webhook (Optional Instant Push)'}
              </h4>
              <p className="text-slate-500">
                {bn
                  ? 'ফেসবুক অ্যাডে কেউ ফর্ম ফিলাপ করার সাথে সাথেই অটো CRM-এ আনতে Meta Developer App → Webhooks → Page-এ নিচের Callback URL ও `leadgen` ইভেন্ট সাবস্ক্রাইব করুন (Vercel-এ `META_WEBHOOK_VERIFY_TOKEN` ও `META_APP_SECRET` দিয়ে)।'
                  : 'To receive new Facebook Lead Ads instantaneously without clicking Sync, subscribe the Page `leadgen` webhook in Meta Developer App using the callback URL below.'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded font-mono text-xs text-[#0F1E36] break-all">
                  {webhookUrl}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyWebhook()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 hover:border-[#0F1E36] rounded-md font-medium text-[#0F1E36] cursor-pointer"
                >
                  {copiedWebhook ? (
                    <>
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>{bn ? 'কপি হয়েছে' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{bn ? 'URL কপি করুন' : 'Copy URL'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. AD CAMPAIGNS & BUDGET REPORT */}
        {subTab === 'ads' && canViewAds && (
          <div className="space-y-5">
            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {adsReport && adsReport.accounts.length > 0 && (
                  <select
                    aria-label="Select Meta Ad Account"
                    value={selectedAccountId || adsReport.account?.id || ''}
                    onChange={(e) => {
                      setSelectedAccountId(e.target.value);
                      void loadAds(e.target.value, datePreset);
                    }}
                    className="h-9 px-3 bg-white border border-slate-300 rounded-md font-medium text-[#0F1E36]"
                  >
                    {adsReport.accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.currency})
                      </option>
                    ))}
                  </select>
                )}

                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                  {[
                    { id: 'last_7d', label: bn ? '৭ দিন' : '7d' },
                    { id: 'last_30d', label: bn ? '৩০ দিন' : '30d' },
                    { id: 'this_month', label: bn ? 'এই মাস' : 'This Month' },
                    { id: 'maximum', label: bn ? 'মোট' : 'Lifetime' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setDatePreset(p.id);
                        void loadAds(selectedAccountId || undefined, p.id);
                      }}
                      className={`min-h-[32px] px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        datePreset === p.id
                          ? 'bg-[#0F1E36] text-[#F3E5C2]'
                          : 'text-slate-600'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void loadAds(selectedAccountId || undefined, datePreset)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-md text-[#0F1E36] font-medium hover:border-[#0F1E36] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAds ? 'animate-spin' : ''}`} />
                <span>{bn ? 'রিফ্রেশ' : 'Refresh Ads'}</span>
              </button>
            </div>

            {adsReport?.warning && (
              <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                {adsReport.warning}
              </div>
            )}

            {/* Ad Spend & Performance KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <p className="text-slate-500">{bn ? 'মোট অ্যাড খরচ' : 'Total Ad Spend'}</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-1">
                  {adsReport?.currency || 'USD'}{' '}
                  {(adsReport?.totals.spend || 0).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <p className="text-slate-500">{bn ? 'ইমপ্রেশন ও রিচ' : 'Impressions & Reach'}</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-1">
                  {(adsReport?.totals.impressions || 0).toLocaleString('en-US')}
                </p>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                  Reach: {(adsReport?.totals.reach || 0).toLocaleString('en-US')}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <p className="text-slate-500">{bn ? 'ক্লিক ও CTR' : 'Clicks & CTR'}</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-1">
                  {(adsReport?.totals.clicks || 0).toLocaleString('en-US')}
                </p>
                <p className="text-[11px] font-mono text-[#9A6D14] mt-0.5 tabular-nums">
                  CTR: {(adsReport?.totals.ctr || 0).toFixed(2)}%
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <p className="text-slate-500">{bn ? 'লিডস ও প্রতি লিড খরচ' : 'Leads & Cost / Lead'}</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#16A34A] mt-1">
                  {(adsReport?.totals.leads || 0).toLocaleString('en-US')}
                </p>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                  CPL: {adsReport?.currency || 'USD'} {(adsReport?.totals.costPerLead || 0).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Campaigns Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 bg-[#F8FAFC] border-b border-slate-200 font-semibold text-[#0F1E36]">
                {bn ? 'ক্যাম্পেইন ও বাজেট রিপোর্ট' : 'Ad Campaigns & Budget Breakdown'} (
                {adsReport?.campaigns.length || 0})
              </div>

              {loadingAds && !adsReport ? (
                <div className="p-4 space-y-2.5">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : !adsReport || adsReport.campaigns.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  {bn
                    ? 'কোনো অ্যাড ক্যাম্পেইন পাওয়া যায়নি। আপনার Business Portfolio-তে Ad Account যুক্ত ও অ্যাসাইন করলেই সব ক্যাম্পেইন এখানে দেখাবে।'
                    : 'No ad campaigns found yet. Once an Ad Account is assigned to your System User, campaigns will appear here automatically.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-medium">{bn ? 'ক্যাম্পেইন' : 'Campaign'}</th>
                        <th className="px-4 py-3 font-medium">{bn ? 'স্ট্যাটাস' : 'Status'}</th>
                        <th className="px-4 py-3 font-medium text-right">{bn ? 'বাজেট' : 'Budget'}</th>
                        <th className="px-4 py-3 font-medium text-right">{bn ? 'খরচ' : 'Spend'}</th>
                        <th className="px-4 py-3 font-medium text-right">{bn ? 'ক্লিক / CTR' : 'Clicks / CTR'}</th>
                        <th className="px-4 py-3 font-medium text-right">{bn ? 'লিডস' : 'Leads'}</th>
                        <th className="px-4 py-3 font-medium text-right">{bn ? 'কন্ট্রোল' : 'Control'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {adsReport.campaigns.map((c) => {
                        const active = c.status === 'ACTIVE';
                        return (
                          <tr key={c.id} className="hover:bg-[#F8FAFC]/70">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#0F1E36]">{c.name}</p>
                              <p className="font-mono text-[10px] text-slate-400 mt-0.5">
                                {c.objective} · {c.id}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${
                                  active ? 'text-[#16A34A]' : 'text-amber-700'
                                }`}
                              >
                                {c.effectiveStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                              {c.dailyBudget > 0
                                ? `${c.currency} ${c.dailyBudget.toFixed(2)}/d`
                                : c.lifetimeBudget > 0
                                ? `${c.currency} ${c.lifetimeBudget.toFixed(2)} LT`
                                : '—'}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0F1E36]">
                              {c.currency} {c.spend.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                              {c.clicks.toLocaleString('en-US')} ({c.ctr.toFixed(2)}%)
                            </td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#16A34A]">
                              {c.leads}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => void handleToggleCampaign(c.id, c.name, c.status)}
                                className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 hover:border-[#0F1E36] rounded text-[#0F1E36] font-medium cursor-pointer"
                              >
                                {active ? (
                                  <>
                                    <Pause className="w-3 h-3" aria-hidden="true" />
                                    <span>{bn ? 'পজ' : 'Pause'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3 h-3" aria-hidden="true" />
                                    <span>{bn ? 'চালু' : 'Resume'}</span>
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
