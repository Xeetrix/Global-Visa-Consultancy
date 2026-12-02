import { NextResponse } from 'next/server';
import { getPublicBundle } from '@/lib/dataStore';
import { getPublicVapidKey, isVapidConfigured } from '@/lib/push';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * Mobile-App Ready Versioned Public Bootstrap Endpoint (Flutter / React Native / PWA)
 */
export async function GET() {
  const bundle = await getPublicBundle();
  return NextResponse.json(
    {
      ok: true,
      meta: {
        api_version: 'v1',
        vapid_configured: isVapidConfigured(),
        vapid_public_key: getPublicVapidKey(),
      },
      data: bundle,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
