import { NextResponse } from 'next/server';
import { extractBearerSession } from '@/lib/auth';
import { getAdminBundle } from '@/lib/dataStore';
import { getSocialIntegrationStatus } from '@/lib/metaPublisher';
import {
  filterLeadsForStaff,
  filterStudentsForStaff,
  hasPermission,
  resolvePermissionsForEmployee,
} from '@/lib/permissions';
import { isVapidConfigured } from '@/lib/push';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = extractBearerSession(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const bundle = await getAdminBundle();

  // Always refresh live permissions from Employees table if employee exists
  const matchedEmp = bundle.employees.find(
    (e) => e.email.toLowerCase() === session.email.toLowerCase()
  );
  if (matchedEmp && matchedEmp.status === 'Inactive') {
    return NextResponse.json({ ok: false, error: 'Account deactivated.' }, { status: 403 });
  }

  const livePermissions =
    session.role === 'Super Admin'
      ? resolvePermissionsForEmployee({ role: 'Super Admin' })
      : matchedEmp
      ? resolvePermissionsForEmployee(matchedEmp)
      : session.permissions;

  const canViewDocs = hasPermission(livePermissions, 'students.docs_view');
  const filteredLeads = filterLeadsForStaff(bundle.leads, session.email, livePermissions);
  const filteredStudents = filterStudentsForStaff(bundle.students, session.email, livePermissions).map(
    (st) => (canViewDocs ? st : { ...st, documents: [] })
  );

  // Never leak pin_hash to browser client
  const sanitizedEmployees = hasPermission(livePermissions, [
    'team.view',
    'team.manage_staff',
    'team.manage_permissions',
    'crm.assign_staff',
  ])
    ? bundle.employees.map((emp) => ({
        ...emp,
        pin_hash: emp.pin_hash ? 'configured' : '',
      }))
    : [];

  const filteredAttendance = hasPermission(livePermissions, 'attendance.view_all')
    ? bundle.attendance
    : bundle.attendance.filter((a) => a.email.toLowerCase() === session.email.toLowerCase());

  return NextResponse.json(
    {
      ok: true,
      user: {
        ...session,
        permissions: livePermissions,
      },
      meta: {
        socialStatus: getSocialIntegrationStatus(),
        vapidConfigured: isVapidConfigured(),
        subscriberCount: bundle.pushSubscribers.filter((s) => s.status === 'Active').length,
        syncDiagnostics: bundle.syncDiagnostics,
      },
      data: {
        connected: bundle.connected,
        settings: bundle.settings,
        countries: bundle.countries,
        leads: filteredLeads,
        students: filteredStudents,
        partners: hasPermission(livePermissions, ['partners.view', 'partners.create', 'crm.view_all', 'students.view_all'])
          ? bundle.partners
          : [],
        partnerLedger: hasPermission(livePermissions, ['finance.partner_ledger_view', 'finance.partner_ledger_settle'])
          ? bundle.partnerLedger
          : [],
        payments: hasPermission(livePermissions, [
          'finance.student_payments_view',
          'finance.student_payment_create',
          'finance.view_summary',
        ])
          ? bundle.payments
          : [],
        notices: bundle.notices,
        blogs: bundle.blogs,
        successStories: bundle.successStories,
        employees: sanitizedEmployees,
        attendance: filteredAttendance,
        marketing: hasPermission(livePermissions, ['marketing.view', 'marketing.draft', 'marketing.publish_meta'])
          ? bundle.marketing
          : [],
        pushSubscribersCount: bundle.pushSubscribers.filter((s) => s.status === 'Active').length,
        auditLogs: hasPermission(livePermissions, 'audit.view') ? bundle.auditLogs : [],
        automationLogs: bundle.automationLogs,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
