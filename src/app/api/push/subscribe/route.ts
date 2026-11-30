import { NextResponse } from 'next/server';
import { savePushSubscriber } from '@/lib/dataStore';
import { getPublicVapidKey, isVapidConfigured } from '@/lib/push';

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      vapidConfigured: isVapidConfigured(),
      vapidPublicKey: getPublicVapidKey(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
      p256dh?: string;
      auth?: string;
      lang?: 'en' | 'bn';
      device_type?: string;
    };

    const endpoint = String(body.endpoint || '').trim();
    const p256dh = String(body.keys?.p256dh || body.p256dh || '').trim();
    const auth = String(body.keys?.auth || body.auth || '').trim();

    if (!endpoint.startsWith('https://') || !p256dh || !auth) {
      return NextResponse.json(
        { ok: false, error: 'Valid HTTPS push subscription endpoint and keys are required.' },
        { status: 400 }
      );
    }

    const saved = await savePushSubscriber({
      endpoint,
      p256dh,
      auth,
      lang: body.lang === 'bn' ? 'bn' : 'en',
      device_type: body.device_type || 'Web / PWA',
    });

    return NextResponse.json({ ok: true, data: { sub_id: saved.sub_id, status: saved.status } }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Subscription failed.' },
      { status: 400 }
    );
  }
}
