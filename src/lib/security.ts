import type { PaymentMethod } from './types';

const ALLOWED_SCHEMES = new Set(['http:', 'https:']);

export function sanitizeExternalUrl(raw: string | undefined | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') ? '' : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_SCHEMES.has(parsed.protocol)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export function isAllowedPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'bKash' || value === 'Bank Transfer';
}

export function isSafeWebhookUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function maskApplicantName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Applicant';
  return parts
    .map((part) => {
      if (part.length <= 2) return part[0] + '*';
      return part.slice(0, 2) + '*'.repeat(Math.min(part.length - 2, 4));
    })
    .join(' ');
}

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

const TECHNICAL_ERROR_PATTERNS = [
  /apps\s*script/i,
  /code\.gs/i,
  /api_secret/i,
  /script\s*properties/i,
  /vercel/i,
  /vapid/i,
  /meta_page/i,
  /meta_ig/i,
  /social_webhook/i,
  /webhook/i,
  /ssrf/i,
  /non-json/i,
  /returned\s+http\s+\d+/i,
  /econnrefused|enotfound|etimedout|fetch\s+failed/i,
  /unauthorized:\s*api_secret/i,
  /google\s*sheets/i,
  /spreadsheet/i,
  /\/exec\b/i,
];

/**
 * Ensures internal/developer error messages never leak into the Admin or Public UI.
 * Genuine user-facing validation errors pass through unchanged; technical errors
 * return a concise, polite message.
 */
export function sanitizeUserFacingError(
  err: unknown,
  fallback = 'Unable to save changes right now. Please try again in a moment.'
): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (TECHNICAL_ERROR_PATTERNS.some((rx) => rx.test(trimmed))) {
    return fallback;
  }
  if (trimmed.length > 180) {
    return fallback;
  }
  return trimmed;
}
