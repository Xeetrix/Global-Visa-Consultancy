import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = request.headers.get('x-revalidate-secret') || '';

  if (!secret || provided !== secret) {
    return NextResponse.json({ ok: false, error: 'Unauthorized revalidation request' }, { status: 401 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, revalidatedAt: new Date().toISOString() });
}
