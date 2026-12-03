import crypto from 'crypto';
import { after, NextResponse } from 'next/server';
import { createLeadRecord, getAdminBundle } from '@/lib/dataStore';
import { runFrontDeskAutoTriage } from '@/lib/ai-team/pipelines';
import {
  fetchSingleMetaLead,
  mapMetaLeadFieldsToCrmLead,
  verifyMetaWebhookSignature,
} from '@/lib/metaHub';
import type { Lead } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Meta Webhook Verification Challenge (GET)
 * Configure Callback URL: https://<your-domain>/api/webhooks/meta
 * Verify Token: META_WEBHOOK_VERIFY_TOKEN (set in Vercel environment variables)
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode') || '';
  const token = searchParams.get('hub.verify_token') || '';
  const challenge = searchParams.get('hub.challenge') || '';

  const expected = (
    process.env.META_WEBHOOK_VERIFY_TOKEN ||
    process.env.AUTOMATION_WEBHOOK_SECRET ||
    ''
  ).trim();

  if (!expected) {
    return NextResponse.json(
      { ok: false, error: 'META_WEBHOOK_VERIFY_TOKEN is not configured on the server.' },
      { status: 503 }
    );
  }

  if (mode === 'subscribe' && token && timingSafeTextEqual(token, expected)) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  return NextResponse.json({ ok: false, error: 'Invalid webhook verification token.' }, { status: 403 });
}

interface MetaWebhookBody {
  object?: string;
  entry?: {
    id?: string;
    changes?: {
      field?: string;
      value?: {
        leadgen_id?: string;
        form_id?: string;
        page_id?: string;
        ad_id?: string;
      };
    }[];
  }[];
}

/**
 * Real-Time Meta Webhook Receiver (POST)
 * Validates X-Hub-Signature-256 HMAC when META_APP_SECRET is configured,
 * then pulls incoming `leadgen` submissions and syncs deduplicated leads into CRM.
 */
export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const appSecret = (process.env.META_APP_SECRET || '').trim();

    if (appSecret) {
      const sig = request.headers.get('x-hub-signature-256');
      if (!verifyMetaWebhookSignature(rawBody, sig, appSecret)) {
        console.warn('[api/webhooks/meta] Rejected payload with invalid X-Hub-Signature-256.');
        return NextResponse.json({ ok: false, error: 'Invalid signature.' }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody) as MetaWebhookBody;
    if (payload.object !== 'page' && payload.object !== 'instagram') {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const leadgenIds: string[] = [];
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        if (change.field === 'leadgen' && change.value?.leadgen_id) {
          leadgenIds.push(String(change.value.leadgen_id));
        }
      }
    }

    let imported = 0;
    const newlyCreatedLeads: Lead[] = [];
    if (leadgenIds.length > 0) {
      const bundle = await getAdminBundle();
      const existingNotes = bundle.leads.map((l) => l.notes || '');

      for (const leadgenId of leadgenIds) {
        const marker = `[MetaLead:${leadgenId}]`;
        if (existingNotes.some((n) => n.includes(marker))) {
          continue;
        }
        const metaLead = await fetchSingleMetaLead(leadgenId);
        if (!metaLead) continue;
        const mapped = mapMetaLeadFieldsToCrmLead(metaLead, 'Facebook Instant Lead Ad');
        const createdLead = await createLeadRecord({
          full_name: mapped.full_name,
          phone: mapped.phone,
          email: mapped.email,
          target_country: mapped.target_country,
          visa_category: mapped.visa_category,
          education_or_profile: mapped.education_or_profile,
          source: mapped.source,
          notes: mapped.notes,
        });
        newlyCreatedLeads.push(createdLead);
        existingNotes.push(mapped.notes);
        imported += 1;
      }
    }

    if (newlyCreatedLeads.length > 0) {
      after(async () => {
        for (const lead of newlyCreatedLeads) {
          try {
            await runFrontDeskAutoTriage({
              lead,
              triggeredBy: 'Meta Lead Ads Webhook (Auto-Triage)',
              enforceToggle: true,
            });
          } catch (triageErr) {
            console.warn(
              '[api/webhooks/meta auto-triage skipped]',
              triageErr instanceof Error ? triageErr.message : triageErr
            );
          }
        }
      });
    }

    return NextResponse.json({ ok: true, imported });
  } catch (err) {
    console.error('[api/webhooks/meta POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Invalid webhook payload.' }, { status: 400 });
  }
}
