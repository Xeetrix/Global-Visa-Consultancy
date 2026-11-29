import { NextResponse } from 'next/server';
import { extractBearerSession } from '@/lib/auth';
import { getAdminBundle } from '@/lib/dataStore';

export async function GET(request: Request) {
  const session = extractBearerSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const bundle = await getAdminBundle();
  // Never leak pin_hash to browser client
  const sanitizedEmployees = bundle.employees.map((emp) => ({
    ...emp,
    pin_hash: emp.pin_hash ? 'configured' : '',
  }));

  return NextResponse.json({
    ok: true,
    user: session,
    data: {
      ...bundle,
      employees: sanitizedEmployees,
    },
  });
}
