import * as webpush from 'web-push';
import type { PushSubscriptionRecord } from './types';

export interface PushBroadcastPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

export interface PushBroadcastResult {
  configured: boolean;
  attempted: number;
  sent: number;
  failed: number;
  expiredSubIds: string[];
  note: string;
}

export function isVapidConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim()
  );
}

export function getPublicVapidKey(): string {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || '';
}

export async function sendPushBroadcast(
  subscribers: readonly PushSubscriptionRecord[],
  payload: PushBroadcastPayload
): Promise<PushBroadcastResult> {
  const activeSubs = subscribers.filter((s) => s.status === 'Active' && s.endpoint && s.p256dh && s.auth);

  if (!isVapidConfigured()) {
    return {
      configured: false,
      attempted: activeSubs.length,
      sent: 0,
      failed: 0,
      expiredSubIds: [],
      note: 'VAPID keys not yet configured in environment variables (NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT). Notification logged and ready once keys are added.',
    };
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!.trim(),
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!.trim(),
    process.env.VAPID_PRIVATE_KEY!.trim()
  );

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/',
    tag: payload.tag || 'visa-consultancy-alert',
    icon: '/icons/pwa-192x192.png',
    badge: '/icons/pwa-192x192.png',
  });

  let sent = 0;
  let failed = 0;
  const expiredSubIds: string[] = [];

  await Promise.all(
    activeSubs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          message,
          { TTL: 86400 }
        );
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredSubIds.push(sub.sub_id);
        }
      }
    })
  );

  return {
    configured: true,
    attempted: activeSubs.length,
    sent,
    failed,
    expiredSubIds,
    note: `Dispatched to ${sent}/${activeSubs.length} active subscribers.`,
  };
}
