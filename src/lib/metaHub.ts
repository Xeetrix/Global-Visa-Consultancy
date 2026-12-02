import crypto from 'crypto';
import { sanitizeExternalUrl } from './security';

export const META_GRAPH_VERSION = 'v22.0';
const META_GRAPH_BASE = `https://graph.facebook.com/${META_GRAPH_VERSION}`;

export interface MetaPageProfile {
  id: string;
  name: string;
  category: string;
  link: string;
  pictureUrl: string;
  followersCount: number;
  fanCount: number;
}

export interface MetaInstagramProfile {
  id: string;
  username: string;
  name: string;
  followersCount: number;
  mediaCount: number;
  pictureUrl: string;
}

export interface MetaAdAccountSummary {
  id: string;
  accountId: string;
  name: string;
  currency: string;
  status: number;
  amountSpent: string;
}

export interface MetaChannelReadiness {
  configured: boolean;
  tokenMode: 'system_user_resolved' | 'page_token' | 'missing';
  facebookConnected: boolean;
  instagramConnected: boolean;
  whatsappConnected: boolean;
  adsConnected: boolean;
  page: MetaPageProfile | null;
  instagram: MetaInstagramProfile | null;
  adAccounts: MetaAdAccountSummary[];
  warning?: string;
}

interface ResolvedMetaContext extends MetaChannelReadiness {
  pageId: string;
  systemToken: string;
  pageToken: string;
  igAccountId: string;
  resolvedAt: number;
}

export interface MetaInsightPoint {
  date: string;
  views: number;
  engagements: number;
  visits: number;
}

export interface MetaLivePost {
  id: string;
  platform: 'Facebook' | 'Instagram';
  message: string;
  imageUrl: string;
  permalinkUrl: string;
  createdTime: string;
  scheduledPublishTime?: number;
  isScheduled?: boolean;
  reactionsCount: number;
  commentsCount: number;
  sharesCount: number;
}

export interface MetaCommentItem {
  id: string;
  authorId: string;
  authorName: string;
  message: string;
  createdTime: string;
  likeCount: number;
  isHidden: boolean;
  replies: {
    id: string;
    authorName: string;
    message: string;
    createdTime: string;
  }[];
}

export interface MetaInboxThread {
  id: string;
  platform: 'Messenger' | 'Instagram';
  participantId: string;
  participantName: string;
  participantEmail?: string;
  snippet: string;
  updatedTime: string;
  unreadCount: number;
  link: string;
}

export interface MetaInboxMessage {
  id: string;
  fromId: string;
  fromName: string;
  isFromPage: boolean;
  message: string;
  createdTime: string;
  attachmentUrl?: string;
}

export interface MetaLeadFormItem {
  id: string;
  name: string;
  status: string;
  leadsCount: number;
  createdTime: string;
}

export interface MetaRawLeadEntry {
  id: string;
  created_time: string;
  ad_name?: string;
  campaign_name?: string;
  form_id?: string;
  field_data?: { name: string; values: string[] }[];
}

export interface MetaAdCampaignRow {
  id: string;
  name: string;
  status: string;
  effectiveStatus: string;
  objective: string;
  dailyBudget: number;
  lifetimeBudget: number;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  ctr: number;
  leads: number;
  costPerLead: number;
  currency: string;
}

export interface MetaAdsReport {
  account: MetaAdAccountSummary | null;
  accounts: MetaAdAccountSummary[];
  datePreset: string;
  currency: string;
  totals: {
    spend: number;
    impressions: number;
    reach: number;
    clicks: number;
    ctr: number;
    leads: number;
    costPerLead: number;
  };
  campaigns: MetaAdCampaignRow[];
  warning?: string;
}

export interface MetaOverviewResponse {
  readiness: MetaChannelReadiness;
  rangeDays: 7 | 28 | 90;
  kpis: {
    followers: number;
    mediaViews: number;
    pageVisits: number;
    engagements: number;
    postsCount: number;
  };
  series: MetaInsightPoint[];
  topPosts: MetaLivePost[];
  insightsNotice?: string;
}

// ------------------------------------------------------------
// Pure Security, Validation & Mapping Helpers (Unit Tested)
// ------------------------------------------------------------

const META_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

export function assertMetaGraphId(id: string, label = 'Meta ID'): string {
  const trimmed = String(id || '').trim();
  if (!META_ID_REGEX.test(trimmed)) {
    throw new Error(`Invalid ${label} format.`);
  }
  return trimmed;
}

export function validateScheduleTimestamp(input: string | number): number {
  let unixSec: number;
  if (typeof input === 'number') {
    unixSec = input > 1e12 ? Math.floor(input / 1000) : Math.floor(input);
  } else {
    const parsed = Date.parse(input);
    if (Number.isNaN(parsed)) {
      throw new Error('Please choose a valid schedule date and time.');
    }
    unixSec = Math.floor(parsed / 1000);
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const minSec = nowSec + 10 * 60; // Meta requires >= 10 minutes ahead
  const maxSec = nowSec + 75 * 24 * 60 * 60; // Meta allows up to 75 days ahead
  if (unixSec < minSec) {
    throw new Error('Meta scheduled posts must be set at least 10 minutes in the future.');
  }
  if (unixSec > maxSec) {
    throw new Error('Meta scheduled posts cannot be more than 75 days in the future.');
  }
  return unixSec;
}

export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!signatureHeader || !appSecret) return false;
  const prefix = 'sha256=';
  if (!signatureHeader.startsWith(prefix)) return false;
  const providedHex = signatureHeader.slice(prefix.length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(providedHex)) return false;

  const expectedHex = crypto
    .createHmac('sha256', appSecret)
    .update(rawBody, 'utf8')
    .digest('hex')
    .toLowerCase();

  const a = Buffer.from(providedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface MappedMetaCrmLead {
  metaLeadId: string;
  full_name: string;
  phone: string;
  email: string;
  target_country: string;
  visa_category: string;
  education_or_profile: string;
  source: string;
  notes: string;
}

export function mapMetaLeadFieldsToCrmLead(
  entry: MetaRawLeadEntry,
  formName = 'Facebook Lead Form'
): MappedMetaCrmLead {
  const fields = Array.isArray(entry.field_data) ? entry.field_data : [];
  const map = new Map<string, string>();
  const extraParts: string[] = [];

  for (const field of fields) {
    const key = String(field.name || '').trim().toLowerCase();
    const val = Array.isArray(field.values) ? field.values.filter(Boolean).join(', ').trim() : '';
    if (!key || !val) continue;
    map.set(key, val);
  }

  const pick = (...patterns: string[]): string => {
    for (const pattern of patterns) {
      for (const [k, v] of map.entries()) {
        if (k === pattern || k.includes(pattern)) return v;
      }
    }
    return '';
  };

  const firstName = pick('first_name');
  const lastName = pick('last_name');
  const fullName =
    pick('full_name', 'fullname', 'name') ||
    [firstName, lastName].filter(Boolean).join(' ').trim() ||
    'Facebook Lead';

  const phone = pick('phone_number', 'phone', 'mobile', 'whatsapp', 'contact') || 'Not provided';
  const email = pick('email', 'mail');
  const targetCountry =
    pick('target_country', 'country', 'destination', 'preferred_country') || 'General Inquiry';
  const visaCategory =
    pick('visa_category', 'visa_type', 'visa', 'program', 'service') || 'Study / Work Visa';
  const education = pick('education', 'qualification', 'ielts', 'degree', 'cgpa', 'experience');

  for (const [k, v] of map.entries()) {
    if (
      !['full_name', 'first_name', 'last_name', 'phone_number', 'email'].includes(k)
    ) {
      extraParts.push(`${k.replace(/_/g, ' ')}: ${v}`);
    }
  }

  const metaTag = `[MetaLead:${entry.id}]`;
  const campaignContext = [
    formName ? `Form: ${formName}` : '',
    entry.campaign_name ? `Campaign: ${entry.campaign_name}` : '',
    entry.ad_name ? `Ad: ${entry.ad_name}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const notes = [metaTag, campaignContext, ...extraParts].filter(Boolean).join(' | ');

  return {
    metaLeadId: entry.id,
    full_name: fullName,
    phone,
    email,
    target_country: targetCountry,
    visa_category: visaCategory,
    education_or_profile: education,
    source: 'Facebook Lead Ad',
    notes,
  };
}

export function buildCmsAutoPostCaption(
  kind: 'country' | 'notice' | 'blog',
  item: {
    title: string;
    titleBn?: string;
    summary?: string;
    visaTypes?: string;
    url: string;
    companyName?: string;
  }
): string {
  const brand = item.companyName?.trim() || 'Wasia World';
  const lines: string[] = [];

  if (kind === 'country') {
    lines.push(`🌍 ${item.title}${item.titleBn ? ` (${item.titleBn})` : ''} — Visa Programs Open!`);
    if (item.visaTypes) lines.push(`Available Visas: ${item.visaTypes}`);
    if (item.summary) lines.push(item.summary.trim());
    lines.push(`Apply or check full requirements & FAQs:\n${item.url}`);
  } else if (kind === 'notice') {
    lines.push(`📢 Official Update: ${item.title}`);
    if (item.titleBn) lines.push(item.titleBn);
    if (item.summary) lines.push(item.summary.trim());
    lines.push(`Read full circular:\n${item.url}`);
  } else {
    lines.push(`📘 New Visa Guide: ${item.title}`);
    if (item.titleBn) lines.push(item.titleBn);
    if (item.summary) lines.push(item.summary.trim());
    lines.push(`Read the complete guide:\n${item.url}`);
  }

  lines.push(`— ${brand}`);
  return lines.join('\n\n');
}

// ------------------------------------------------------------
// Graph API Client & Auto-Resolving Token Context
// ------------------------------------------------------------

interface GraphErrorPayload {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
}

async function graphFetch<T>(
  path: string,
  token: string,
  options?: {
    method?: 'GET' | 'POST' | 'DELETE';
    params?: Record<string, string | number | boolean | undefined>;
    body?: Record<string, unknown>;
  }
): Promise<{ ok: boolean; status: number; data?: T; error?: GraphErrorPayload }> {
  const method = options?.method || 'GET';
  const url = new URL(`${META_GRAPH_BASE}${path.startsWith('/') ? path : `/${path}`}`);

  if (options?.params) {
    for (const [key, val] of Object.entries(options.params)) {
      if (val !== undefined && val !== '') {
        url.searchParams.set(key, String(val));
      }
    }
  }

  const fetchInit: RequestInit = {
    method,
    cache: 'no-store',
  };

  if (method === 'GET' || method === 'DELETE') {
    url.searchParams.set('access_token', token);
  } else {
    fetchInit.headers = { 'Content-Type': 'application/json' };
    fetchInit.body = JSON.stringify({
      ...(options?.body || {}),
      access_token: token,
    });
  }

  try {
    const res = await fetch(url.toString(), fetchInit);
    const json = (await res.json().catch(() => ({}))) as T & { error?: GraphErrorPayload };
    if (!res.ok || json.error) {
      return {
        ok: false,
        status: res.status,
        error: json.error || { message: `Meta API returned HTTP ${res.status}` },
      };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: { message: err instanceof Error ? err.message : 'Network error reaching Meta Graph API' },
    };
  }
}

let cachedContext: ResolvedMetaContext | null = null;
const CONTEXT_TTL_MS = 5 * 60 * 1000;

export async function resolveMetaContext(forceRefresh = false): Promise<ResolvedMetaContext> {
  const pageId = (process.env.META_PAGE_ID || '').trim();
  const rawToken = (process.env.META_PAGE_ACCESS_TOKEN || '').trim();
  const envIgId = (process.env.META_IG_BUSINESS_ACCOUNT_ID || '').trim();
  const envAdAcc = (process.env.META_AD_ACCOUNT_ID || '').trim();

  if (!pageId || !rawToken) {
    return {
      configured: false,
      tokenMode: 'missing',
      facebookConnected: false,
      instagramConnected: false,
      whatsappConnected: false,
      adsConnected: false,
      page: null,
      instagram: null,
      adAccounts: [],
      pageId,
      systemToken: '',
      pageToken: '',
      igAccountId: envIgId,
      resolvedAt: Date.now(),
      warning: 'META_PAGE_ID or META_PAGE_ACCESS_TOKEN is not configured in server environment variables.',
    };
  }

  if (
    !forceRefresh &&
    cachedContext &&
    cachedContext.pageId === pageId &&
    cachedContext.systemToken === rawToken &&
    Date.now() - cachedContext.resolvedAt < CONTEXT_TTL_MS
  ) {
    return cachedContext;
  }

  let safePageId: string;
  try {
    safePageId = assertMetaGraphId(pageId, 'META_PAGE_ID');
  } catch {
    return {
      configured: false,
      tokenMode: 'missing',
      facebookConnected: false,
      instagramConnected: false,
      whatsappConnected: false,
      adsConnected: false,
      page: null,
      instagram: null,
      adAccounts: [],
      pageId,
      systemToken: '',
      pageToken: '',
      igAccountId: envIgId,
      resolvedAt: Date.now(),
      warning: 'META_PAGE_ID format is invalid. Please check your Facebook Page ID.',
    };
  }

  interface PageGraphResponse {
    id?: string;
    name?: string;
    category?: string;
    link?: string;
    fan_count?: number;
    followers_count?: number;
    access_token?: string;
    picture?: { data?: { url?: string } };
    instagram_business_account?: {
      id?: string;
      username?: string;
      name?: string;
      followers_count?: number;
      media_count?: number;
      profile_picture_url?: string;
    };
  }

  // Query Page profile + automatically derive the Page Access Token if a System User Token was supplied.
  const pageRes = await graphFetch<PageGraphResponse>(`/${safePageId}`, rawToken, {
    params: {
      fields:
        'id,name,category,link,fan_count,followers_count,access_token,picture.type(large),instagram_business_account{id,username,name,followers_count,media_count,profile_picture_url}',
    },
  });

  if (!pageRes.ok || !pageRes.data?.id) {
    // Fallback query without access_token field in case rawToken is already a scoped Page token
    const fallbackRes = await graphFetch<PageGraphResponse>(`/${safePageId}`, rawToken, {
      params: {
        fields:
          'id,name,category,link,fan_count,followers_count,picture.type(large),instagram_business_account{id,username,name,followers_count,media_count,profile_picture_url}',
      },
    });

    if (!fallbackRes.ok || !fallbackRes.data?.id) {
      const msg =
        fallbackRes.error?.message ||
        pageRes.error?.message ||
        'Could not connect to Facebook Page with the configured credentials.';
      console.warn('[metaHub] Page context resolution failed:', msg);
      return {
        configured: true,
        tokenMode: 'page_token',
        facebookConnected: false,
        instagramConnected: false,
        whatsappConnected: false,
        adsConnected: false,
        page: null,
        instagram: null,
        adAccounts: [],
        pageId: safePageId,
        systemToken: rawToken,
        pageToken: rawToken,
        igAccountId: envIgId,
        resolvedAt: Date.now(),
        warning: `Facebook connection needs attention: ${msg}`,
      };
    }

    pageRes.ok = true;
    pageRes.data = fallbackRes.data;
  }

  const pageData = pageRes.data!;
  const resolvedPageToken = pageData.access_token?.trim() || rawToken;
  const tokenMode: 'system_user_resolved' | 'page_token' =
    pageData.access_token && pageData.access_token !== rawToken
      ? 'system_user_resolved'
      : 'page_token';

  const pageProfile: MetaPageProfile = {
    id: pageData.id || safePageId,
    name: pageData.name || 'Connected Facebook Page',
    category: pageData.category || 'Business Page',
    link: sanitizeExternalUrl(pageData.link) || `https://www.facebook.com/${safePageId}`,
    pictureUrl: sanitizeExternalUrl(pageData.picture?.data?.url),
    followersCount: Number(pageData.followers_count ?? pageData.fan_count ?? 0),
    fanCount: Number(pageData.fan_count ?? 0),
  };

  let igProfile: MetaInstagramProfile | null = null;
  if (pageData.instagram_business_account?.id) {
    const ig = pageData.instagram_business_account;
    igProfile = {
      id: ig.id!,
      username: ig.username || '',
      name: ig.name || ig.username || 'Instagram Business',
      followersCount: Number(ig.followers_count ?? 0),
      mediaCount: Number(ig.media_count ?? 0),
      pictureUrl: sanitizeExternalUrl(ig.profile_picture_url),
    };
  } else if (envIgId && META_ID_REGEX.test(envIgId)) {
    const igRes = await graphFetch<{
      id?: string;
      username?: string;
      name?: string;
      followers_count?: number;
      media_count?: number;
      profile_picture_url?: string;
    }>(`/${envIgId}`, resolvedPageToken, {
      params: { fields: 'id,username,name,followers_count,media_count,profile_picture_url' },
    });
    if (igRes.ok && igRes.data?.id) {
      igProfile = {
        id: igRes.data.id,
        username: igRes.data.username || '',
        name: igRes.data.name || igRes.data.username || 'Instagram Business',
        followersCount: Number(igRes.data.followers_count ?? 0),
        mediaCount: Number(igRes.data.media_count ?? 0),
        pictureUrl: sanitizeExternalUrl(igRes.data.profile_picture_url),
      };
    }
  }

  // Discover Ad Accounts using System User token (gracefully ignores missing ads permission)
  const adAccounts: MetaAdAccountSummary[] = [];
  const adsRes = await graphFetch<{
    data?: {
      id: string;
      account_id?: string;
      name?: string;
      currency?: string;
      account_status?: number;
      amount_spent?: string;
    }[];
  }>('/me/adaccounts', rawToken, {
    params: {
      fields: 'id,account_id,name,currency,account_status,amount_spent',
      limit: 20,
    },
  });

  if (adsRes.ok && Array.isArray(adsRes.data?.data)) {
    for (const acc of adsRes.data.data) {
      adAccounts.push({
        id: acc.id,
        accountId: acc.account_id || acc.id.replace(/^act_/, ''),
        name: acc.name || acc.id,
        currency: acc.currency || 'USD',
        status: Number(acc.account_status ?? 1),
        amountSpent: acc.amount_spent || '0',
      });
    }
  } else if (envAdAcc) {
    const normalizedAccId = envAdAcc.startsWith('act_') ? envAdAcc : `act_${envAdAcc}`;
    if (META_ID_REGEX.test(normalizedAccId)) {
      const singleAcc = await graphFetch<{
        id?: string;
        account_id?: string;
        name?: string;
        currency?: string;
        account_status?: number;
        amount_spent?: string;
      }>(`/${normalizedAccId}`, rawToken, {
        params: { fields: 'id,account_id,name,currency,account_status,amount_spent' },
      });
      if (singleAcc.ok && singleAcc.data?.id) {
        adAccounts.push({
          id: singleAcc.data.id,
          accountId: singleAcc.data.account_id || normalizedAccId.replace(/^act_/, ''),
          name: singleAcc.data.name || normalizedAccId,
          currency: singleAcc.data.currency || 'USD',
          status: Number(singleAcc.data.account_status ?? 1),
          amountSpent: singleAcc.data.amount_spent || '0',
        });
      }
    }
  }

  // Check WhatsApp Business link cleanly (optional)
  let whatsappConnected = false;
  const waRes = await graphFetch<{ whatsapp_number?: string }>(`/${safePageId}`, resolvedPageToken, {
    params: { fields: 'whatsapp_number' },
  });
  if (waRes.ok && waRes.data?.whatsapp_number) {
    whatsappConnected = true;
  }

  const context: ResolvedMetaContext = {
    configured: true,
    tokenMode,
    facebookConnected: true,
    instagramConnected: Boolean(igProfile?.id),
    whatsappConnected,
    adsConnected: adAccounts.length > 0,
    page: pageProfile,
    instagram: igProfile,
    adAccounts,
    pageId: safePageId,
    systemToken: rawToken,
    pageToken: resolvedPageToken,
    igAccountId: igProfile?.id || envIgId,
    resolvedAt: Date.now(),
  };

  cachedContext = context;
  return context;
}

export function stripContextSecrets(ctx: ResolvedMetaContext): MetaChannelReadiness {
  return {
    configured: ctx.configured,
    tokenMode: ctx.tokenMode,
    facebookConnected: ctx.facebookConnected,
    instagramConnected: ctx.instagramConnected,
    whatsappConnected: ctx.whatsappConnected,
    adsConnected: ctx.adsConnected,
    page: ctx.page,
    instagram: ctx.instagram,
    adAccounts: ctx.adAccounts,
    warning: ctx.warning,
  };
}

// ------------------------------------------------------------
// 1. Overview & Modern v22.0+ Page Insights
// ------------------------------------------------------------

interface GraphInsightMetric {
  name: string;
  values?: { value: number | Record<string, number>; end_time?: string }[];
}

async function fetchSingleMetricSeries(
  pageId: string,
  pageToken: string,
  metric: string,
  sinceUnix: number,
  untilUnix: number
): Promise<{ date: string; value: number }[]> {
  const res = await graphFetch<{ data?: GraphInsightMetric[] }>(`/${pageId}/insights`, pageToken, {
    params: {
      metric,
      period: 'day',
      since: sinceUnix,
      until: untilUnix,
    },
  });
  if (!res.ok || !Array.isArray(res.data?.data) || res.data.data.length === 0) {
    return [];
  }
  const values = res.data.data[0].values || [];
  return values.map((v) => ({
    date: String(v.end_time || '').slice(0, 10),
    value: typeof v.value === 'number' ? v.value : 0,
  }));
}

export async function getMetaOverview(
  rangeDays: 7 | 28 | 90 = 28,
  forceRefresh = false
): Promise<MetaOverviewResponse> {
  const ctx = await resolveMetaContext(forceRefresh);
  const readiness = stripContextSecrets(ctx);

  if (!ctx.facebookConnected || !ctx.pageToken) {
    return {
      readiness,
      rangeDays,
      kpis: { followers: 0, mediaViews: 0, pageVisits: 0, engagements: 0, postsCount: 0 },
      series: [],
      topPosts: [],
      insightsNotice: ctx.warning || 'Connect your Facebook Page credentials to load live insights.',
    };
  }

  const untilUnix = Math.floor(Date.now() / 1000);
  const sinceUnix = untilUnix - rangeDays * 24 * 60 * 60;

  // Query modern v22.0+ metrics individually so any deprecated/unavailable metric degrades gracefully.
  const [mediaViewsSeries, pageViewsSeries, engagementsSeries, feedResult] = await Promise.all([
    fetchSingleMetricSeries(ctx.pageId, ctx.pageToken, 'page_media_view', sinceUnix, untilUnix),
    fetchSingleMetricSeries(ctx.pageId, ctx.pageToken, 'page_views_total', sinceUnix, untilUnix),
    fetchSingleMetricSeries(ctx.pageId, ctx.pageToken, 'page_post_engagements', sinceUnix, untilUnix),
    getMetaLiveFeed(10),
  ]);

  const byDate = new Map<string, MetaInsightPoint>();
  const ensure = (date: string): MetaInsightPoint => {
    const existing = byDate.get(date);
    if (existing) return existing;
    const created: MetaInsightPoint = { date, views: 0, engagements: 0, visits: 0 };
    byDate.set(date, created);
    return created;
  };

  for (const pt of mediaViewsSeries) {
    if (pt.date) ensure(pt.date).views += pt.value;
  }
  for (const pt of pageViewsSeries) {
    if (pt.date) ensure(pt.date).visits += pt.value;
  }
  for (const pt of engagementsSeries) {
    if (pt.date) ensure(pt.date).engagements += pt.value;
  }

  const series = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const totalMediaViews = series.reduce((sum, p) => sum + p.views, 0);
  const totalVisits = series.reduce((sum, p) => sum + p.visits, 0);
  const metricEngagements = series.reduce((sum, p) => sum + p.engagements, 0);

  const postEngagements = feedResult.posts.reduce(
    (sum, p) => sum + p.reactionsCount + p.commentsCount + p.sharesCount,
    0
  );

  const topPosts = [...feedResult.posts]
    .sort(
      (a, b) =>
        b.reactionsCount + b.commentsCount + b.sharesCount -
        (a.reactionsCount + a.commentsCount + a.sharesCount)
    )
    .slice(0, 5);

  const insightsNotice =
    series.length === 0
      ? 'Meta Page Insights populate automatically as your new Page receives daily visitors and post views.'
      : undefined;

  return {
    readiness,
    rangeDays,
    kpis: {
      followers: ctx.page?.followersCount || 0,
      mediaViews: totalMediaViews,
      pageVisits: totalVisits,
      engagements: Math.max(metricEngagements, postEngagements),
      postsCount: feedResult.posts.length,
    },
    series,
    topPosts,
    insightsNotice,
  };
}

// ------------------------------------------------------------
// 2. Multi-Platform Publishing & Meta Native Scheduling
// ------------------------------------------------------------

export interface MetaPublishInput {
  platforms: ('Facebook' | 'Instagram')[];
  facebookCaption: string;
  instagramCaption?: string;
  imageUrl?: string;
  linkUrl?: string;
  mode: 'publish_now' | 'schedule';
  scheduledAt?: string;
}

export interface MetaPlatformPublishOutcome {
  platform: 'Facebook' | 'Instagram';
  ok: boolean;
  scheduled?: boolean;
  externalPostId?: string;
  publishedLink?: string;
  message: string;
}

export async function publishOrScheduleMetaPost(
  input: MetaPublishInput
): Promise<{ ok: boolean; results: MetaPlatformPublishOutcome[] }> {
  const ctx = await resolveMetaContext();
  const results: MetaPlatformPublishOutcome[] = [];
  const safeImageUrl = sanitizeExternalUrl(input.imageUrl);
  const safeLinkUrl = sanitizeExternalUrl(input.linkUrl);

  let scheduledUnix: number | undefined;
  if (input.mode === 'schedule') {
    scheduledUnix = validateScheduleTimestamp(input.scheduledAt || '');
  }

  for (const platform of input.platforms) {
    if (platform === 'Facebook') {
      if (!ctx.facebookConnected || !ctx.pageToken) {
        results.push({
          platform: 'Facebook',
          ok: false,
          message: ctx.warning || 'Facebook Page is not connected yet.',
        });
        continue;
      }

      const caption = input.facebookCaption.trim();
      if (!caption && !safeImageUrl) {
        results.push({
          platform: 'Facebook',
          ok: false,
          message: 'Please provide a caption or image for Facebook.',
        });
        continue;
      }

      const usePhoto = safeImageUrl.startsWith('https://');
      const endpoint = usePhoto ? `/${ctx.pageId}/photos` : `/${ctx.pageId}/feed`;
      const body: Record<string, unknown> = usePhoto
        ? {
            url: safeImageUrl,
            caption: safeLinkUrl && !caption.includes(safeLinkUrl) ? `${caption}\n\n${safeLinkUrl}` : caption,
          }
        : {
            message: caption,
            ...(safeLinkUrl ? { link: safeLinkUrl } : {}),
          };

      if (scheduledUnix) {
        body.published = false;
        body.scheduled_publish_time = scheduledUnix;
      }

      const res = await graphFetch<{ id?: string; post_id?: string }>(endpoint, ctx.pageToken, {
        method: 'POST',
        body,
      });

      if (!res.ok) {
        console.error('[metaHub] Facebook publish/schedule failed:', res.error?.message);
        results.push({
          platform: 'Facebook',
          ok: false,
          message: res.error?.message || 'Unable to publish to Facebook Page.',
        });
        continue;
      }

      const postId = res.data?.post_id || res.data?.id || '';
      results.push({
        platform: 'Facebook',
        ok: true,
        scheduled: Boolean(scheduledUnix),
        externalPostId: postId,
        publishedLink: postId && !scheduledUnix ? `https://www.facebook.com/${postId}` : ctx.page?.link || '',
        message: scheduledUnix
          ? 'Scheduled on Facebook Page via Meta.'
          : 'Published live to Facebook Page.',
      });
    } else if (platform === 'Instagram') {
      if (!ctx.instagramConnected || !ctx.igAccountId || !ctx.pageToken) {
        results.push({
          platform: 'Instagram',
          ok: false,
          message:
            'Instagram Business Account is not linked to your Facebook Page yet. Link it in Meta Business Portfolio and refresh.',
        });
        continue;
      }
      if (scheduledUnix) {
        results.push({
          platform: 'Instagram',
          ok: false,
          message:
            'Direct Instagram publishing supports Publish Now. Save to Calendar for future Instagram posts.',
        });
        continue;
      }
      if (!safeImageUrl.startsWith('https://')) {
        results.push({
          platform: 'Instagram',
          ok: false,
          message: 'Instagram requires a public HTTPS image before publishing.',
        });
        continue;
      }

      const igCaption = (input.instagramCaption || input.facebookCaption || '').trim();
      const createRes = await graphFetch<{ id?: string }>(`/${ctx.igAccountId}/media`, ctx.pageToken, {
        method: 'POST',
        body: { image_url: safeImageUrl, caption: igCaption },
      });

      if (!createRes.ok || !createRes.data?.id) {
        console.error('[metaHub] IG container failed:', createRes.error?.message);
        results.push({
          platform: 'Instagram',
          ok: false,
          message: createRes.error?.message || 'Unable to prepare Instagram media.',
        });
        continue;
      }

      const pubRes = await graphFetch<{ id?: string }>(
        `/${ctx.igAccountId}/media_publish`,
        ctx.pageToken,
        {
          method: 'POST',
          body: { creation_id: createRes.data.id },
        }
      );

      if (!pubRes.ok || !pubRes.data?.id) {
        console.error('[metaHub] IG publish failed:', pubRes.error?.message);
        results.push({
          platform: 'Instagram',
          ok: false,
          message: pubRes.error?.message || 'Unable to publish to Instagram.',
        });
        continue;
      }

      results.push({
        platform: 'Instagram',
        ok: true,
        externalPostId: pubRes.data.id,
        publishedLink: ctx.instagram?.username
          ? `https://www.instagram.com/${ctx.instagram.username}/`
          : 'https://www.instagram.com/',
        message: 'Published live to Instagram Business.',
      });
    }
  }

  return {
    ok: results.some((r) => r.ok),
    results,
  };
}

// ------------------------------------------------------------
// 3. Live Published Feed, Scheduled Posts & Comment Moderation
// ------------------------------------------------------------

interface GraphFeedItem {
  id: string;
  message?: string;
  story?: string;
  full_picture?: string;
  permalink_url?: string;
  created_time?: string;
  scheduled_publish_time?: number;
  shares?: { count?: number };
  reactions?: { summary?: { total_count?: number } };
  comments?: { summary?: { total_count?: number } };
}

export async function getMetaLiveFeed(limit = 20): Promise<{
  posts: MetaLivePost[];
  scheduledPosts: MetaLivePost[];
  warning?: string;
}> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { posts: [], scheduledPosts: [], warning: ctx.warning };
  }

  const [pubRes, schedRes, igRes] = await Promise.all([
    graphFetch<{ data?: GraphFeedItem[] }>(`/${ctx.pageId}/published_posts`, ctx.pageToken, {
      params: {
        fields:
          'id,message,story,full_picture,permalink_url,created_time,shares,reactions.summary(true),comments.summary(true)',
        limit,
      },
    }),
    graphFetch<{ data?: GraphFeedItem[] }>(`/${ctx.pageId}/scheduled_posts`, ctx.pageToken, {
      params: {
        fields: 'id,message,full_picture,created_time,scheduled_publish_time',
        limit: 15,
      },
    }),
    ctx.instagramConnected && ctx.igAccountId
      ? graphFetch<{
          data?: {
            id: string;
            caption?: string;
            media_url?: string;
            thumbnail_url?: string;
            permalink?: string;
            timestamp?: string;
            like_count?: number;
            comments_count?: number;
          }[];
        }>(`/${ctx.igAccountId}/media`, ctx.pageToken, {
          params: {
            fields: 'id,caption,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count',
            limit: 10,
          },
        })
      : Promise.resolve({ ok: false, status: 200, data: undefined }),
  ]);

  const posts: MetaLivePost[] = [];
  if (pubRes.ok && Array.isArray(pubRes.data?.data)) {
    for (const item of pubRes.data.data) {
      posts.push({
        id: item.id,
        platform: 'Facebook',
        message: item.message || item.story || '(Media post)',
        imageUrl: sanitizeExternalUrl(item.full_picture),
        permalinkUrl: sanitizeExternalUrl(item.permalink_url) || `https://www.facebook.com/${item.id}`,
        createdTime: item.created_time || '',
        reactionsCount: Number(item.reactions?.summary?.total_count ?? 0),
        commentsCount: Number(item.comments?.summary?.total_count ?? 0),
        sharesCount: Number(item.shares?.count ?? 0),
      });
    }
  }

  if (igRes.ok && Array.isArray(igRes.data?.data)) {
    for (const item of igRes.data.data) {
      posts.push({
        id: item.id,
        platform: 'Instagram',
        message: item.caption || '(Instagram Post)',
        imageUrl: sanitizeExternalUrl(item.thumbnail_url || item.media_url),
        permalinkUrl: sanitizeExternalUrl(item.permalink),
        createdTime: item.timestamp || '',
        reactionsCount: Number(item.like_count ?? 0),
        commentsCount: Number(item.comments_count ?? 0),
        sharesCount: 0,
      });
    }
  }

  posts.sort((a, b) => (b.createdTime || '').localeCompare(a.createdTime || ''));

  const scheduledPosts: MetaLivePost[] = [];
  if (schedRes.ok && Array.isArray(schedRes.data?.data)) {
    for (const item of schedRes.data.data) {
      scheduledPosts.push({
        id: item.id,
        platform: 'Facebook',
        message: item.message || '(Scheduled post)',
        imageUrl: sanitizeExternalUrl(item.full_picture),
        permalinkUrl: ctx.page?.link || '',
        createdTime: item.created_time || '',
        scheduledPublishTime: item.scheduled_publish_time,
        isScheduled: true,
        reactionsCount: 0,
        commentsCount: 0,
        sharesCount: 0,
      });
    }
  }

  return {
    posts,
    scheduledPosts,
    warning: !pubRes.ok ? pubRes.error?.message : undefined,
  };
}

export async function deleteMetaPost(postId: string): Promise<{ ok: boolean; message: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { ok: false, message: 'Facebook Page is not connected.' };
  }
  const safeId = assertMetaGraphId(postId, 'Post ID');
  const res = await graphFetch<{ success?: boolean }>(`/${safeId}`, ctx.pageToken, {
    method: 'DELETE',
  });
  if (!res.ok) {
    return { ok: false, message: res.error?.message || 'Unable to delete post.' };
  }
  return { ok: true, message: 'Post removed from Meta.' };
}

export async function getMetaPostComments(postId: string): Promise<{
  comments: MetaCommentItem[];
  warning?: string;
}> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { comments: [], warning: ctx.warning };
  }
  const safeId = assertMetaGraphId(postId, 'Post ID');

  interface GraphComment {
    id: string;
    from?: { id?: string; name?: string };
    message?: string;
    text?: string;
    username?: string;
    created_time?: string;
    timestamp?: string;
    like_count?: number;
    is_hidden?: boolean;
    comments?: {
      data?: {
        id: string;
        from?: { name?: string };
        message?: string;
        created_time?: string;
      }[];
    };
  }

  const res = await graphFetch<{ data?: GraphComment[] }>(`/${safeId}/comments`, ctx.pageToken, {
    params: {
      fields:
        'id,from,message,created_time,like_count,is_hidden,comments{id,from,message,created_time}',
      order: 'reverse_chronological',
      limit: 50,
    },
  });

  if (!res.ok) {
    return { comments: [], warning: res.error?.message || 'Unable to load comments.' };
  }

  const comments: MetaCommentItem[] = (res.data?.data || []).map((c) => ({
    id: c.id,
    authorId: c.from?.id || '',
    authorName: c.from?.name || c.username || 'Facebook User',
    message: c.message || c.text || '',
    createdTime: c.created_time || c.timestamp || '',
    likeCount: Number(c.like_count ?? 0),
    isHidden: Boolean(c.is_hidden),
    replies: (c.comments?.data || []).map((r) => ({
      id: r.id,
      authorName: r.from?.name || 'Page Reply',
      message: r.message || '',
      createdTime: r.created_time || '',
    })),
  }));

  return { comments };
}

export async function replyToMetaComment(
  commentId: string,
  message: string
): Promise<{ ok: boolean; replyId?: string; message: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { ok: false, message: 'Facebook Page is not connected.' };
  }
  const safeId = assertMetaGraphId(commentId, 'Comment ID');
  const trimmed = message.trim();
  if (!trimmed) return { ok: false, message: 'Reply message cannot be empty.' };

  const res = await graphFetch<{ id?: string }>(`/${safeId}/comments`, ctx.pageToken, {
    method: 'POST',
    body: { message: trimmed },
  });
  if (!res.ok) {
    return { ok: false, message: res.error?.message || 'Unable to send comment reply.' };
  }
  return { ok: true, replyId: res.data?.id, message: 'Reply posted publicly.' };
}

export async function setMetaCommentHidden(
  commentId: string,
  isHidden: boolean
): Promise<{ ok: boolean; message: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { ok: false, message: 'Facebook Page is not connected.' };
  }
  const safeId = assertMetaGraphId(commentId, 'Comment ID');
  const res = await graphFetch<{ success?: boolean }>(`/${safeId}`, ctx.pageToken, {
    method: 'POST',
    body: { is_hidden: isHidden },
  });
  if (!res.ok) {
    return { ok: false, message: res.error?.message || 'Unable to update comment visibility.' };
  }
  return { ok: true, message: isHidden ? 'Comment hidden from public view.' : 'Comment unhidden.' };
}

export async function deleteMetaComment(
  commentId: string
): Promise<{ ok: boolean; message: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { ok: false, message: 'Facebook Page is not connected.' };
  }
  const safeId = assertMetaGraphId(commentId, 'Comment ID');
  const res = await graphFetch<{ success?: boolean }>(`/${safeId}`, ctx.pageToken, {
    method: 'DELETE',
  });
  if (!res.ok) {
    return { ok: false, message: res.error?.message || 'Unable to delete comment.' };
  }
  return { ok: true, message: 'Comment deleted.' };
}

// ------------------------------------------------------------
// 4. Unified Messenger & Instagram Inbox
// ------------------------------------------------------------

interface GraphConversation {
  id: string;
  link?: string;
  snippet?: string;
  updated_time?: string;
  unread_count?: number;
  participants?: { data?: { id: string; name?: string; email?: string }[] };
}

export async function getMetaInboxThreads(
  channel: 'all' | 'messenger' | 'instagram' = 'all'
): Promise<{ threads: MetaInboxThread[]; warning?: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { threads: [], warning: ctx.warning };
  }

  const fetchPlatform = async (
    platform: 'messenger' | 'instagram'
  ): Promise<{ list: MetaInboxThread[]; err?: string }> => {
    const res = await graphFetch<{ data?: GraphConversation[] }>(
      `/${ctx.pageId}/conversations`,
      ctx.pageToken,
      {
        params: {
          platform,
          fields: 'id,link,snippet,updated_time,unread_count,participants',
          limit: 25,
        },
      }
    );
    if (!res.ok) {
      return { list: [], err: res.error?.message };
    }
    const label: 'Messenger' | 'Instagram' = platform === 'instagram' ? 'Instagram' : 'Messenger';
    const list: MetaInboxThread[] = (res.data?.data || []).map((c) => {
      const others = (c.participants?.data || []).filter(
        (p) => p.id !== ctx.pageId && p.id !== ctx.igAccountId
      );
      const primary = others[0] || c.participants?.data?.[0];
      return {
        id: c.id,
        platform: label,
        participantId: primary?.id || '',
        participantName: primary?.name || `${label} User`,
        participantEmail: primary?.email || '',
        snippet: c.snippet || '',
        updatedTime: c.updated_time || '',
        unreadCount: Number(c.unread_count ?? 0),
        link: sanitizeExternalUrl(c.link),
      };
    });
    return { list };
  };

  const tasks: Promise<{ list: MetaInboxThread[]; err?: string }>[] = [];
  if (channel === 'all' || channel === 'messenger') {
    tasks.push(fetchPlatform('messenger'));
  }
  if ((channel === 'all' || channel === 'instagram') && ctx.instagramConnected) {
    tasks.push(fetchPlatform('instagram'));
  }

  const results = await Promise.all(tasks);
  const threads = results
    .flatMap((r) => r.list)
    .sort((a, b) => (b.updatedTime || '').localeCompare(a.updatedTime || ''));

  const firstErr = results.find((r) => r.err && r.list.length === 0)?.err;
  return {
    threads,
    warning: threads.length === 0 ? firstErr : undefined,
  };
}

export async function getMetaThreadMessages(threadId: string): Promise<{
  messages: MetaInboxMessage[];
  warning?: string;
}> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { messages: [], warning: ctx.warning };
  }
  const safeId = assertMetaGraphId(threadId, 'Conversation ID');

  interface GraphMsg {
    id: string;
    from?: { id?: string; name?: string };
    message?: string;
    created_time?: string;
    attachments?: { data?: { image_data?: { url?: string }; file_url?: string }[] };
  }

  const res = await graphFetch<{ data?: GraphMsg[] }>(`/${safeId}/messages`, ctx.pageToken, {
    params: {
      fields: 'id,from,message,created_time,attachments',
      limit: 30,
    },
  });

  if (!res.ok) {
    return { messages: [], warning: res.error?.message || 'Unable to load conversation messages.' };
  }

  const messages: MetaInboxMessage[] = (res.data?.data || [])
    .map((m) => {
      const fromId = m.from?.id || '';
      const attachment = m.attachments?.data?.[0];
      return {
        id: m.id,
        fromId,
        fromName: m.from?.name || 'User',
        isFromPage: fromId === ctx.pageId || (Boolean(ctx.igAccountId) && fromId === ctx.igAccountId),
        message: m.message || '',
        createdTime: m.created_time || '',
        attachmentUrl: sanitizeExternalUrl(attachment?.image_data?.url || attachment?.file_url),
      };
    })
    .reverse();

  return { messages };
}

export async function sendMetaInboxReply(
  recipientId: string,
  text: string
): Promise<{ ok: boolean; messageId?: string; message: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { ok: false, message: 'Facebook Page is not connected.' };
  }
  const safeRecipient = assertMetaGraphId(recipientId, 'Recipient ID');
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, message: 'Message text is required.' };

  const res = await graphFetch<{ message_id?: string }>(`/${ctx.pageId}/messages`, ctx.pageToken, {
    method: 'POST',
    body: {
      recipient: { id: safeRecipient },
      messaging_type: 'RESPONSE',
      message: { text: trimmed },
    },
  });

  if (!res.ok) {
    return {
      ok: false,
      message:
        res.error?.message ||
        'Unable to send reply. Meta requires replies within 24 hours of the customer’s last message.',
    };
  }
  return { ok: true, messageId: res.data?.message_id, message: 'Message sent.' };
}

// ------------------------------------------------------------
// 5. Facebook Lead Ads Forms & Leads Pull
// ------------------------------------------------------------

export async function getMetaLeadGenForms(): Promise<{
  forms: MetaLeadFormItem[];
  warning?: string;
}> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { forms: [], warning: ctx.warning };
  }

  const res = await graphFetch<{
    data?: { id: string; name?: string; status?: string; leads_count?: number; created_time?: string }[];
  }>(`/${ctx.pageId}/leadgen_forms`, ctx.pageToken, {
    params: { fields: 'id,name,status,leads_count,created_time', limit: 30 },
  });

  if (!res.ok) {
    return {
      forms: [],
      warning: res.error?.message || 'Unable to load Lead Ads forms for this Page.',
    };
  }

  const forms: MetaLeadFormItem[] = (res.data?.data || []).map((f) => ({
    id: f.id,
    name: f.name || 'Untitled Lead Form',
    status: f.status || 'ACTIVE',
    leadsCount: Number(f.leads_count ?? 0),
    createdTime: f.created_time || '',
  }));

  return { forms };
}

export async function getMetaFormLeads(
  formId: string,
  limit = 50
): Promise<{ leads: MetaRawLeadEntry[]; warning?: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) {
    return { leads: [], warning: ctx.warning };
  }
  const safeFormId = assertMetaGraphId(formId, 'Lead Form ID');
  const res = await graphFetch<{ data?: MetaRawLeadEntry[] }>(
    `/${safeFormId}/leads`,
    ctx.pageToken,
    {
      params: { fields: 'id,created_time,ad_name,campaign_name,form_id,field_data', limit },
    }
  );
  if (!res.ok) {
    return { leads: [], warning: res.error?.message || 'Unable to pull leads from this form.' };
  }
  return { leads: res.data?.data || [] };
}

export async function fetchSingleMetaLead(leadgenId: string): Promise<MetaRawLeadEntry | null> {
  const ctx = await resolveMetaContext();
  if (!ctx.facebookConnected || !ctx.pageToken) return null;
  const safeId = assertMetaGraphId(leadgenId, 'Leadgen ID');
  const res = await graphFetch<MetaRawLeadEntry>(`/${safeId}`, ctx.pageToken, {
    params: { fields: 'id,created_time,ad_name,campaign_name,form_id,field_data' },
  });
  return res.ok && res.data?.id ? res.data : null;
}

// ------------------------------------------------------------
// 6. Meta Marketing API — Ad Campaigns & Budget Report
// ------------------------------------------------------------

const VALID_AD_PRESETS = new Set(['last_7d', 'last_30d', 'this_month', 'maximum']);

interface GraphCampaignWithInsights {
  id: string;
  name?: string;
  status?: string;
  effective_status?: string;
  objective?: string;
  daily_budget?: string;
  lifetime_budget?: string;
  insights?: {
    data?: {
      spend?: string;
      impressions?: string;
      reach?: string;
      clicks?: string;
      ctr?: string;
      actions?: { action_type: string; value: string }[];
    }[];
  };
}

export async function getMetaAdsReport(
  requestedAccountId?: string,
  datePreset = 'last_30d'
): Promise<MetaAdsReport> {
  const ctx = await resolveMetaContext();
  const safePreset = VALID_AD_PRESETS.has(datePreset) ? datePreset : 'last_30d';

  const emptyTotals = {
    spend: 0,
    impressions: 0,
    reach: 0,
    clicks: 0,
    ctr: 0,
    leads: 0,
    costPerLead: 0,
  };

  if (!ctx.configured || !ctx.systemToken || ctx.adAccounts.length === 0) {
    return {
      account: null,
      accounts: ctx.adAccounts,
      datePreset: safePreset,
      currency: 'USD',
      totals: emptyTotals,
      campaigns: [],
      warning:
        'No Meta Ad Account is assigned to your System User yet. Assign an Ad Account under Business Settings → System Users → Assign Assets → Ad accounts.',
    };
  }

  const activeAccount =
    ctx.adAccounts.find(
      (a) => a.id === requestedAccountId || a.accountId === requestedAccountId
    ) || ctx.adAccounts[0];

  const safeAccId = assertMetaGraphId(activeAccount.id, 'Ad Account ID');

  const res = await graphFetch<{ data?: GraphCampaignWithInsights[] }>(
    `/${safeAccId}/campaigns`,
    ctx.systemToken,
    {
      params: {
        fields: `id,name,status,effective_status,objective,daily_budget,lifetime_budget,insights.date_preset(${safePreset}){spend,impressions,reach,clicks,ctr,actions}`,
        limit: 40,
      },
    }
  );

  if (!res.ok) {
    return {
      account: activeAccount,
      accounts: ctx.adAccounts,
      datePreset: safePreset,
      currency: activeAccount.currency,
      totals: emptyTotals,
      campaigns: [],
      warning: res.error?.message || 'Unable to load Ad Campaigns from Meta Marketing API.',
    };
  }

  const campaigns: MetaAdCampaignRow[] = (res.data?.data || []).map((c) => {
    const ins = c.insights?.data?.[0];
    const spend = Number(ins?.spend ?? 0);
    const impressions = Number(ins?.impressions ?? 0);
    const reach = Number(ins?.reach ?? 0);
    const clicks = Number(ins?.clicks ?? 0);
    const ctr = Number(ins?.ctr ?? (impressions > 0 ? (clicks / impressions) * 100 : 0));
    const leadAction = (ins?.actions || []).find(
      (a) =>
        a.action_type === 'lead' ||
        a.action_type === 'onsite_conversion.lead_grouped' ||
        a.action_type === 'offsite_conversion.fb_pixel_lead'
    );
    const leads = Number(leadAction?.value ?? 0);
    return {
      id: c.id,
      name: c.name || 'Unnamed Campaign',
      status: c.status || 'PAUSED',
      effectiveStatus: c.effective_status || c.status || 'PAUSED',
      objective: (c.objective || 'OUTCOME_LEADS').replace(/^OUTCOME_/, ''),
      // Meta budgets are returned in minor currency units (cents/poisha)
      dailyBudget: c.daily_budget ? Number(c.daily_budget) / 100 : 0,
      lifetimeBudget: c.lifetime_budget ? Number(c.lifetime_budget) / 100 : 0,
      spend,
      impressions,
      reach,
      clicks,
      ctr,
      leads,
      costPerLead: leads > 0 ? spend / leads : 0,
      currency: activeAccount.currency,
    };
  });

  const totals = campaigns.reduce(
    (acc, row) => ({
      spend: acc.spend + row.spend,
      impressions: acc.impressions + row.impressions,
      reach: acc.reach + row.reach,
      clicks: acc.clicks + row.clicks,
      ctr: 0,
      leads: acc.leads + row.leads,
      costPerLead: 0,
    }),
    { ...emptyTotals }
  );
  totals.ctr = totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  totals.costPerLead = totals.leads > 0 ? totals.spend / totals.leads : 0;

  return {
    account: activeAccount,
    accounts: ctx.adAccounts,
    datePreset: safePreset,
    currency: activeAccount.currency,
    totals,
    campaigns,
  };
}

export async function setMetaAdCampaignStatus(
  campaignId: string,
  status: 'ACTIVE' | 'PAUSED'
): Promise<{ ok: boolean; message: string }> {
  const ctx = await resolveMetaContext();
  if (!ctx.configured || !ctx.systemToken) {
    return { ok: false, message: 'Meta Marketing API is not configured.' };
  }
  const safeId = assertMetaGraphId(campaignId, 'Campaign ID');
  const res = await graphFetch<{ success?: boolean }>(`/${safeId}`, ctx.systemToken, {
    method: 'POST',
    body: { status },
  });
  if (!res.ok) {
    return { ok: false, message: res.error?.message || 'Unable to update ad campaign status.' };
  }
  return {
    ok: true,
    message: status === 'ACTIVE' ? 'Ad campaign resumed.' : 'Ad campaign paused.',
  };
}
