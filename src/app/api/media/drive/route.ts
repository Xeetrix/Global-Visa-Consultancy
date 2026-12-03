import { NextResponse } from 'next/server';
import { getAppsScriptSecret, isAppsScriptConnected } from '@/lib/dataStore';
import { isValidDriveFileId } from '@/lib/visaPrograms';

export const maxDuration = 20;

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB cap

function normalizeMime(raw: string | null): string {
  const base = (raw || '').split(';')[0].trim().toLowerCase();
  if (base === 'image/jpg') return 'image/jpeg';
  return base;
}

async function fetchImageFromAllowlistedUrl(
  url: string,
  timeoutMs = 6000
): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.8',
        'User-Agent': 'WasiaWorldMediaProxy/1.0',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;

    const mime = normalizeMime(res.headers.get('content-type'));
    if (!ALLOWED_IMAGE_MIME.has(mime)) return null;

    const contentLengthHeader = Number(res.headers.get('content-length') || 0);
    if (contentLengthHeader > MAX_IMAGE_BYTES) return null;

    const buffer = await res.arrayBuffer();
    if (!buffer.byteLength || buffer.byteLength > MAX_IMAGE_BYTES) return null;

    return { buffer, contentType: mime };
  } catch {
    return null;
  }
}

async function fetchImageFromAppsScriptPublicBucket(
  fileId: string
): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
  if (!isAppsScriptConnected()) return null;
  const baseUrl = process.env.APPS_SCRIPT_URL?.trim();
  const secret = getAppsScriptSecret();
  if (!baseUrl || !secret) return null;

  try {
    const url = new URL(baseUrl);
    url.searchParams.set('resource', 'media_file');
    url.searchParams.set('id', fileId);
    url.searchParams.set('secret', secret);

    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      ok?: boolean;
      data?: { mimeType?: string; base64Content?: string };
    };
    if (!json?.ok || !json.data?.base64Content) return null;

    const mime = normalizeMime(json.data.mimeType || '');
    if (!ALLOWED_IMAGE_MIME.has(mime)) return null;

    const decoded = Buffer.from(json.data.base64Content, 'base64');
    if (!decoded.byteLength || decoded.byteLength > MAX_IMAGE_BYTES) return null;

    const copy = new Uint8Array(decoded.byteLength);
    copy.set(decoded);
    return { buffer: copy.buffer, contentType: mime };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawId = (searchParams.get('id') || '').trim();

  if (!isValidDriveFileId(rawId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid media identifier.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const etag = `"drive-${rawId}"`;
  const ifNoneMatch = request.headers.get('if-none-match');
  if (ifNoneMatch && ifNoneMatch.replace(/^W\//, '') === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
      },
    });
  }

  const encodedId = encodeURIComponent(rawId);
  const upstreamCandidates = [
    `https://drive.google.com/thumbnail?id=${encodedId}&sz=w1600`,
    `https://lh3.googleusercontent.com/d/${encodedId}=w1600`,
    `https://drive.google.com/uc?export=view&id=${encodedId}`,
  ];

  let resolved: { buffer: ArrayBuffer; contentType: string } | null = null;
  for (const candidate of upstreamCandidates) {
    resolved = await fetchImageFromAllowlistedUrl(candidate);
    if (resolved) break;
  }

  if (!resolved) {
    resolved = await fetchImageFromAppsScriptPublicBucket(rawId);
  }

  if (!resolved) {
    return NextResponse.json(
      { ok: false, error: 'Image unavailable.' },
      {
        status: 404,
        headers: {
          'Cache-Control': 'public, max-age=30, s-maxage=30',
        },
      }
    );
  }

  return new NextResponse(resolved.buffer, {
    status: 200,
    headers: {
      'Content-Type': resolved.contentType,
      'Content-Length': String(resolved.buffer.byteLength),
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
    },
  });
}
