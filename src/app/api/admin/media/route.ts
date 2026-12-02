import { NextResponse } from 'next/server';
import { extractBearerSession } from '@/lib/auth';
import { getAllEmployeesForAuth, uploadMediaAsset } from '@/lib/dataStore';
import { hasPermission, resolvePermissionsForEmployee } from '@/lib/permissions';
import { sanitizeUserFacingError } from '@/lib/security';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ALLOWED_BUCKETS = new Set([
  'logos',
  'countries',
  'blogs',
  'stories',
  'notices',
  'marketing',
] as const);

type AllowedBucket = 'logos' | 'countries' | 'blogs' | 'stories' | 'notices' | 'marketing';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

const MAX_BASE64_LENGTH = 5_800_000; // ~4.2 MB decoded

export async function POST(request: Request) {
  const session = extractBearerSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const permissions =
      session.role === 'Super Admin'
        ? resolvePermissionsForEmployee({ role: 'Super Admin' })
        : (() => {
            return session.permissions;
          })();

    if (session.role !== 'Super Admin') {
      const employees = await getAllEmployeesForAuth();
      const matched = employees.find((e) => e.email.toLowerCase() === session.email.toLowerCase());
      if (matched && matched.status === 'Inactive') {
        return NextResponse.json({ ok: false, error: 'Your staff account is inactive.' }, { status: 403 });
      }
      const freshPerms = matched ? resolvePermissionsForEmployee(matched) : permissions;
      const canUpload = hasPermission(freshPerms, [
        'settings.view_edit',
        'cms.countries_manage',
        'cms.notices_manage',
        'cms.blogs_manage',
        'cms.stories_manage',
        'marketing.draft',
      ]);
      if (!canUpload) {
        return NextResponse.json(
          { ok: false, error: 'You do not have permission to upload media files.' },
          { status: 403 }
        );
      }
    }

    const body = (await request.json()) as {
      bucket?: string;
      subfolder?: string;
      fileName?: string;
      mimeType?: string;
      base64Content?: string;
    };

    const bucket = String(body.bucket || 'countries') as AllowedBucket;
    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json({ ok: false, error: 'Invalid upload destination.' }, { status: 400 });
    }

    const mimeType = String(body.mimeType || '').toLowerCase().trim();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { ok: false, error: 'Only JPG, PNG, WebP, GIF images or PDF files are allowed.' },
        { status: 400 }
      );
    }

    const base64Content = String(body.base64Content || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (!base64Content || base64Content.length > MAX_BASE64_LENGTH) {
      return NextResponse.json(
        { ok: false, error: 'File is empty or exceeds the 4 MB upload limit.' },
        { status: 400 }
      );
    }

    const rawName = String(body.fileName || 'upload').trim();
    const safeFileName = rawName.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120) || 'asset';

    const uploaded = await uploadMediaAsset({
      bucket,
      subfolder: body.subfolder ? String(body.subfolder).replace(/[^a-zA-Z0-9_-]+/g, '_') : undefined,
      fileName: safeFileName,
      mimeType,
      base64Content,
    });

    return NextResponse.json(
      { ok: true, data: uploaded },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[api/admin/media] Upload failed:', err);
    return NextResponse.json(
      {
        ok: false,
        error: sanitizeUserFacingError(
          err,
          'Could not upload file right now. Please try again or paste an image link.'
        ),
      },
      { status: 400 }
    );
  }
}
