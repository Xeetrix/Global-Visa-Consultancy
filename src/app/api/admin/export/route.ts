import { NextResponse } from 'next/server';
import { extractBearerSession } from '@/lib/auth';
import { getAdminBundle } from '@/lib/dataStore';
import { buildCsvDocument } from '@/lib/finance';
import { hasPermission, resolvePermissionsForEmployee } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = extractBearerSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const bundle = await getAdminBundle();
  const matchedEmp = bundle.employees.find(
    (e) => e.email.toLowerCase() === session.email.toLowerCase()
  );
  const perms =
    session.role === 'Super Admin'
      ? resolvePermissionsForEmployee({ role: 'Super Admin' })
      : matchedEmp
      ? resolvePermissionsForEmployee(matchedEmp)
      : session.permissions;

  if (!hasPermission(perms, 'reports.export_csv')) {
    return NextResponse.json(
      { ok: false, error: 'Permission denied: requires reports.export_csv.' },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const dataset = url.searchParams.get('dataset') || 'leads';

  let csv = '';
  let filename = `export-${dataset}.csv`;

  if (dataset === 'leads') {
    csv = buildCsvDocument(
      ['Lead ID', 'Created', 'Full Name', 'Phone', 'Email', 'Passport', 'Country', 'Visa Category', 'Stage', 'Partner', 'Assigned To', 'Follow-Up', 'Notes'],
      bundle.leads.map((l) => [
        l.lead_id,
        l.created_at,
        l.full_name,
        l.phone,
        l.email,
        l.passport_no,
        l.target_country,
        l.visa_category,
        l.stage,
        l.partner_name || '',
        l.assigned_to,
        l.next_followup_date,
        l.notes,
      ])
    );
  } else if (dataset === 'payments') {
    csv = buildCsvDocument(
      ['Receipt No', 'Date', 'Student ID', 'Student Name', 'Phone', 'Purpose', 'Amount (BDT)', 'Method', 'Transaction ID', 'Sender/Bank', 'Verified By', 'Status'],
      bundle.payments.map((p) => [
        p.receipt_no,
        p.payment_date,
        p.student_id,
        p.student_name,
        p.phone,
        p.purpose,
        p.amount_bdt,
        p.payment_method,
        p.transaction_id,
        p.sender_account_or_bank,
        p.verified_by,
        p.status,
      ])
    );
  } else if (dataset === 'partner_ledger') {
    csv = buildCsvDocument(
      ['Entry ID', 'Date', 'Partner ID', 'Partner Name', 'Partner Type', 'Client ID', 'Client Name', 'Direction', 'Amount (BDT)', 'Method', 'TrxID', 'Status', 'Notes'],
      bundle.partnerLedger.map((e) => [
        e.entry_id,
        e.entry_date,
        e.partner_id,
        e.partner_name,
        e.partner_type,
        e.linked_client_id,
        e.linked_client_name,
        e.direction,
        e.amount_bdt,
        e.payment_method,
        e.transaction_id,
        e.status,
        e.notes,
      ])
    );
  } else if (dataset === 'partners') {
    csv = buildCsvDocument(
      ['Partner ID', 'Category', 'Organization', 'Contact Person', 'Phone', 'Email', 'Country Focus', 'Business Model', 'Rate / Commission', 'Payout Account', 'Status'],
      bundle.partners.map((p) => [
        p.partner_id,
        p.partner_type,
        p.organization_name,
        p.contact_person,
        p.phone,
        p.email,
        p.country_focus,
        p.business_model,
        p.rate_or_commission,
        p.payout_account,
        p.status,
      ])
    );
  } else {
    return NextResponse.json({ ok: false, error: 'Unsupported export dataset.' }, { status: 400 });
  }

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
