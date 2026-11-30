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
      return {
        ok: false,
        platform: 'Facebook',
        log: 'META_PAGE_ID and META_PAGE_ACCESS_TOKEN are not configured in Vercel Environment Variables yet.',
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
      return {
        ok: false,
        platform: 'Facebook',
        log: `Meta Facebook API error: ${json.error?.message || `HTTP ${res.status}`}`,
      };
    }
    const postId = json.post_id || json.id || '';
    return {
      ok: true,
      platform: 'Facebook',
      externalPostId: postId,
      publishedLink: postId ? `https://www.facebook.com/${postId}` : '',
      log: `Published directly to Facebook Page (Post ID: ${postId}).`,
    };
  }

  // 2. Direct Instagram Business Publishing via Meta Graph API (2-step container flow)
  if (post.platform === 'Instagram') {
    const igId = process.env.META_IG_BUSINESS_ACCOUNT_ID?.trim();
    const token = process.env.META_PAGE_ACCESS_TOKEN?.trim();
    if (!igId || !token) {
      return {
        ok: false,
        platform: 'Instagram',
        log: 'META_IG_BUSINESS_ACCOUNT_ID and META_PAGE_ACCESS_TOKEN are not configured in Vercel Environment Variables yet.',
      };
    }
    if (!imageUrl.startsWith('https://')) {
      return {
        ok: false,
        platform: 'Instagram',
        log: 'Instagram Business API requires a public https:// image URL in the Asset URL field.',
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
      return {
        ok: false,
        platform: 'Instagram',
        log: `Instagram media container error: ${createJson.error?.message || `HTTP ${createRes.status}`}`,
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
      return {
        ok: false,
        platform: 'Instagram',
        log: `Instagram publish error: ${publishJson.error?.message || `HTTP ${publishRes.status}`}`,
      };
    }

    return {
      ok: true,
      platform: 'Instagram',
      externalPostId: publishJson.id,
      publishedLink: 'https://www.instagram.com/',
      log: `Published directly to Instagram Business (Media ID: ${publishJson.id}).`,
    };
  }

  // 3. LinkedIn, YouTube, TikTok via Make.com / n8n Webhook
  const webhookUrl = process.env.SOCIAL_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return {
      ok: false,
      platform: post.platform,
      log: `SOCIAL_WEBHOOK_URL is not configured yet for ${post.platform} (connect a Make.com or n8n Webhook in Vercel).`,
    };
  }
  if (!isSafeWebhookUrl(webhookUrl)) {
    return {
      ok: false,
      platform: post.platform,
      log: 'SOCIAL_WEBHOOK_URL failed SSRF safety validation. Use a public https:// webhook endpoint.',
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
    return {
      ok: false,
      platform: post.platform,
      log: `Social webhook returned HTTP ${res.status}.`,
    };
  }

  return {
    ok: true,
    platform: post.platform,
    externalPostId: `WH-${Date.now().toString().slice(-6)}`,
    log: `Dispatched ${post.platform} publishing payload to configured Make/n8n Webhook.`,
  };
}
