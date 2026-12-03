import { after, NextResponse } from 'next/server';
import { extractBearerSession } from '@/lib/auth';
import {
  assertPersistentBackendForWrite,
  createLeadRecord,
  getAdminBundle,
  getAllEmployeesForAuth,
  recordAuditLog,
  upsertMarketingPost,
} from '@/lib/dataStore';
import {
  deleteMetaComment,
  deleteMetaPost,
  getMetaAdsReport,
  getMetaFormLeads,
  getMetaInboxThreads,
  getMetaLeadGenForms,
  getMetaLiveFeed,
  getMetaOverview,
  getMetaPostComments,
  getMetaThreadMessages,
  mapMetaLeadFieldsToCrmLead,
  publishOrScheduleMetaPost,
  replyToMetaComment,
  sendMetaInboxReply,
  setMetaAdCampaignStatus,
  setMetaCommentHidden,
} from '@/lib/metaHub';
import { hasPermission, resolvePermissionsForEmployee } from '@/lib/permissions';
import { sanitizeExternalUrl, sanitizeUserFacingError } from '@/lib/security';
import { resolveAbsoluteMediaUrl } from '@/lib/visaPrograms';
import type { PermissionKey } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

async function resolveAuthedMetaSession(request: Request): Promise<
  | {
      ok: true;
      email: string;
      fullName: string;
      permissions: PermissionKey[];
    }
  | { ok: false; response: NextResponse }
> {
  const session = extractBearerSession(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 }),
    };
  }

  if (session.role === 'Super Admin') {
    return {
      ok: true,
      email: session.email,
      fullName: session.fullName,
      permissions: resolvePermissionsForEmployee({ role: 'Super Admin' }),
    };
  }

  const employees = await getAllEmployeesForAuth();
  const matched = employees.find(
    (e) => e.email.toLowerCase() === session.email.toLowerCase()
  );
  if (matched && matched.status === 'Inactive') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Your staff account is inactive.' },
        { status: 403 }
      ),
    };
  }
  const permissions = matched ? resolvePermissionsForEmployee(matched) : session.permissions;
  return {
    ok: true,
    email: session.email,
    fullName: session.fullName,
    permissions,
  };
}

function queueAudit(entry: {
  actor_email: string;
  actor_name: string;
  action: string;
  target: string;
  summary: string;
}) {
  try {
    after(() =>
      recordAuditLog(entry).catch((e) => {
        console.warn('[api/admin/meta] Background audit log skipped:', e);
      })
    );
  } catch {
    void recordAuditLog(entry).catch(() => {});
  }
}

export async function GET(request: Request) {
  const auth = await resolveAuthedMetaSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const view = searchParams.get('view') || 'overview';
  const refresh = searchParams.get('refresh') === '1';

  try {
    switch (view) {
      case 'overview': {
        if (
          !hasPermission(auth.permissions, [
            'meta.hub_view',
            'marketing.publish_meta',
            'meta.engage',
            'meta.leads_sync',
            'meta.ads_view',
          ])
        ) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const rawRange = Number(searchParams.get('range') || 28);
        const rangeDays: 7 | 28 | 90 = rawRange === 7 ? 7 : rawRange === 90 ? 90 : 28;
        const data = await getMetaOverview(rangeDays, refresh);
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      case 'feed': {
        if (!hasPermission(auth.permissions, ['meta.hub_view', 'marketing.publish_meta', 'meta.engage'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const data = await getMetaLiveFeed(25);
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      case 'comments': {
        if (!hasPermission(auth.permissions, ['meta.hub_view', 'meta.engage', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const postId = searchParams.get('postId') || '';
        const data = await getMetaPostComments(postId);
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      case 'inbox': {
        if (!hasPermission(auth.permissions, ['meta.engage', 'meta.hub_view', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const rawChannel = searchParams.get('channel') || 'all';
        const channel =
          rawChannel === 'messenger' || rawChannel === 'instagram' ? rawChannel : 'all';
        const data = await getMetaInboxThreads(channel);
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      case 'messages': {
        if (!hasPermission(auth.permissions, ['meta.engage', 'meta.hub_view', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const threadId = searchParams.get('threadId') || '';
        const data = await getMetaThreadMessages(threadId);
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      case 'lead_forms': {
        if (!hasPermission(auth.permissions, ['meta.leads_sync', 'crm.create', 'meta.hub_view'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const data = await getMetaLeadGenForms();
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      case 'form_leads': {
        if (!hasPermission(auth.permissions, ['meta.leads_sync', 'crm.create', 'meta.hub_view'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const formId = searchParams.get('formId') || '';
        const formName = searchParams.get('formName') || 'Facebook Lead Form';
        const { leads, warning } = await getMetaFormLeads(formId, 40);
        const mapped = leads.map((entry) => ({
          ...mapMetaLeadFieldsToCrmLead(entry, formName),
          created_time: entry.created_time,
        }));
        return NextResponse.json(
          { ok: true, data: { leads: mapped, warning } },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      case 'ads': {
        if (!hasPermission(auth.permissions, ['meta.ads_view', 'meta.hub_view', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const accountId = searchParams.get('accountId') || undefined;
        const datePreset = searchParams.get('datePreset') || 'last_30d';
        const data = await getMetaAdsReport(accountId, datePreset);
        return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported Meta view.' }, { status: 400 });
    }
  } catch (err) {
    console.error('[api/admin/meta GET] Error:', err);
    return NextResponse.json(
      {
        ok: false,
        error: sanitizeUserFacingError(err, 'Unable to load Meta data right now.'),
      },
      { status: 400 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await resolveAuthedMetaSession(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as { action?: string; payload?: Record<string, unknown> };
    const action = body.action || '';
    const payload = body.payload || {};

    switch (action) {
      case 'publish_post': {
        if (!hasPermission(auth.permissions, 'marketing.publish_meta')) {
          return NextResponse.json(
            { ok: false, error: 'You do not have permission to publish to Meta channels.' },
            { status: 403 }
          );
        }
        const rawPlatforms = Array.isArray(payload.platforms) ? payload.platforms : ['Facebook'];
        const platforms = rawPlatforms.filter(
          (p): p is 'Facebook' | 'Instagram' => p === 'Facebook' || p === 'Instagram'
        );
        if (platforms.length === 0) {
          return NextResponse.json(
            { ok: false, error: 'Select at least one platform (Facebook or Instagram).' },
            { status: 400 }
          );
        }
        const mode = payload.mode === 'schedule' ? 'schedule' : 'publish_now';
        const facebookCaption = String(payload.facebookCaption || '').trim();
        const instagramCaption = String(payload.instagramCaption || facebookCaption).trim();
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
        const rawImage = sanitizeExternalUrl(String(payload.imageUrl || ''));
        const imageUrl = rawImage ? resolveAbsoluteMediaUrl(rawImage, siteUrl) || rawImage : '';
        const linkUrl = sanitizeExternalUrl(String(payload.linkUrl || ''));
        const scheduledAt = payload.scheduledAt ? String(payload.scheduledAt) : undefined;
        const title = String(payload.title || facebookCaption.slice(0, 72) || 'Meta Social Post');

        const outcome = await publishOrScheduleMetaPost({
          platforms,
          facebookCaption,
          instagramCaption,
          imageUrl,
          linkUrl,
          mode,
          scheduledAt,
        });

        // Persist calendar log best-effort if persistent backend is configured
        for (const r of outcome.results) {
          try {
            await upsertMarketingPost({
              post_id: '',
              platform: r.platform,
              scheduled_date: scheduledAt
                ? scheduledAt.slice(0, 10)
                : new Date().toISOString().slice(0, 10),
              country_focus: String(payload.countryFocus || 'General'),
              title,
              caption_brief: r.platform === 'Instagram' ? instagramCaption : facebookCaption,
              asset_drive_url: imageUrl,
              assigned_to: auth.email,
              status: r.ok ? (r.scheduled ? 'Scheduled' : 'Published') : 'Failed',
              published_link: r.publishedLink || '',
              external_post_id: r.externalPostId || '',
              publish_log: r.message,
            });
          } catch (calErr) {
            console.warn('[api/admin/meta] Calendar log skipped:', calErr);
          }
        }

        queueAudit({
          actor_email: auth.email,
          actor_name: auth.fullName,
          action: mode === 'schedule' ? 'meta.schedule_post' : 'meta.publish_post',
          target: platforms.join('+'),
          summary: `${mode === 'schedule' ? 'Scheduled' : 'Published'} "${title}" to ${platforms.join(', ')}.`,
        });

        if (!outcome.ok) {
          return NextResponse.json(
            {
              ok: false,
              error: outcome.results.map((r) => `${r.platform}: ${r.message}`).join(' · '),
              data: outcome,
            },
            { status: 400 }
          );
        }
        return NextResponse.json({
          ok: true,
          data: outcome,
          message: outcome.results.map((r) => `${r.platform}: ${r.message}`).join(' · '),
        });
      }

      case 'delete_post': {
        if (!hasPermission(auth.permissions, 'marketing.publish_meta')) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const postId = String(payload.postId || '');
        const res = await deleteMetaPost(postId);
        if (!res.ok) return NextResponse.json({ ok: false, error: res.message }, { status: 400 });
        queueAudit({
          actor_email: auth.email,
          actor_name: auth.fullName,
          action: 'meta.delete_post',
          target: postId,
          summary: `Deleted Meta post ${postId}.`,
        });
        return NextResponse.json({ ok: true, message: res.message });
      }

      case 'reply_comment': {
        if (!hasPermission(auth.permissions, ['meta.engage', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const commentId = String(payload.commentId || '');
        const message = String(payload.message || '');
        const res = await replyToMetaComment(commentId, message);
        if (!res.ok) return NextResponse.json({ ok: false, error: res.message }, { status: 400 });
        queueAudit({
          actor_email: auth.email,
          actor_name: auth.fullName,
          action: 'meta.reply_comment',
          target: commentId,
          summary: `Replied to social comment ${commentId}.`,
        });
        return NextResponse.json({ ok: true, data: res, message: res.message });
      }

      case 'hide_comment': {
        if (!hasPermission(auth.permissions, ['meta.engage', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const commentId = String(payload.commentId || '');
        const isHidden = Boolean(payload.isHidden);
        const res = await setMetaCommentHidden(commentId, isHidden);
        if (!res.ok) return NextResponse.json({ ok: false, error: res.message }, { status: 400 });
        return NextResponse.json({ ok: true, message: res.message });
      }

      case 'delete_comment': {
        if (!hasPermission(auth.permissions, ['meta.engage', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const commentId = String(payload.commentId || '');
        const res = await deleteMetaComment(commentId);
        if (!res.ok) return NextResponse.json({ ok: false, error: res.message }, { status: 400 });
        return NextResponse.json({ ok: true, message: res.message });
      }

      case 'send_message': {
        if (!hasPermission(auth.permissions, ['meta.engage', 'marketing.publish_meta'])) {
          return NextResponse.json({ ok: false, error: 'Permission denied.' }, { status: 403 });
        }
        const recipientId = String(payload.recipientId || '');
        const text = String(payload.text || '');
        const res = await sendMetaInboxReply(recipientId, text);
        if (!res.ok) return NextResponse.json({ ok: false, error: res.message }, { status: 400 });
        return NextResponse.json({ ok: true, data: res, message: res.message });
      }

      case 'sync_lead_ads': {
        if (!hasPermission(auth.permissions, ['meta.leads_sync', 'crm.create'])) {
          return NextResponse.json(
            { ok: false, error: 'You do not have permission to sync Lead Ads into CRM.' },
            { status: 403 }
          );
        }
        assertPersistentBackendForWrite();
        const selectedFormId = String(payload.formId || '').trim();
        const { forms, warning } = await getMetaLeadGenForms();
        const targetForms = selectedFormId
          ? forms.filter((f) => f.id === selectedFormId)
          : forms;

        if (targetForms.length === 0) {
          return NextResponse.json(
            {
              ok: false,
              error: warning || 'No active Lead Ads forms found on your Facebook Page yet.',
            },
            { status: 400 }
          );
        }

        const bundle = await getAdminBundle();
        const existingNotes = bundle.leads.map((l) => l.notes || '');
        const existingPhoneSet = new Set(
          bundle.leads.map((l) => `${l.phone.replace(/\D/g, '')}::${l.source}`).filter(Boolean)
        );

        let imported = 0;
        let skipped = 0;
        const createdIds: string[] = [];

        for (const form of targetForms) {
          const { leads } = await getMetaFormLeads(form.id, 50);
          for (const rawEntry of leads) {
            const marker = `[MetaLead:${rawEntry.id}]`;
            if (existingNotes.some((n) => n.includes(marker))) {
              skipped += 1;
              continue;
            }
            const mapped = mapMetaLeadFieldsToCrmLead(rawEntry, form.name);
            const phoneDigits = mapped.phone.replace(/\D/g, '');
            const dedupeKey = phoneDigits ? `${phoneDigits}::${mapped.source}` : '';
            if (dedupeKey && existingPhoneSet.has(dedupeKey)) {
              skipped += 1;
              continue;
            }
            const created = await createLeadRecord({
              full_name: mapped.full_name,
              phone: mapped.phone,
              email: mapped.email,
              target_country: mapped.target_country,
              visa_category: mapped.visa_category,
              education_or_profile: mapped.education_or_profile,
              source: mapped.source,
              assigned_to: auth.email,
              notes: mapped.notes,
            });
            existingNotes.push(mapped.notes);
            if (dedupeKey) existingPhoneSet.add(dedupeKey);
            createdIds.push(created.lead_id);
            imported += 1;
          }
        }

        queueAudit({
          actor_email: auth.email,
          actor_name: auth.fullName,
          action: 'meta.sync_lead_ads',
          target: selectedFormId || 'ALL_FORMS',
          summary: `Synced Facebook Lead Ads into CRM (${imported} new, ${skipped} already synced).`,
        });

        return NextResponse.json({
          ok: true,
          data: { imported, skipped, createdIds },
          message:
            imported > 0
              ? `Synced ${imported} new Facebook Lead Ad(s) into CRM (${skipped} duplicates skipped).`
              : `All leads are already synced (${skipped} checked).`,
        });
      }

      case 'convert_social_to_lead': {
        if (!hasPermission(auth.permissions, ['meta.leads_sync', 'crm.create'])) {
          return NextResponse.json(
            { ok: false, error: 'You do not have permission to create CRM leads.' },
            { status: 403 }
          );
        }
        assertPersistentBackendForWrite();
        const fullName = String(payload.full_name || 'Social Inquiry').trim();
        const phone = String(payload.phone || 'Via Social DM').trim();
        const email = String(payload.email || '').trim();
        const source = String(payload.source || 'Facebook Social Inquiry').trim();
        const targetCountry = String(payload.target_country || 'General Inquiry').trim();
        const notes = String(payload.notes || '').trim();

        const created = await createLeadRecord({
          full_name: fullName,
          phone,
          email,
          target_country: targetCountry,
          visa_category: 'Study / Work Visa',
          education_or_profile: String(payload.education_or_profile || source).trim(),
          source,
          assigned_to: auth.email,
          notes,
        });

        queueAudit({
          actor_email: auth.email,
          actor_name: auth.fullName,
          action: 'meta.convert_social_to_lead',
          target: created.lead_id,
          summary: `Converted ${source} from ${fullName} into CRM lead ${created.lead_id}.`,
        });

        return NextResponse.json({
          ok: true,
          data: created,
          message: `Added ${fullName} to CRM Pipeline (${created.lead_id}).`,
        });
      }

      case 'toggle_ad_campaign': {
        if (!hasPermission(auth.permissions, 'meta.ads_view')) {
          return NextResponse.json(
            { ok: false, error: 'You do not have permission to manage Meta Ad Campaigns.' },
            { status: 403 }
          );
        }
        const campaignId = String(payload.campaignId || '');
        const status = payload.status === 'ACTIVE' ? 'ACTIVE' : 'PAUSED';
        const res = await setMetaAdCampaignStatus(campaignId, status);
        if (!res.ok) return NextResponse.json({ ok: false, error: res.message }, { status: 400 });

        queueAudit({
          actor_email: auth.email,
          actor_name: auth.fullName,
          action: 'meta.toggle_ad_campaign',
          target: campaignId,
          summary: `Updated Meta Ad Campaign ${campaignId} to ${status}.`,
        });

        return NextResponse.json({ ok: true, message: res.message });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported Meta action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('[api/admin/meta POST] Error:', err);
    return NextResponse.json(
      {
        ok: false,
        error: sanitizeUserFacingError(err, 'Unable to complete Meta action right now.'),
      },
      { status: 400 }
    );
  }
}
