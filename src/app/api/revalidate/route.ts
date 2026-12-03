import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { invalidatePublicBundleCache } from '@/lib/dataStore';

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = request.headers.get('x-revalidate-secret') || '';

  if (!secret || provided !== secret) {
    return NextResponse.json({ ok: false, error: 'Unauthorized revalidation request' }, { status: 401 });
  }

  invalidatePublicBundleCache();
  revalidateTag('cms-data');
  revalidateTag('public_bundle');
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}
