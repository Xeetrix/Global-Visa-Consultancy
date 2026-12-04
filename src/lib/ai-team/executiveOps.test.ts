import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildExecutiveMetricsDigest,
  DEV_QA_AUDIT_SCOPES,
  SYSTEM_ARCHITECTURE_INVENTORY_BN,
} from './executiveOps';
import type { OperationalDataSnapshot } from './contextBuilder';

function createExecutiveMockSnapshot(todayIso: string): OperationalDataSnapshot {
  return {
    countries: [
      {
        slug: 'germany',
        name_en: 'Germany',
        name_bn: 'জার্মানি',
        region: 'Europe',
        visa_types: 'Work Visa, Student Visa',
        processing_time: '3-6 Months',
        tuition_or_fee_range: 'BDT 150,000',
        intake_months: 'Year-round',
        short_summary_en: '',
        short_summary_bn: '',
        requirements: [],
        faqs: [],
        cover_image_url: '',
        featured: true,
        status: 'Active',
        updated_at: todayIso,
      },
    ],
    leads: [
      {
        lead_id: 'LD-301',
        created_at: `${todayIso}T08:15:00Z`,
        full_name: 'Hasan Mahmud',
        phone: '+8801712000301',
        email: 'hasan@example.com',
        passport_no: 'A11111111',
        passport_expiry: '2028-01-01',
        target_country: 'Germany',
        visa_category: 'Work Visa',
        education_or_profile: 'Electrician 5 yrs',
        source: 'Website Assessment',
        stage: 'New Lead',
        assigned_to: 'Unassigned',
        next_followup_date: '',
        notes: '',
        updated_at: `${todayIso}T08:15:00Z`,
      },
      {
        lead_id: 'LD-302',
        created_at: '2026-05-20T09:00:00Z',
        full_name: 'Sadia Afrin',
        phone: '+8801712000302',
        email: 'sadia@example.com',
        passport_no: 'B22222222',
        target_country: 'Canada',
        visa_category: 'Student Visa',
        education_or_profile: 'IELTS 6.5',
        source: 'Facebook Instant Lead Ad',
        stage: 'Called',
        assigned_to: 'counselor@wasiaworld.com',
        next_followup_date: '',
        notes: '',
        updated_at: '2026-05-21T09:00:00Z',
      },
    ],
    students: [
      {
        student_id: 'WW-2026-010',
        lead_id: 'LD-301',
        full_name: 'Hasan Mahmud',
        phone: '+8801712000301',
        email: 'hasan@example.com',
        passport_no: 'A11111111',
        passport_expiry: '2026-08-10', // < 6 months from 2026-06-01
        target_country: 'Germany',
        university_or_employer: 'Berlin Tech GmbH',
        visa_type: 'Work Visa',
        current_stage: 'Documents Collected',
        status_note_public: 'Waiting for embassy slot',
        drive_folder_id: '',
        drive_folder_url: '',
        documents: [],
        checklist: [],
        contract_fee_bdt: 400000,
        counselor_email: 'counselor@wasiaworld.com',
        created_at: `${todayIso}T08:30:00Z`,
        updated_at: `${todayIso}T08:30:00Z`,
      },
      {
        student_id: 'WW-2026-011',
        lead_id: 'LD-302',
        full_name: 'Sadia Afrin',
        phone: '+8801712000302',
        email: 'sadia@example.com',
        passport_no: 'B22222222',
        passport_expiry: '2026-05-01', // expired before 2026-06-01
        target_country: 'Canada',
        university_or_employer: 'University of Toronto',
        visa_type: 'Student Visa',
        current_stage: 'Offer Letter',
        status_note_public: 'Renewal required',
        drive_folder_id: '',
        drive_folder_url: '',
        documents: [],
        checklist: [],
        contract_fee_bdt: 250000,
        counselor_email: 'counselor@wasiaworld.com',
        created_at: '2026-05-20T10:00:00Z',
        updated_at: '2026-05-21T10:00:00Z',
      },
    ],
    payments: [
      {
        receipt_no: 'WW-REC-10',
        payment_date: todayIso,
        student_id: 'WW-2026-010',
        student_name: 'Hasan Mahmud',
        phone: '+8801712000301',
        purpose: 'File Opening',
        amount_bdt: 150000,
        payment_method: 'Bank Transfer',
        transaction_id: 'TRX-100',
        sender_account_or_bank: 'City Bank',
        slip_drive_url: '',
        verified_by: 'finance@wasiaworld.com',
        status: 'Verified',
        notes: '',
        created_at: `${todayIso}T09:00:00Z`,
      },
      {
        receipt_no: 'WW-REC-11',
        payment_date: '2026-05-21',
        student_id: 'WW-2026-011',
        student_name: 'Sadia Afrin',
        phone: '+8801712000302',
        purpose: 'Full Fee',
        amount_bdt: 250000,
        payment_method: 'bKash',
        transaction_id: 'BK-200',
        sender_account_or_bank: '01712000302',
        slip_drive_url: '',
        verified_by: 'finance@wasiaworld.com',
        status: 'Verified',
        notes: '',
        created_at: '2026-05-21T10:00:00Z',
      },
      {
        receipt_no: 'WW-REC-12',
        payment_date: todayIso,
        student_id: 'WW-2026-010',
        student_name: 'Hasan Mahmud',
        phone: '+8801712000301',
        purpose: 'Installment 2',
        amount_bdt: 50000,
        payment_method: 'bKash',
        transaction_id: 'BK-300',
        sender_account_or_bank: '01712000301',
        slip_drive_url: '',
        verified_by: '',
        status: 'Pending Verification',
        notes: '',
        created_at: `${todayIso}T11:00:00Z`,
      },
    ],
    partnerLedger: [
      {
        entry_id: 'PL-10',
        entry_date: todayIso,
        partner_id: 'P-1',
        partner_name: 'Chattogram B2B',
        partner_type: 'B2B Agent',
        linked_client_id: 'WW-2026-010',
        linked_client_name: 'Hasan Mahmud',
        direction: 'Payable Commission',
        amount_bdt: 40000,
        payment_method: 'Bank Transfer',
        transaction_id: 'REF-10',
        status: 'Pending',
        verified_by: 'admin',
        notes: '',
        created_at: `${todayIso}T09:30:00Z`,
      },
      {
        entry_id: 'PL-11',
        entry_date: todayIso,
        partner_id: 'P-2',
        partner_name: 'Sylhet Partner',
        partner_type: 'B2B Agent',
        linked_client_id: 'WW-2026-011',
        linked_client_name: 'Sadia Afrin',
        direction: 'Receivable from B2B',
        amount_bdt: 75000,
        payment_method: 'Bank Transfer',
        transaction_id: 'REF-11',
        status: 'Pending',
        verified_by: 'admin',
        notes: '',
        created_at: `${todayIso}T09:45:00Z`,
      },
    ],
    employees: [
      {
        employee_id: 'EMP-1',
        full_name: 'Agent One',
        email: 'agent1@wasiaworld.com',
        phone: '01700000001',
        role: 'Senior Counsellor',
        pin_hash: 'h1',
        department: 'Sales',
        assigned_tasks: [],
        doc_folder_url: '',
        status: 'Active',
        joined_at: '2025-01-01',
      },
      {
        employee_id: 'EMP-2',
        full_name: 'Agent Two',
        email: 'agent2@wasiaworld.com',
        phone: '01700000002',
        role: 'Document & File Officer',
        pin_hash: 'h2',
        department: 'Visa',
        assigned_tasks: [],
        doc_folder_url: '',
        status: 'Active',
        joined_at: '2025-02-01',
      },
      {
        employee_id: 'EMP-3',
        full_name: 'Agent Three',
        email: 'agent3@wasiaworld.com',
        phone: '01700000003',
        role: 'Junior Counsellor',
        pin_hash: 'h3',
        department: 'Calling',
        assigned_tasks: [],
        doc_folder_url: '',
        status: 'Active',
        joined_at: '2025-03-01',
      },
    ],
    attendance: [
      {
        log_id: 'ATT-10',
        date: todayIso,
        employee_id: 'EMP-1',
        employee_name: 'Agent One',
        email: 'agent1@wasiaworld.com',
        check_in_time: '09:05',
        check_out_time: '',
        status: 'Present',
        note: '',
      },
      {
        log_id: 'ATT-11',
        date: todayIso,
        employee_id: 'EMP-2',
        employee_name: 'Agent Two',
        email: 'agent2@wasiaworld.com',
        check_in_time: '10:25',
        check_out_time: '',
        status: 'Late',
        note: 'Traffic',
      },
    ],
    aiTasks: [
      {
        id: 'AIT-501',
        created_at: `${todayIso}T10:00:00Z`,
        assigned_agent: 'finance_manager',
        department: 'finance',
        triggered_by: 'Admin',
        input_summary: 'Daily Finance Reconciliation',
        output_json: '{}',
        status: 'needs_approval',
        approval_status: 'pending',
        tokens_or_cost_note: 'gemini-2.5-pro',
      },
      {
        id: 'AIT-502',
        created_at: `${todayIso}T10:15:00Z`,
        assigned_agent: 'general_manager',
        department: 'executive',
        triggered_by: 'Admin',
        input_summary: 'Morning Brief',
        output_json: '{}',
        status: 'completed',
        approval_status: 'auto',
        tokens_or_cost_note: 'gemini-2.5-pro',
      },
    ],
    callingQueue: [
      {
        id: 'CQ-10',
        date: todayIso,
        lead_id: 'LD-301',
        client_name: 'Hasan Mahmud',
        phone: '+8801712000301',
        visa_type: 'Work Visa',
        country: 'Germany',
        assigned_human_agent: 'Human Calling Agent 1',
        ai_call_script: 'Script 1',
        call_status: 'handed_to_closer',
        call_notes: 'Ready to pay',
        updated_at: `${todayIso}T10:00:00Z`,
      },
      {
        id: 'CQ-11',
        date: todayIso,
        lead_id: 'LD-302',
        client_name: 'Sadia Afrin',
        phone: '+8801712000302',
        visa_type: 'Student Visa',
        country: 'Canada',
        assigned_human_agent: 'Human Calling Agent 2',
        ai_call_script: 'Script 2',
        call_status: 'interested',
        call_notes: 'Asked for IELTS doc list',
        updated_at: `${todayIso}T10:20:00Z`,
      },
      {
        id: 'CQ-12',
        date: todayIso,
        lead_id: 'LD-303',
        client_name: 'Tariqul Islam',
        phone: '+8801712000303',
        visa_type: 'Tourist Visa',
        country: 'UAE',
        assigned_human_agent: 'Human Calling Agent 3',
        ai_call_script: 'Script 3',
        call_status: 'pending',
        call_notes: '',
        updated_at: `${todayIso}T10:30:00Z`,
      },
    ],
  };
}

test('buildExecutiveMetricsDigest aggregates live leads, revenue, dues, passport risks, attendance, calling & approvals accurately', () => {
  const todayIso = '2026-06-01';
  const digest = buildExecutiveMetricsDigest(createExecutiveMockSnapshot(todayIso), todayIso);

  assert.equal(digest.dateIso, todayIso);
  assert.equal(digest.totalLeads, 2);
  assert.equal(digest.todayLeads, 1);
  assert.equal(digest.activeVisaFiles, 2);

  // Payments & Dues
  assert.equal(digest.verifiedRevenueBdt, 400000);
  assert.equal(digest.todayRevenueBdt, 150000);
  assert.equal(digest.pendingReceiptsCount, 1);
  assert.equal(digest.totalClientDueBdt, 250000); // 400k - 150k on WW-2026-010; 250k - 250k on WW-2026-011
  assert.equal(digest.dueFilesCount, 1);

  // Partner Ledger
  assert.equal(digest.partnerPendingPayableBdt, 40000);
  assert.equal(digest.partnerPendingReceivableBdt, 75000);

  // Passport Compliance Risks (< 6 months + expired)
  assert.equal(digest.passportRiskAlerts.length, 2);
  assert.ok(digest.passportRiskAlerts.some((a) => a.includes('WW-2026-010')));
  assert.ok(digest.passportRiskAlerts.some((a) => a.includes('WW-2026-011')));

  // Pending Approvals
  assert.equal(digest.pendingApprovalsCount, 1);
  assert.equal(digest.pendingApprovalSummaries.length, 1);
  assert.match(digest.pendingApprovalSummaries[0], /AIT-501/);

  // Attendance
  assert.equal(digest.presentStaffCount, 1);
  assert.equal(digest.lateStaffCount, 1);
  assert.deepEqual(digest.missingStaffNames, ['Agent Three']);

  // Calling Queue & Human Calling Agents 1, 2, 3
  assert.equal(digest.callingTotal, 3);
  assert.equal(digest.callingPending, 1);
  assert.equal(digest.callingInterested, 1);
  assert.equal(digest.callingHandedToCloser, 1);
  assert.equal(digest.humanCallingStats.length, 3);
  assert.deepEqual(digest.humanCallingStats[0], {
    agent: 'Human Calling Agent 1',
    total: 1,
    called: 1,
    interestedOrHanded: 1,
  });
  assert.deepEqual(digest.humanCallingStats[1], {
    agent: 'Human Calling Agent 2',
    total: 1,
    called: 1,
    interestedOrHanded: 1,
  });
  assert.deepEqual(digest.humanCallingStats[2], {
    agent: 'Human Calling Agent 3',
    total: 1,
    called: 0,
    interestedOrHanded: 0,
  });

  // Summary text includes Bengali operational breakdown
  assert.match(digest.summaryTextBn, /2026-06-01/);
  assert.match(digest.summaryTextBn, /৳400,000/);
  assert.match(digest.summaryTextBn, /৳250,000/);
});

test('DEV_QA_AUDIT_SCOPES and SYSTEM_ARCHITECTURE_INVENTORY_BN cover Wasia World architecture accurately', () => {
  assert.equal(DEV_QA_AUDIT_SCOPES.length, 5);
  const scopeIds = DEV_QA_AUDIT_SCOPES.map((s) => s.id);
  assert.ok(scopeIds.includes('full_health'));
  assert.ok(scopeIds.includes('public_forms_tracker'));
  assert.ok(scopeIds.includes('admin_crm_finance'));
  assert.ok(scopeIds.includes('meta_ai_pipelines'));
  assert.ok(scopeIds.includes('custom_feature'));

  assert.match(SYSTEM_ARCHITECTURE_INVENTORY_BN, /\/api\/admin\/ai-team/);
  assert.match(SYSTEM_ARCHITECTURE_INVENTORY_BN, /\/api\/webhooks\/meta/);
  assert.match(SYSTEM_ARCHITECTURE_INVENTORY_BN, /৮-ধাপের/);
  assert.match(SYSTEM_ARCHITECTURE_INVENTORY_BN, /১৮টি ট্যাব/);
});
