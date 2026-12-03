import { after, NextResponse } from 'next/server';
import { createLeadRecord } from '@/lib/dataStore';
import { runFrontDeskAutoTriage } from '@/lib/ai-team/pipelines';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s()-]{7,20}$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const fullName = String(body.full_name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const passportNo = String(body.passport_no || '').trim();
    const targetCountry = String(body.target_country || '').trim();
    const visaCategory = String(body.visa_category || 'Study / Work Visa').trim();
    const educationOrProfile = String(body.education_or_profile || '').trim();
    const source = String(body.source || 'Website Assessment').trim();
    const notes = String(body.notes || '').trim();

    if (fullName.length < 2) {
      return NextResponse.json({ ok: false, error: 'Full name is required.' }, { status: 400 });
    }
    if (!PHONE_RE.test(phone)) {
      return NextResponse.json({ ok: false, error: 'Please provide a valid phone number.' }, { status: 400 });
    }
    if (email && !EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: 'Please provide a valid email address.' }, { status: 400 });
    }
    if (!targetCountry) {
      return NextResponse.json({ ok: false, error: 'Please select a target destination.' }, { status: 400 });
    }

    const lead = await createLeadRecord({
      full_name: fullName,
      phone,
      email,
      passport_no: passportNo,
      target_country: targetCountry,
      visa_category: visaCategory,
      education_or_profile: educationOrProfile,
      source,
      notes,
    });

    // Non-blocking AI Front Desk Auto-Triage (only runs when enabled via env/settings & Gemini configured)
    after(async () => {
      try {
        await runFrontDeskAutoTriage({
          lead,
          triggeredBy: 'Website Assessment Form (Auto-Triage)',
          enforceToggle: true,
        });
      } catch (triageErr) {
        console.warn('[api/leads auto-triage skipped]', triageErr instanceof Error ? triageErr.message : triageErr);
      }
    });

    return NextResponse.json({ ok: true, data: lead }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Unable to submit assessment.' },
      { status: 500 }
    );
  }
}
