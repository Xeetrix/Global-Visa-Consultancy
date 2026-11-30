import { isSafeWebhookUrl, sanitizeExternalUrl } from './security';
import type { MarketingPost } from './types';

export interface SocialPublishResult {
  ok: boolean;
  platform: MarketingPost['platform'];
  externalPostId?: string;
  publishedLink?: string;
  log: string;
}

const GRAPH_VERSION = 'v22.0';

export function getSocialIntegrationStatus() {
  return {
    facebookConfigured: Boolean(process.env.META_PAGE_ID && process.env.META_PAGE_ACCESS_TOKEN),
    instagramConfigured: Boolean(
      process.env.META_IG_BUSINESS_ACCOUNT_ID && process.env.META_PAGE_ACCESS_TOKEN
    ),
    webhookConfigured: Boolean(process.env.SOCIAL_WEBHOOK_URL),
  };
}

export async function publishToSocialChannel(post: MarketingPost): Promise<SocialPublishResult> {
  const caption = [post.title, post.caption_brief].filter(Boolean).join('\n\n');
  const imageUrl = sanitizeExternalUrl(post.asset_drive_url);

  // 1. Direct Facebook Page Publishing via Meta Graph API
  if (post.platform === 'Facebook') {
    const pageId = process.env.META_PAGE_ID?.trim();
    const token = process.env.META_PAGE_ACCESS_TOKEN?.trim();
    if (!pageId || !token) {
      console.warn('[metaPublisher] Facebook publishing skipped: META_PAGE_ID or META_PAGE_ACCESS_TOKEN missing.');
      return {
        ok: false,
        platform: 'Facebook',
        log: 'Facebook publishing is not connected yet. Please contact your system administrator.',
      };
    }

    const usePhotoEndpoint = imageUrl.startsWith('https://');
    const endpoint = usePhotoEndpoint
      ? `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pageId)}/photos`
      : `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pageId)}/feed`;

    const payload = usePhotoEndpoint
      ? { url: imageUrl, caption, access_token: token }
      : { message: caption, access_token: token };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    const json = (await res.json()) as { id?: string; post_id?: string; error?: { message?: string } };
    if (!res.ok || json.error) {
      console.error('[metaPublisher] Facebook publish error:', json.error?.message || `HTTP ${res.status}`);
      return {
        ok: false,
        platform: 'Facebook',
        log: 'Unable to publish to Facebook right now. Please try again later.',
      };
    }
    const postId = json.post_id || json.id || '';
    return {
      ok: true,
      platform: 'Facebook',
      externalPostId: postId,
      publishedLink: postId ? `https://www.facebook.com/${postId}` : '',
      log: 'Published to Facebook Page.',
    };
  }

  // 2. Direct Instagram Business Publishing
  if (post.platform === 'Instagram') {
    const igId = process.env.META_IG_BUSINESS_ACCOUNT_ID?.trim();
    const token = process.env.META_PAGE_ACCESS_TOKEN?.trim();
    if (!igId || !token) {
      console.warn('[metaPublisher] Instagram publishing skipped: META_IG_BUSINESS_ACCOUNT_ID or META_PAGE_ACCESS_TOKEN missing.');
      return {
        ok: false,
        platform: 'Instagram',
        log: 'Instagram publishing is not connected yet. Please contact your system administrator.',
      };
    }
    if (!imageUrl.startsWith('https://')) {
      return {
        ok: false,
        platform: 'Instagram',
        log: 'Instagram requires a valid public image URL before publishing.',
      };
    }

    // Step 1: Create media container
    const createRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(igId)}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_url: imageUrl,
          caption,
          access_token: token,
        }),
        cache: 'no-store',
      }
    );
    const createJson = (await createRes.json()) as { id?: string; error?: { message?: string } };
    if (!createRes.ok || !createJson.id || createJson.error) {
      console.error('[metaPublisher] Instagram media error:', createJson.error?.message || `HTTP ${createRes.status}`);
      return {
        ok: false,
        platform: 'Instagram',
        log: 'Unable to publish to Instagram right now. Please verify the image URL and try again.',
      };
    }

    // Step 2: Publish container
    const publishRes = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(igId)}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creation_id: createJson.id,
          access_token: token,
        }),
        cache: 'no-store',
      }
    );
    const publishJson = (await publishRes.json()) as { id?: string; error?: { message?: string } };
    if (!publishRes.ok || !publishJson.id || publishJson.error) {
      console.error('[metaPublisher] Instagram publish error:', publishJson.error?.message || `HTTP ${publishRes.status}`);
      return {
        ok: false,
        platform: 'Instagram',
        log: 'Unable to complete Instagram publishing right now. Please try again later.',
      };
    }

    return {
      ok: true,
      platform: 'Instagram',
      externalPostId: publishJson.id,
      publishedLink: 'https://www.instagram.com/',
      log: 'Published to Instagram Business.',
    };
  }

  // 3. LinkedIn, YouTube, TikTok external publishing connector
  const webhookUrl = process.env.SOCIAL_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    console.warn(`[metaPublisher] ${post.platform} publishing skipped: SOCIAL_WEBHOOK_URL missing.`);
    return {
      ok: false,
      platform: post.platform,
      log: `${post.platform} publishing is not connected yet. Please contact your system administrator.`,
    };
  }
  if (!isSafeWebhookUrl(webhookUrl)) {
    console.error('[metaPublisher] SOCIAL_WEBHOOK_URL failed URL safety check.');
    return {
      ok: false,
      platform: post.platform,
      log: `${post.platform} publishing could not be completed. Please contact your system administrator.`,
    };
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.AUTOMATION_WEBHOOK_SECRET
        ? { 'x-webhook-secret': process.env.AUTOMATION_WEBHOOK_SECRET }
        : {}),
    },
    body: JSON.stringify({
      event: 'social.publish',
      platform: post.platform,
      post_id: post.post_id,
      title: post.title,
      caption,
      asset_url: imageUrl,
      country_focus: post.country_focus,
      scheduled_date: post.scheduled_date,
    }),
    cache: 'no-store',
  });

  if (!res.ok) {
    console.error(`[metaPublisher] Social connector returned HTTP ${res.status} for ${post.platform}.`);
    return {
      ok: false,
      platform: post.platform,
      log: `Unable to publish to ${post.platform} right now. Please try again later.`,
    };
  }

  return {
    ok: true,
    platform: post.platform,
    externalPostId: `PUB-${Date.now().toString().slice(-6)}`,
    log: `Sent to ${post.platform} publishing channel.`,
  };
}
