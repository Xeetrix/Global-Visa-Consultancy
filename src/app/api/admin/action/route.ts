import { revalidatePath, revalidateTag } from 'next/cache';
import { after, NextResponse } from 'next/server';
import { extractBearerSession, hashPin } from '@/lib/auth';
import {
  assertPersistentBackendForWrite,
  attachStudentDocument,
  clearDemoData,
  createLeadRecord,
  createPaymentRecord,
  deleteBlogPost,
  deleteCountryProgram,
  deleteEmployeeRecord,
  deleteLeadRecord,
  deleteMarketingPost,
  deleteNoticeItem,
  deletePartnerLedgerRecord,
  deletePartnerRecord,
  deletePaymentRecord,
  deleteStudentRecord,
  deleteSuccessStory,
  dispatchAutomationEvent,
  getAdminBundle,
  getAllEmployeesForAuth,
  invalidatePublicBundleCache,
  isAppsScriptConnected,
  recordAttendanceLog,
  recordAuditLog,
  repairBackendSchemaAndStorage,
  runMorningAttendanceCheck,
  saveSiteSettings,
  testSheetsConnection,
  triggerPushBroadcast,
  updateLeadRecord,
  updateOrDeleteStudentDocument,
  upsertBlogPost,
  upsertCountryProgram,
  upsertEmployeeRecord,
  upsertMarketingPost,
  upsertNoticeItem,
  upsertPartnerLedgerRecord,
  upsertPartnerRecord,
  upsertStudentRecord,
  upsertSuccessStory,
} from '@/lib/dataStore';
import { buildCmsAutoPostCaption, publishOrScheduleMetaPost } from '@/lib/metaHub';
import { publishToSocialChannel } from '@/lib/metaPublisher';
import {
  getRequiredPermissionsForAction,
  hasAllPermissions,
  hasPermission,
  normalizeRole,
  resolvePermissionsForEmployee,
} from '@/lib/permissions';
import { sanitizeExternalUrl, sanitizeUserFacingError } from '@/lib/security';
import { normalizeDriveImageUrl, resolveAbsoluteMediaUrl } from '@/lib/visaPrograms';
import type {
  AttendanceLog,
  BlogPost,
  ClientNoteEntry,
  CountryProgram,
  Employee,
  Lead,
  MarketingPost,
  NoticeItem,
  Partner,
  PartnerLedgerEntry,
  PermissionKey,
  SiteSettings,
  StudentFile,
  SuccessStory,
} from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function revalidatePublicSite(extraPaths: string[] = []) {
  invalidatePublicBundleCache();
  try {
    revalidateTag('cms-data');
    revalidateTag('public_bundle');
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/manifest.webmanifest');
    revalidatePath('/sitemap.xml');
    for (const p of extraPaths) {
      revalidatePath(p);
    }
  } catch {
    // Ignore outside request lifecycle
  }
}

function queueAuditLog(entry: {
  actor_email: string;
  actor_name: string;
  action: string;
  target: string;
  summary: string;
}) {
  try {
    after(() =>
      recordAuditLog(entry).catch((e) => {
        console.warn('[api/admin/action] Background audit log skipped:', e);
      })
    );
  } catch {
    void recordAuditLog(entry).catch(() => {});
  }
}

export async function POST(request: Request) {
  const session = extractBearerSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { action?: string; payload?: Record<string, unknown> };
    const action = body.action || '';
    const payload = body.payload || {};

    // Resolve freshest permissions on server before executing any action.
    // Super Admin always holds all permissions — skip extra Employees fetch unless needed by action.
    const needsEmployeesList =
      session.role !== 'Super Admin' ||
      action === 'upsert_employee' ||
      action === 'update_employee_permissions';
    const employees = needsEmployeesList ? await getAllEmployeesForAuth() : [];
    const matchedEmp =
      session.role === 'Super Admin'
        ? undefined
        : employees.find((e) => e.email.toLowerCase() === session.email.toLowerCase());
    if (matchedEmp && matchedEmp.status === 'Inactive') {
      return NextResponse.json({ ok: false, error: 'Your staff account is inactive.' }, { status: 403 });
    }
    const permissions =
      session.role === 'Super Admin'
        ? resolvePermissionsForEmployee({ role: 'Super Admin' })
        : matchedEmp
        ? resolvePermissionsForEmployee(matchedEmp)
        : session.permissions;

    const reqCheck = getRequiredPermissionsForAction(action, payload);
    if (!reqCheck) {
      return NextResponse.json({ ok: false, error: `Unknown action: ${action}` }, { status: 400 });
    }
    const allowed =
      reqCheck.mode === 'all'
        ? hasAllPermissions(permissions, reqCheck.required)
        : hasPermission(permissions, reqCheck.required);
    if (!allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: 'You do not have permission to perform this action.',
        },
        { status: 403 }
      );
    }

    if (action !== 'test_sheets_connection' && action !== 'test_webhook') {
      assertPersistentBackendForWrite();
    }

    switch (action) {
      case 'create_lead': {
        const created = await createLeadRecord({
          full_name: String(payload.full_name || ''),
          phone: String(payload.phone || ''),
          email: String(payload.email || ''),
          passport_no: String(payload.passport_no || ''),
          target_country: String(payload.target_country || ''),
          visa_category: String(payload.visa_category || 'Study / Work Visa'),
          education_or_profile: String(payload.education_or_profile || ''),
          source: String(payload.source || 'Admin Manual Entry'),
          partner_id: String(payload.partner_id || ''),
          partner_name: String(payload.partner_name || ''),
          assigned_to: String(payload.assigned_to || session.email),
          notes: String(payload.notes || ''),
        });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: created.lead_id,
          summary: `Added new lead ${created.full_name} (${created.target_country}).`,
        });
        return NextResponse.json({ ok: true, data: created }, { status: 201 });
      }

      case 'update_lead': {
        const updated = await updateLeadRecord(payload as unknown as Partial<Lead> & { lead_id: string });
        if (!updated) {
          return NextResponse.json({ ok: false, error: 'Lead not found.' }, { status: 404 });
        }
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: updated.lead_id,
          summary: `Updated lead ${updated.full_name} (Stage: ${updated.stage}).`,
        });
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'add_lead_note': {
        const leadId = String(payload.lead_id || '');
        const text = String(payload.text || '').trim();
        if (!leadId || !text) {
          return NextResponse.json({ ok: false, error: 'Note text is required.' }, { status: 400 });
        }
        const bundle = await getAdminBundle();
        const lead = bundle.leads.find((l) => l.lead_id === leadId);
        if (!lead) return NextResponse.json({ ok: false, error: 'Lead not found.' }, { status: 404 });
        const newNote: ClientNoteEntry = {
          note_id: `NOTE-${Date.now().toString().slice(-5)}`,
          author: session.fullName,
          text,
          created_at: new Date().toISOString(),
        };
        const updated = await updateLeadRecord({
          lead_id: leadId,
          notes: text,
          notes_log: [newNote, ...(lead.notes_log || [])],
        });
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'delete_lead': {
        const leadId = String(payload.lead_id || '');
        await deleteLeadRecord(leadId);
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: leadId,
          summary: `Deleted lead ${leadId}.`,
        });
        return NextResponse.json({ ok: true });
      }

      case 'convert_lead_to_student':
      case 'upsert_student': {
        const student = await upsertStudentRecord(
          payload as unknown as Partial<StudentFile> & {
            full_name: string;
            phone: string;
            target_country: string;
          }
        );
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: student.student_id,
          summary: `Saved student file ${student.full_name} (${student.current_stage}).`,
        });
        return NextResponse.json({ ok: true, data: student });
      }

      case 'add_student_note': {
        const studentId = String(payload.student_id || '');
        const text = String(payload.text || '').trim();
        if (!studentId || !text) {
          return NextResponse.json({ ok: false, error: 'Note text is required.' }, { status: 400 });
        }
        const bundle = await getAdminBundle();
        const student = bundle.students.find((s) => s.student_id === studentId);
        if (!student) return NextResponse.json({ ok: false, error: 'Student not found.' }, { status: 404 });
        const newNote: ClientNoteEntry = {
          note_id: `NOTE-${Date.now().toString().slice(-5)}`,
          author: session.fullName,
          text,
          created_at: new Date().toISOString(),
        };
        const updated = await upsertStudentRecord({
          ...student,
          notes_log: [newNote, ...(student.notes_log || [])],
        });
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'delete_student': {
        const studentId = String(payload.student_id || '');
        await deleteStudentRecord(studentId);
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: studentId,
          summary: `Deleted student file ${studentId}.`,
        });
        return NextResponse.json({ ok: true });
      }

      case 'upload_student_doc': {
        const studentId = String(payload.student_id || '');
        const title = String(payload.title || 'Applicant Document').trim();
        const fileName = String(payload.file_name || 'document.pdf').trim();
        const url = sanitizeExternalUrl(String(payload.url || '')) || 'https://drive.google.com';
        const base64Content = typeof payload.base64Content === 'string' ? payload.base64Content : undefined;
        const mimeType = typeof payload.mimeType === 'string' ? payload.mimeType : undefined;

        const updated = await attachStudentDocument(
          studentId,
          { title, file_name: fileName, url, uploaded_by: session.fullName },
          base64Content,
          mimeType
        );
        if (!updated) {
          return NextResponse.json({ ok: false, error: 'Student file not found.' }, { status: 404 });
        }
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'update_student_doc': {
        const updated = await updateOrDeleteStudentDocument(
          String(payload.student_id || ''),
          String(payload.doc_id || ''),
          'update',
          {
            title: String(payload.title || ''),
            url: sanitizeExternalUrl(String(payload.url || '')),
          }
        );
        if (!updated) return NextResponse.json({ ok: false, error: 'Student not found.' }, { status: 404 });
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'delete_student_doc': {
        const updated = await updateOrDeleteStudentDocument(
          String(payload.student_id || ''),
          String(payload.doc_id || ''),
          'delete'
        );
        if (!updated) return NextResponse.json({ ok: false, error: 'Student not found.' }, { status: 404 });
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'upsert_partner': {
        const p = payload as unknown as Partial<Partner> & {
          organization_name: string;
          partner_type: Partner['partner_type'];
        };
        const saved = await upsertPartnerRecord({
          ...p,
          portal_or_doc_url: sanitizeExternalUrl(p.portal_or_doc_url || ''),
        });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: saved.partner_id,
          summary: `Saved ${saved.partner_type}: ${saved.organization_name}.`,
        });
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'delete_partner': {
        const partnerId = String(payload.partner_id || '');
        await deletePartnerRecord(partnerId);
        return NextResponse.json({ ok: true });
      }

      case 'upsert_partner_ledger': {
        const entry = await upsertPartnerLedgerRecord({
          entry_id: payload.entry_id ? String(payload.entry_id) : undefined,
          entry_date: payload.entry_date ? String(payload.entry_date) : undefined,
          partner_id: String(payload.partner_id || ''),
          partner_name: String(payload.partner_name || ''),
          partner_type: (payload.partner_type as Partner['partner_type']) || 'B2B Agent',
          linked_client_id: String(payload.linked_client_id || ''),
          linked_client_name: String(payload.linked_client_name || ''),
          direction: (payload.direction as PartnerLedgerEntry['direction']) || 'Receivable from B2B',
          amount_bdt: Number(payload.amount_bdt || 0),
          payment_method: payload.payment_method,
          transaction_id: String(payload.transaction_id || ''),
          status: payload.status === 'Settled' ? 'Settled' : 'Pending',
          verified_by: session.fullName,
          notes: String(payload.notes || ''),
        });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: entry.entry_id,
          summary: `Recorded partner ledger ${entry.direction} BDT ${entry.amount_bdt} for ${entry.partner_name} (${entry.status}).`,
        });
        return NextResponse.json({ ok: true, data: entry }, { status: 201 });
      }

      case 'delete_partner_ledger': {
        await deletePartnerLedgerRecord(String(payload.entry_id || ''));
        return NextResponse.json({ ok: true });
      }

      case 'create_payment': {
        const payment = await createPaymentRecord({
          student_id: String(payload.student_id || ''),
          student_name: String(payload.student_name || ''),
          phone: String(payload.phone || ''),
          purpose: String(payload.purpose || ''),
          amount_bdt: Number(payload.amount_bdt || 0),
          payment_method: payload.payment_method,
          transaction_id: String(payload.transaction_id || ''),
          sender_account_or_bank: String(payload.sender_account_or_bank || ''),
          slip_drive_url: sanitizeExternalUrl(String(payload.slip_drive_url || '')),
          verified_by: session.fullName,
          notes: String(payload.notes || ''),
        });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: payment.receipt_no,
          summary: `Verified ${payment.payment_method} payment BDT ${payment.amount_bdt} from ${payment.student_name}.`,
        });
        return NextResponse.json({ ok: true, data: payment }, { status: 201 });
      }

      case 'delete_payment': {
        const receiptNo = String(payload.receipt_no || '');
        await deletePaymentRecord(receiptNo);
        return NextResponse.json({ ok: true });
      }

      case 'save_settings': {
        const raw = payload as Partial<SiteSettings>;
        const clean: Partial<SiteSettings> = {
          ...raw,
          logo_url:
            raw.logo_url !== undefined
              ? normalizeDriveImageUrl(sanitizeExternalUrl(raw.logo_url), 'image')
              : undefined,
          hero_image_url:
            raw.hero_image_url !== undefined
              ? normalizeDriveImageUrl(sanitizeExternalUrl(raw.hero_image_url), 'image')
              : undefined,
          facebook_url: raw.facebook_url !== undefined ? sanitizeExternalUrl(raw.facebook_url) : undefined,
          instagram_url:
            raw.instagram_url !== undefined ? sanitizeExternalUrl(raw.instagram_url) : undefined,
          youtube_url: raw.youtube_url !== undefined ? sanitizeExternalUrl(raw.youtube_url) : undefined,
          linkedin_url: raw.linkedin_url !== undefined ? sanitizeExternalUrl(raw.linkedin_url) : undefined,
        };
        const saved = await saveSiteSettings(clean);
        revalidatePublicSite(['/apply', '/track', '/notices', '/blog', '/llms.txt']);
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: 'Settings',
          summary: `Updated live branding & contact settings (${saved.company_name}, ${saved.phone}).`,
        });
        return NextResponse.json(
          { ok: true, persisted: isAppsScriptConnected(), data: saved },
          { headers: { 'Cache-Control': 'no-store' } }
        );
      }

      case 'upsert_country': {
        const c = payload as unknown as CountryProgram & {
          auto_post_facebook?: boolean;
          facebook_caption?: string;
        };
        const cleanVisaPrograms = Array.isArray(c.visa_programs)
          ? c.visa_programs.map((vp) => ({
              ...vp,
              brochure_pdf_url: sanitizeExternalUrl(vp.brochure_pdf_url || ''),
            }))
          : undefined;
        const saved = await upsertCountryProgram({
          ...c,
          cover_image_url: normalizeDriveImageUrl(sanitizeExternalUrl(c.cover_image_url), 'image'),
          visa_programs: cleanVisaPrograms,
        });
        revalidatePublicSite([`/countries/${saved.slug}`, '/llms.txt']);

        let socialPostResult: { ok: boolean; message: string } | undefined;
        if (c.auto_post_facebook && hasPermission(permissions, 'marketing.publish_meta')) {
          try {
            const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
            const caption =
              (typeof c.facebook_caption === 'string' && c.facebook_caption.trim()) ||
              buildCmsAutoPostCaption('country', {
                title: saved.name_en,
                titleBn: saved.name_bn,
                summary: saved.short_summary_en,
                visaTypes: saved.visa_types,
                url: `${siteUrl}/countries/${saved.slug}`,
              });
            const pub = await publishOrScheduleMetaPost({
              platforms: ['Facebook'],
              facebookCaption: caption,
              imageUrl: resolveAbsoluteMediaUrl(saved.cover_image_url, siteUrl),
              linkUrl: `${siteUrl}/countries/${saved.slug}`,
              mode: 'publish_now',
            });
            const fbRes = pub.results[0];
            socialPostResult = {
              ok: Boolean(fbRes?.ok),
              message: fbRes?.message || 'Facebook auto-post attempted.',
            };
            await upsertMarketingPost({
              post_id: '',
              platform: 'Facebook',
              scheduled_date: new Date().toISOString().slice(0, 10),
              country_focus: saved.name_en,
              title: `Auto-Post: ${saved.name_en}`,
              caption_brief: caption,
              asset_drive_url: saved.cover_image_url,
              assigned_to: session.email,
              status: fbRes?.ok ? 'Published' : 'Failed',
              published_link: fbRes?.publishedLink || '',
              external_post_id: fbRes?.externalPostId || '',
              publish_log: fbRes?.message || '',
            }).catch(() => {});
          } catch (fbErr) {
            console.warn('[api/admin/action] Country auto-post failed safely:', fbErr);
            socialPostResult = { ok: false, message: 'Saved on website; Facebook auto-post skipped.' };
          }
        }
        return NextResponse.json({ ok: true, data: saved, socialPostResult });
      }

      case 'delete_country': {
        const slug = String(payload.slug || '');
        await deleteCountryProgram(slug);
        revalidatePublicSite([`/countries/${slug}`, '/llms.txt']);
        return NextResponse.json({ ok: true });
      }

      case 'upsert_notice': {
        const sendPush = payload.send_push !== false;
        const autoPostFb = Boolean(payload.auto_post_facebook);
        const n = payload as unknown as NoticeItem;
        const { notice, pushResult } = await upsertNoticeItem(
          {
            ...n,
            attachment_drive_url: sanitizeExternalUrl(n.attachment_drive_url),
          },
          sendPush
        );
        revalidatePublicSite(['/notices', '/llms.txt']);

        let socialPostResult: { ok: boolean; message: string } | undefined;
        if (autoPostFb && hasPermission(permissions, 'marketing.publish_meta')) {
          try {
            const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
            const caption = buildCmsAutoPostCaption('notice', {
              title: notice.title_en,
              titleBn: notice.title_bn,
              summary: notice.summary_en,
              url: `${siteUrl}/notices`,
            });
            const pub = await publishOrScheduleMetaPost({
              platforms: ['Facebook'],
              facebookCaption: caption,
              linkUrl: `${siteUrl}/notices`,
              mode: 'publish_now',
            });
            const fbRes = pub.results[0];
            socialPostResult = {
              ok: Boolean(fbRes?.ok),
              message: fbRes?.message || 'Facebook auto-post attempted.',
            };
            await upsertMarketingPost({
              post_id: '',
              platform: 'Facebook',
              scheduled_date: new Date().toISOString().slice(0, 10),
              country_focus: notice.category || 'Notice',
              title: `Auto-Post Notice: ${notice.title_en}`,
              caption_brief: caption,
              asset_drive_url: '',
              assigned_to: session.email,
              status: fbRes?.ok ? 'Published' : 'Failed',
              published_link: fbRes?.publishedLink || '',
              external_post_id: fbRes?.externalPostId || '',
              publish_log: fbRes?.message || '',
            }).catch(() => {});
          } catch (fbErr) {
            console.warn('[api/admin/action] Notice auto-post failed safely:', fbErr);
            socialPostResult = { ok: false, message: 'Notice saved; Facebook auto-post skipped.' };
          }
        }
        return NextResponse.json({ ok: true, data: notice, pushResult, socialPostResult });
      }

      case 'delete_notice': {
        await deleteNoticeItem(String(payload.notice_id || ''));
        revalidatePublicSite(['/notices']);
        return NextResponse.json({ ok: true });
      }

      case 'upsert_blog': {
        const sendPush = payload.send_push !== false;
        const autoPostFb = Boolean(payload.auto_post_facebook);
        const b = payload as unknown as BlogPost;
        const { blog, pushResult } = await upsertBlogPost(
          {
            ...b,
            cover_image_url: normalizeDriveImageUrl(sanitizeExternalUrl(b.cover_image_url), 'image'),
          },
          sendPush
        );
        revalidatePublicSite(['/blog', `/blog/${blog.slug}`, '/llms.txt']);

        let socialPostResult: { ok: boolean; message: string } | undefined;
        if (autoPostFb && hasPermission(permissions, 'marketing.publish_meta')) {
          try {
            const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
            const caption = buildCmsAutoPostCaption('blog', {
              title: blog.title_en,
              titleBn: blog.title_bn,
              summary: blog.excerpt_en,
              url: `${siteUrl}/blog/${blog.slug}`,
            });
            const pub = await publishOrScheduleMetaPost({
              platforms: ['Facebook'],
              facebookCaption: caption,
              imageUrl: resolveAbsoluteMediaUrl(blog.cover_image_url, siteUrl),
              linkUrl: `${siteUrl}/blog/${blog.slug}`,
              mode: 'publish_now',
            });
            const fbRes = pub.results[0];
            socialPostResult = {
              ok: Boolean(fbRes?.ok),
              message: fbRes?.message || 'Facebook auto-post attempted.',
            };
            await upsertMarketingPost({
              post_id: '',
              platform: 'Facebook',
              scheduled_date: new Date().toISOString().slice(0, 10),
              country_focus: blog.country_slug || 'Blog',
              title: `Auto-Post Guide: ${blog.title_en}`,
              caption_brief: caption,
              asset_drive_url: blog.cover_image_url,
              assigned_to: session.email,
              status: fbRes?.ok ? 'Published' : 'Failed',
              published_link: fbRes?.publishedLink || '',
              external_post_id: fbRes?.externalPostId || '',
              publish_log: fbRes?.message || '',
            }).catch(() => {});
          } catch (fbErr) {
            console.warn('[api/admin/action] Blog auto-post failed safely:', fbErr);
            socialPostResult = { ok: false, message: 'Blog saved; Facebook auto-post skipped.' };
          }
        }
        return NextResponse.json({ ok: true, data: blog, pushResult, socialPostResult });
      }

      case 'delete_blog': {
        const slug = String(payload.slug || '');
        await deleteBlogPost(slug);
        revalidatePublicSite(['/blog', `/blog/${slug}`]);
        return NextResponse.json({ ok: true });
      }

      case 'upsert_story': {
        const s = payload as unknown as SuccessStory;
        const saved = await upsertSuccessStory({
          ...s,
          photo_url: normalizeDriveImageUrl(sanitizeExternalUrl(s.photo_url || ''), 'image'),
        });
        revalidatePublicSite();
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'delete_story': {
        await deleteSuccessStory(String(payload.id || ''));
        revalidatePublicSite();
        return NextResponse.json({ ok: true });
      }

      case 'upsert_employee': {
        const rawEmp = payload as unknown as Employee & { new_pin?: string };
        const existing = employees.find((e) => e.employee_id === rawEmp.employee_id);
        let pinHash = existing?.pin_hash || '';
        if (rawEmp.new_pin && rawEmp.new_pin.trim().length >= 4) {
          pinHash = hashPin(rawEmp.new_pin.trim());
        }
        const role = normalizeRole(rawEmp.role);
        const saved = await upsertEmployeeRecord({
          ...rawEmp,
          role,
          pin_hash: pinHash,
          permissions: Array.isArray(rawEmp.permissions)
            ? rawEmp.permissions
            : existing?.permissions || resolvePermissionsForEmployee({ role }),
          doc_folder_url: sanitizeExternalUrl(rawEmp.doc_folder_url) || 'https://drive.google.com',
        });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: saved.employee_id,
          summary: `Saved staff profile ${saved.full_name} (${saved.role}).`,
        });
        return NextResponse.json({
          ok: true,
          data: { ...saved, pin_hash: saved.pin_hash ? 'configured' : '' },
        });
      }

      case 'update_employee_permissions': {
        const employeeId = String(payload.employee_id || '');
        const nextPerms = Array.isArray(payload.permissions)
          ? (payload.permissions as PermissionKey[])
          : [];
        const existing = employees.find((e) => e.employee_id === employeeId);
        if (!existing) {
          return NextResponse.json({ ok: false, error: 'Employee not found.' }, { status: 404 });
        }
        const saved = await upsertEmployeeRecord({
          ...existing,
          permissions: nextPerms,
        });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: saved.employee_id,
          summary: `Updated granular RBAC permissions (${nextPerms.length} permissions) for ${saved.full_name}.`,
        });
        return NextResponse.json({
          ok: true,
          data: { ...saved, pin_hash: saved.pin_hash ? 'configured' : '' },
        });
      }

      case 'delete_employee': {
        const empId = String(payload.employee_id || '');
        await deleteEmployeeRecord(empId);
        return NextResponse.json({ ok: true });
      }

      case 'log_attendance': {
        const targetEmail = String(payload.email || session.email).trim().toLowerCase();
        if (
          targetEmail !== session.email.toLowerCase() &&
          !hasPermission(permissions, 'attendance.view_all')
        ) {
          return NextResponse.json(
            { ok: false, error: 'You may only check in your own attendance.' },
            { status: 403 }
          );
        }
        const log = await recordAttendanceLog({
          employee_id: String(payload.employee_id || ''),
          employee_name: String(payload.employee_name || session.fullName),
          email: targetEmail,
          status: (payload.status as AttendanceLog['status']) || 'Present',
          note: String(payload.note || ''),
        });
        return NextResponse.json({ ok: true, data: log });
      }

      case 'check_morning_attendance': {
        const report = await runMorningAttendanceCheck();
        return NextResponse.json({ ok: true, data: report });
      }

      case 'upsert_marketing': {
        const m = payload as unknown as MarketingPost;
        const saved = await upsertMarketingPost({
          ...m,
          asset_drive_url: sanitizeExternalUrl(m.asset_drive_url),
          published_link: sanitizeExternalUrl(m.published_link),
        });
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'delete_marketing': {
        await deleteMarketingPost(String(payload.post_id || ''));
        return NextResponse.json({ ok: true });
      }

      case 'publish_social_post': {
        const post = payload as unknown as MarketingPost;
        if (
          (post.platform === 'Facebook' || post.platform === 'Instagram') &&
          !hasPermission(permissions, 'marketing.publish_meta')
        ) {
          return NextResponse.json(
            { ok: false, error: 'You do not have permission to publish to Facebook or Instagram.' },
            { status: 403 }
          );
        }
        if (
          post.platform !== 'Facebook' &&
          post.platform !== 'Instagram' &&
          !hasPermission(permissions, 'marketing.trigger_webhook')
        ) {
          return NextResponse.json(
            { ok: false, error: 'You do not have permission to publish to this social channel.' },
            { status: 403 }
          );
        }

        const result = await publishToSocialChannel(post);
        const saved = await upsertMarketingPost({
          ...post,
          status: result.ok ? 'Published' : 'Failed',
          external_post_id: result.externalPostId || post.external_post_id || '',
          published_link: result.publishedLink || post.published_link || '',
          publish_log: result.log,
        });
        await dispatchAutomationEvent(
          'social.published',
          post.platform,
          `${post.platform} publish (${result.ok ? 'Success' : 'Action Needed'}): ${result.log}`,
          { post_id: saved.post_id, result }
        );
        if (!result.ok) {
          return NextResponse.json({ ok: false, error: result.log, data: saved }, { status: 400 });
        }
        return NextResponse.json({ ok: true, data: saved, message: result.log });
      }

      case 'broadcast_push': {
        const title = String(payload.title || '').trim();
        const msgBody = String(payload.body || '').trim();
        const url = sanitizeExternalUrl(String(payload.url || '/notices')) || '/notices';
        if (!title || !msgBody) {
          return NextResponse.json({ ok: false, error: 'Push title and message body are required.' }, { status: 400 });
        }
        const pushResult = await triggerPushBroadcast({ title, body: msgBody, url });
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: 'PushSubscribers',
          summary: `Sent Push Broadcast "${title}" (${pushResult.note}).`,
        });
        return NextResponse.json({ ok: true, data: pushResult });
      }

      case 'test_webhook': {
        const log = await dispatchAutomationEvent(
          'webhook.test',
          session.email,
          `Test automation payload triggered by ${session.fullName}.`,
          { triggeredBy: session.email }
        );
        return NextResponse.json({ ok: true, data: log });
      }

      case 'test_sheets_connection': {
        const diag = await testSheetsConnection();
        if (diag.status !== 'connected') {
          return NextResponse.json({ ok: false, error: diag.message, data: diag }, { status: 400 });
        }
        return NextResponse.json({ ok: true, data: diag });
      }

      case 'repair_backend_schema': {
        const repaired = await repairBackendSchemaAndStorage();
        revalidatePublicSite();
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: 'Database & Drive Storage',
          summary: `Verified & repaired Google Sheets schema and Drive folders (${repaired.details?.spreadsheetName || 'MasterDB'}).`,
        });
        return NextResponse.json({ ok: true, data: repaired });
      }

      case 'clear_demo_data': {
        const includeCountries = Boolean(payload.includeCountries);
        const cleared = await clearDemoData({ includeCountries });
        revalidatePublicSite(['/notices', '/blog', '/llms.txt']);
        queueAuditLog({
          actor_email: session.email,
          actor_name: session.fullName,
          action,
          target: 'Database',
          summary: `Cleared data across ${cleared.cleared.join(', ')}.`,
        });
        return NextResponse.json({ ok: true, data: cleared });
      }

      default:
        return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('[api/admin/action] Operation failed:', err);
    return NextResponse.json(
      {
        ok: false,
        error: sanitizeUserFacingError(
          err,
          'Unable to save changes right now. Please try again in a moment.'
        ),
      },
      { status: 400 }
    );
  }
}
