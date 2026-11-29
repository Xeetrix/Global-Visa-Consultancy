import { NextResponse } from 'next/server';
import { trackApplicationByQuery } from '@/lib/dataStore';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get('q') || '').trim();

  if (query.length < 4) {
    return NextResponse.json(
      { ok: false, error: 'Enter a valid Passport Number, Phone Number, or File ID.' },
      { status: 400 }
    );
  }

  const result = await trackApplicationByQuery(query);
  if (!result) {
    return NextResponse.json(
      {
        ok: false,
        error: 'No active file matched this Passport or Phone number. Please verify or contact our desk.',
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, data: result });
}
