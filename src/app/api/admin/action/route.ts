import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { extractBearerSession, hashPin } from '@/lib/auth';
import {
  attachStudentDocument,
  createPaymentRecord,
  dispatchAutomationEvent,
  getAllEmployeesForAuth,
  recordAttendanceLog,
  runMorningAttendanceCheck,
  saveSiteSettings,
  updateLeadRecord,
  upsertBlogPost,
  upsertCountryProgram,
  upsertEmployeeRecord,
  upsertMarketingPost,
  upsertNoticeItem,
  upsertStudentRecord,
} from '@/lib/dataStore';
import { sanitizeExternalUrl } from '@/lib/security';
import type {
  AttendanceLog,
  BlogPost,
  CountryProgram,
  Employee,
  Lead,
  MarketingPost,
  NoticeItem,
  SiteSettings,
  StudentFile,
} from '@/lib/types';

export async function POST(request: Request) {
  const session = extractBearerSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { action?: string; payload?: Record<string, unknown> };
    const action = body.action || '';
    const payload = body.payload || {};

    switch (action) {
      case 'update_lead': {
        const updated = await updateLeadRecord(payload as unknown as Partial<Lead> & { lead_id: string });
        if (!updated) {
          return NextResponse.json({ ok: false, error: 'Lead not found.' }, { status: 404 });
        }
        return NextResponse.json({ ok: true, data: updated });
      }

      case 'upsert_student': {
        const student = await upsertStudentRecord(
          payload as unknown as Partial<StudentFile> & {
            full_name: string;
            phone: string;
            target_country: string;
          }
        );
        return NextResponse.json({ ok: true, data: student });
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
          {
            title,
            file_name: fileName,
            url,
            uploaded_by: session.fullName,
          },
          base64Content,
          mimeType
        );
        if (!updated) {
          return NextResponse.json({ ok: false, error: 'Student file not found.' }, { status: 404 });
        }
        return NextResponse.json({ ok: true, data: updated });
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
        return NextResponse.json({ ok: true, data: payment }, { status: 201 });
      }

      case 'save_settings': {
        const raw = payload as Partial<SiteSettings>;
        const clean: Partial<SiteSettings> = {
          ...raw,
          logo_url: raw.logo_url !== undefined ? sanitizeExternalUrl(raw.logo_url) : undefined,
          facebook_url: raw.facebook_url !== undefined ? sanitizeExternalUrl(raw.facebook_url) : undefined,
          youtube_url: raw.youtube_url !== undefined ? sanitizeExternalUrl(raw.youtube_url) : undefined,
          linkedin_url: raw.linkedin_url !== undefined ? sanitizeExternalUrl(raw.linkedin_url) : undefined,
        };
        const saved = await saveSiteSettings(clean);
        revalidatePath('/', 'layout');
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'upsert_country': {
        const c = payload as unknown as CountryProgram;
        const saved = await upsertCountryProgram({
          ...c,
          cover_image_url: sanitizeExternalUrl(c.cover_image_url) || '/images/hero-consultancy.jpg',
        });
        revalidatePath('/', 'layout');
        revalidatePath(`/countries/${saved.slug}`);
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'upsert_notice': {
        const n = payload as unknown as NoticeItem;
        const saved = await upsertNoticeItem({
          ...n,
          attachment_drive_url: sanitizeExternalUrl(n.attachment_drive_url),
        });
        revalidatePath('/', 'layout');
        revalidatePath('/notices');
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'upsert_blog': {
        const b = payload as unknown as BlogPost;
        const saved = await upsertBlogPost({
          ...b,
          cover_image_url: sanitizeExternalUrl(b.cover_image_url) || '/images/country-korea-asia.jpg',
        });
        revalidatePath('/', 'layout');
        revalidatePath('/blog');
        return NextResponse.json({ ok: true, data: saved });
      }

      case 'upsert_employee': {
        const rawEmp = payload as unknown as Employee & { new_pin?: string };
        const existingList = await getAllEmployeesForAuth();
        const existing = existingList.find((e) => e.employee_id === rawEmp.employee_id);
        let pinHash = existing?.pin_hash || '';
        if (rawEmp.new_pin && rawEmp.new_pin.trim().length >= 4) {
          pinHash = hashPin(rawEmp.new_pin.trim());
        }
        const saved = await upsertEmployeeRecord({
          ...rawEmp,
          pin_hash: pinHash,
          doc_folder_url: sanitizeExternalUrl(rawEmp.doc_folder_url) || 'https://drive.google.com',
        });
        return NextResponse.json({
          ok: true,
          data: { ...saved, pin_hash: saved.pin_hash ? 'configured' : '' },
        });
      }

      case 'log_attendance': {
        const log = await recordAttendanceLog({
          employee_id: String(payload.employee_id || ''),
          employee_name: String(payload.employee_name || ''),
          email: String(payload.email || ''),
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

      case 'test_webhook': {
        const log = await dispatchAutomationEvent(
          'webhook.test',
          session.email,
          `Test automation payload triggered by ${session.fullName}.`,
          { triggeredBy: session.email }
        );
        return NextResponse.json({ ok: true, data: log });
      }

      default:
        return NextResponse.json({ ok: false, error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Action failed.' },
      { status: 400 }
    );
  }
}
