import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDepartmentLiveContext,
  inspectPassportExpiry,
  resolveRegionSubRoleForCountry,
  type OperationalDataSnapshot,
} from './contextBuilder';
import { isAutoTriageEnabled, selectAndBalanceLeadsForCallingQueue } from './pipelines';
import { getAgentById } from './registry';
import type { CallingQueueItem, Lead } from '../types';

function createMockSnapshot(): OperationalDataSnapshot {
  const today = new Date().toISOString().slice(0, 10);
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
        updated_at: today,
      },
    ],
    leads: [
      {
        lead_id: 'LD-101',
        created_at: `${today}T08:00:00Z`,
        full_name: 'Rakibul Islam',
        phone: '+8801711000101',
        email: 'rakib@example.com',
        passport_no: 'A12345678',
        passport_expiry: '2027-01-15',
        target_country: 'Germany',
        visa_category: 'Work Visa',
        education_or_profile: 'Welder 4 yrs',
        source: 'Website Assessment',
        stage: 'New Lead',
        assigned_to: 'Unassigned',
        next_followup_date: '',
        notes: 'Interested in Europe work permit',
        updated_at: `${today}T08:00:00Z`,
      },
      {
        lead_id: 'LD-102',
        created_at: `${today}T09:00:00Z`,
        full_name: 'Nusrat Jahan',
        phone: '+8801711000102',
        email: 'nusrat@example.com',
        passport_no: 'B87654321',
        target_country: 'UAE',
        visa_category: 'Tourist Visa',
        education_or_profile: 'Business owner',
        source: 'Facebook Instant Lead Ad',
        stage: 'New Lead',
        assigned_to: '',
        next_followup_date: '',
        notes: '',
        updated_at: `${today}T09:00:00Z`,
      },
    ],
    students: [
      {
        student_id: 'WW-2026-001',
        lead_id: 'LD-101',
        full_name: 'Rakibul Islam',
        phone: '+8801711000101',
        email: 'rakib@example.com',
        passport_no: 'A12345678',
        passport_expiry: '2026-08-01',
        target_country: 'Germany',
        university_or_employer: 'Berlin Tech GmbH',
        visa_type: 'Work Visa',
        current_stage: 'Documents Collected',
        status_note_public: 'Police clearance pending',
        drive_folder_id: '',
        drive_folder_url: '',
        documents: [],
        checklist: [
          { item_id: '1', label: 'Passport Copy', status: 'Verified' },
          { item_id: '2', label: 'Police Clearance', status: 'Pending' },
        ],
        contract_fee_bdt: 400000,
        counselor_email: 'counselor@wasiaworld.com',
        created_at: `${today}T08:00:00Z`,
        updated_at: `${today}T08:00:00Z`,
      },
    ],
    payments: [
      {
        receipt_no: 'WW-REC-1',
        payment_date: today,
        student_id: 'WW-2026-001',
        student_name: 'Rakibul Islam',
        phone: '+8801711000101',
        purpose: 'File Opening',
        amount_bdt: 150000,
        payment_method: 'Bank Transfer',
        transaction_id: 'TRX-111',
        sender_account_or_bank: 'City Bank',
        slip_drive_url: '',
        verified_by: 'finance@wasiaworld.com',
        status: 'Verified',
        notes: '',
        created_at: `${today}T10:00:00Z`,
      },
      {
        receipt_no: 'WW-REC-2',
        payment_date: today,
        student_id: 'WW-2026-001',
        student_name: 'Rakibul Islam',
        phone: '+8801711000101',
        purpose: 'Cash Test',
        amount_bdt: 20000,
        payment_method: 'bKash',
        transaction_id: 'BK-999',
        sender_account_or_bank: '01711000101',
        slip_drive_url: '',
        verified_by: '',
        status: 'Pending Verification',
        notes: '',
        created_at: `${today}T10:05:00Z`,
      },
    ],
    partnerLedger: [
      {
        entry_id: 'PL-1',
        entry_date: today,
        partner_id: 'P-1',
        partner_name: 'Dhaka B2B',
        partner_type: 'B2B Agent',
        linked_client_id: 'WW-2026-001',
        linked_client_name: 'Rakibul Islam',
        direction: 'Payable Commission',
        amount_bdt: 30000,
        payment_method: 'Bank Transfer',
        transaction_id: 'REF-1',
        status: 'Pending',
        verified_by: 'admin',
        notes: '',
        created_at: `${today}T10:00:00Z`,
      },
    ],
    employees: [
      {
        employee_id: 'EMP-1',
        full_name: 'Agent One',
        email: 'agent1@wasiaworld.com',
        phone: '01700000001',
        role: 'Senior Counsellor',
        pin_hash: 'hash',
        department: 'Sales',
        assigned_tasks: [],
        doc_folder_url: '',
        status: 'Active',
        joined_at: '2025-01-01',
      },
    ],
    attendance: [
      {
        log_id: 'ATT-1',
        date: today,
        employee_id: 'EMP-1',
        employee_name: 'Agent One',
        email: 'agent1@wasiaworld.com',
        check_in_time: '09:15',
        check_out_time: '',
        status: 'Present',
        note: '',
      },
    ],
    aiTasks: [
      {
        id: 'AIT-1',
        created_at: `${today}T10:00:00Z`,
        assigned_agent: 'finance_manager',
        department: 'finance',
        triggered_by: 'Admin',
        input_summary: 'Reconciliation',
        output_json: '{}',
        status: 'needs_approval',
        approval_status: 'pending',
        tokens_or_cost_note: 'gemini-2.5-pro',
      },
    ],
    callingQueue: [
      {
        id: 'CQ-1',
        date: today,
        lead_id: 'LD-101',
        client_name: 'Rakibul Islam',
        phone: '+8801711000101',
        visa_type: 'Work Visa',
        country: 'Germany',
        assigned_human_agent: 'Human Calling Agent 1',
        ai_call_script: '',
        call_status: 'interested',
        call_notes: '',
        updated_at: `${today}T10:00:00Z`,
      },
    ],
  };
}

test('inspectPassportExpiry flags expired, under-6-months, valid, and note-extracted dates', () => {
  const ref = new Date('2026-06-01T00:00:00Z');

  const expired = inspectPassportExpiry('A111', '', '2026-05-01', ref);
  assert.equal(expired.isExpired, true);
  assert.equal(expired.isUnderSixMonths, false);

  const shortValidity = inspectPassportExpiry('A222', '', '2026-09-15', ref);
  assert.equal(shortValidity.isExpired, false);
  assert.equal(shortValidity.isUnderSixMonths, true);

  const valid = inspectPassportExpiry('A333', '', '2028-02-01', ref);
  assert.equal(valid.isExpired, false);
  assert.equal(valid.isUnderSixMonths, false);

  const fromNotes = inspectPassportExpiry(
    'A444',
    'Passport expiry: 2026-10-01 verified',
    undefined,
    ref
  );
  assert.equal(fromNotes.isUnderSixMonths, true);
  assert.equal(fromNotes.expiryDate, '2026-10-01');
});

test('resolveRegionSubRoleForCountry maps key visa destinations accurately', () => {
  assert.equal(resolveRegionSubRoleForCountry('Germany'), 'europe_expert');
  assert.equal(resolveRegionSubRoleForCountry('Dubai / UAE'), 'gulf_expert');
  assert.equal(resolveRegionSubRoleForCountry('Canada'), 'canada_expert');
  assert.equal(resolveRegionSubRoleForCountry('United Kingdom'), 'uk_expert');
  assert.equal(resolveRegionSubRoleForCountry('USA'), 'usa_expert');
  assert.equal(resolveRegionSubRoleForCountry('Malaysia'), 'asia_expert');
});

test('buildDepartmentLiveContext injects GM, Finance, HR, and Client Dossier live metrics', () => {
  const snapshot = createMockSnapshot();

  const gmCtx = buildDepartmentLiveContext(getAgentById('general_manager')!, snapshot);
  assert.match(gmCtx.text, /মোট 2টি/);
  assert.match(gmCtx.text, /অ্যাডমিন অ্যাপ্রুভাল পেন্ডিং: 1টি/);

  const financeCtx = buildDepartmentLiveContext(getAgentById('finance_manager')!, snapshot);
  assert.match(financeCtx.text, /৳150,000/);
  assert.match(financeCtx.text, /৳250,000/);
  assert.match(financeCtx.text, /Bank Transfer: ৳150,000/);
  assert.match(financeCtx.text, /ক্যাশ-ফ্রি/);

  const hrCtx = buildDepartmentLiveContext(getAgentById('hr_manager')!, snapshot);
  assert.match(hrCtx.text, /Human Calling Agent 1/);
  assert.match(hrCtx.text, /উপস্থিত 1/);

  const complianceCtx = buildDepartmentLiveContext(
    getAgentById('legal_compliance_agent')!,
    snapshot,
    {
      studentId: 'WW-2026-001',
    }
  );
  assert.equal(complianceCtx.matchedStudent?.student_id, 'WW-2026-001');
  assert.match(complianceCtx.text, /Berlin Tech GmbH/);
  assert.match(complianceCtx.text, /A12345678/);
});

test('selectAndBalanceLeadsForCallingQueue deduplicates, balances across 3 agents, and enforces batch cap', () => {
  const leads: Lead[] = Array.from({ length: 8 }, (_, idx) => ({
    lead_id: `LD-${idx + 1}`,
    created_at: '2026-06-01T00:00:00Z',
    full_name: `Client ${idx + 1}`,
    phone: `+880171100000${idx + 1}`,
    email: '',
    passport_no: '',
    target_country: 'Germany',
    visa_category: 'Work Visa',
    education_or_profile: '',
    source: 'Website',
    stage: idx === 7 ? 'Visa Approved' : 'New Lead',
    assigned_to: 'Unassigned',
    next_followup_date: '',
    notes: '',
    updated_at: '2026-06-01T00:00:00Z',
  }));

  const existingQueue: CallingQueueItem[] = [
    {
      id: 'CQ-EXISTING-1',
      date: '2026-06-01',
      lead_id: 'LD-1',
      client_name: 'Client 1',
      phone: '+8801711000001',
      visa_type: 'Work Visa',
      country: 'Germany',
      assigned_human_agent: 'Human Calling Agent 1',
      ai_call_script: '',
      call_status: 'pending',
      call_notes: '',
      updated_at: '2026-06-01T00:00:00Z',
    },
    {
      id: 'CQ-EXISTING-2',
      date: '2026-06-01',
      lead_id: 'LD-OTHER',
      client_name: 'Other',
      phone: '+8801999999999',
      visa_type: 'Work Visa',
      country: 'UAE',
      assigned_human_agent: 'Human Calling Agent 1',
      ai_call_script: '',
      call_status: 'pending',
      call_notes: '',
      updated_at: '2026-06-01T00:00:00Z',
    },
  ];

  const picked = selectAndBalanceLeadsForCallingQueue(leads, existingQueue, 5);
  assert.equal(picked.length, 5);
  assert.equal(picked.some((p) => p.lead.lead_id === 'LD-1'), false);
  assert.equal(picked.some((p) => p.lead.lead_id === 'LD-8'), false);
  assert.equal(picked[0].assignedHumanAgent, 'Human Calling Agent 2');
  assert.equal(picked[1].assignedHumanAgent, 'Human Calling Agent 3');
});

test('isAutoTriageEnabled honors both env var and SiteSettings toggle and defaults to false', () => {
  assert.equal(isAutoTriageEnabled({}, {}), false);
  assert.equal(isAutoTriageEnabled({ ai_auto_triage_enabled: 'false' }, {}), false);
  assert.equal(isAutoTriageEnabled({ ai_auto_triage_enabled: 'true' }, {}), true);
  assert.equal(
    isAutoTriageEnabled({ ai_auto_triage_enabled: 'false' }, { AI_AUTO_TRIAGE_LEADS: 'true' }),
    true
  );
});
