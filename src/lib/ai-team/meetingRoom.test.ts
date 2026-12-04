import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHumanParticipantDirectory,
  canStaffAccessMeeting,
  filterSnapshotByPermissions,
  isHybridMeetingTask,
  MAX_MENTIONED_AGENTS_PER_TURN,
  parseMeetingFromTask,
  resolveMeetingTargetAgents,
  type HybridMeetingSession,
} from './meetingRoom';
import { TECH_AUDIT_SCOPES } from './techOps';
import type { OperationalDataSnapshot } from './contextBuilder';
import type { AiTaskRecord } from '../types';

test('resolveMeetingTargetAgents routes general messages to General Manager and @mentions to specialists with cap', () => {
  const roster = [
    'general_manager',
    'visa_counselor',
    'legal_compliance_agent',
    'developer_agent',
    'devops_security_agent',
  ];

  // General message -> single General Manager coordinator call
  const general = resolveMeetingTargetAgents('আজকের লিড এবং ভিসা ফাইলের সামগ্রিক অবস্থা কী?', roster);
  assert.equal(general.mode, 'coordinator');
  assert.deepEqual(general.targetAgentIds, ['general_manager']);
  assert.equal(general.truncatedCount, 0);

  // Single @mention -> targeted specialist
  const single = resolveMeetingTargetAgents('@Visa Counselor পোল্যান্ড ওয়ার্ক ভিসার যোগ্যতা বলো', roster);
  assert.equal(single.mode, 'mention');
  assert.deepEqual(single.targetAgentIds, ['visa_counselor']);

  // Multiple @mentions -> capped at MAX_MENTIONED_AGENTS_PER_TURN (2)
  const multi = resolveMeetingTargetAgents(
    '@Developer Agent @QA Tester @DevOps & Security সবাই রিপোর্ট দাও',
    roster
  );
  assert.equal(multi.mode, 'mention');
  assert.equal(multi.targetAgentIds.length, MAX_MENTIONED_AGENTS_PER_TURN);
  assert.equal(multi.truncatedCount, 1);
});

test('filterSnapshotByPermissions strictly blocks unauthorized leads, visa files, payments, and attendance', () => {
  const snapshot: OperationalDataSnapshot = {
    countries: [],
    leads: [
      {
        lead_id: 'LD-1',
        created_at: '2026-12-04T09:00:00Z',
        updated_at: '2026-12-04T09:00:00Z',
        full_name: 'Karim',
        phone: '01700000001',
        email: 'k@example.com',
        passport_no: 'A1234567',
        visa_category: 'Work Visa',
        target_country: 'Poland',
        education_or_profile: 'HSC',
        source: 'Website',
        stage: 'New Lead',
        assigned_to: 'junior@wasia.com',
        next_followup_date: '',
        notes: '',
        notes_log: [],
      },
      {
        lead_id: 'LD-2',
        created_at: '2026-12-04T09:10:00Z',
        updated_at: '2026-12-04T09:10:00Z',
        full_name: 'Rahim',
        phone: '01700000002',
        email: 'r@example.com',
        passport_no: 'B9999999',
        visa_category: 'Student Visa',
        target_country: 'UK',
        education_or_profile: 'BSc IELTS 6.5',
        source: 'Facebook',
        stage: 'New Lead',
        assigned_to: 'senior@wasia.com',
        next_followup_date: '',
        notes: '',
        notes_log: [],
      },
    ],
    students: [
      {
        student_id: 'WW-1',
        lead_id: 'LD-1',
        full_name: 'Karim',
        phone: '01700000001',
        email: 'k@example.com',
        passport_no: 'A1234567',
        visa_type: 'Work Visa',
        target_country: 'Poland',
        university_or_employer: 'Warsaw Logistics',
        partner_id: '',
        partner_name: '',
        counselor_email: 'junior@wasia.com',
        current_stage: 'Visa Applied',
        status_note_public: '',
        contract_fee_bdt: 500000,
        checklist: [],
        documents: [],
        drive_folder_id: '',
        drive_folder_url: '',
        notes_log: [],
        created_at: '2026-12-01',
        updated_at: '2026-12-04',
      },
      {
        student_id: 'WW-2',
        lead_id: 'LD-2',
        full_name: 'Rahim',
        phone: '01700000002',
        email: 'r@example.com',
        passport_no: 'B9999999',
        visa_type: 'Student Visa',
        target_country: 'UK',
        university_or_employer: 'London Univ',
        partner_id: '',
        partner_name: '',
        counselor_email: 'senior@wasia.com',
        current_stage: 'Visa Applied',
        status_note_public: '',
        contract_fee_bdt: 800000,
        checklist: [],
        documents: [],
        drive_folder_id: '',
        drive_folder_url: '',
        notes_log: [],
        created_at: '2026-12-01',
        updated_at: '2026-12-04',
      },
    ],
    payments: [
      {
        receipt_no: 'RCP-1',
        payment_date: '2026-12-04',
        student_id: 'WW-2',
        student_name: 'Rahim',
        phone: '01700000002',
        purpose: 'File Opening',
        amount_bdt: 50000,
        payment_method: 'bKash',
        transaction_id: 'TX1',
        sender_account_or_bank: '017',
        slip_drive_url: '',
        verified_by: 'admin',
        status: 'Verified',
        notes: '',
        created_at: '2026-12-04',
      },
    ],
    partnerLedger: [],
    employees: [
      {
        employee_id: 'EMP-1',
        full_name: 'Junior Staff',
        email: 'junior@wasia.com',
        phone: '01711111111',
        role: 'Junior Counsellor',
        pin_hash: 'secret-hash-must-be-stripped',
        department: 'Counselling',
        assigned_tasks: [],
        doc_folder_url: '',
        status: 'Active',
        joined_at: '2026-01-01',
      },
    ],
    attendance: [
      {
        log_id: 'ATT-1',
        date: '2026-12-04',
        employee_id: 'EMP-1',
        employee_name: 'Junior Staff',
        email: 'junior@wasia.com',
        check_in_time: '09:00',
        check_out_time: '',
        status: 'Present',
        note: '',
      },
    ],
    aiTasks: [],
    callingQueue: [],
  };

  // Junior counsellor: sees only own lead & student, ZERO payments & attendance, stripped pin_hash
  const juniorRes = filterSnapshotByPermissions(snapshot, 'junior@wasia.com', [
    'crm.view_own',
    'students.view_own',
    'ai_team.view',
  ]);
  assert.equal(juniorRes.scopedSnapshot.leads.length, 1);
  assert.equal(juniorRes.scopedSnapshot.leads[0].lead_id, 'LD-1');
  assert.equal(juniorRes.scopedSnapshot.students.length, 1);
  assert.equal(juniorRes.scopedSnapshot.students[0].student_id, 'WW-1');
  assert.equal(juniorRes.scopedSnapshot.payments.length, 0);
  assert.equal(juniorRes.scopedSnapshot.attendance.length, 0);
  assert.equal(juniorRes.scopedSnapshot.employees[0].pin_hash, '');

  // Human directory never leaks pin_hash
  const directory = buildHumanParticipantDirectory(snapshot.employees);
  assert.ok(directory.some((d) => d.email === 'junior@wasia.com'));
  assert.ok(directory.some((d) => d.name === 'Human Calling Agent 1'));
  assert.equal('pin_hash' in directory[0], false);
});

test('Hybrid meeting serialization, access control, and Tech scopes work cleanly', () => {
  const session: HybridMeetingSession = {
    id: 'MTG-261204-123',
    title: 'Weekly Europe Ops',
    agenda: 'Review work visas',
    status: 'active',
    createdAt: '2026-12-04T10:00:00Z',
    updatedAt: '2026-12-04T10:05:00Z',
    createdByName: 'CEO',
    createdByEmail: 'ceo@wasia.com',
    createdByRole: 'Super Admin',
    aiParticipants: ['general_manager', 'developer_agent'],
    humanParticipants: [
      {
        id: 'EMP-1',
        name: 'Invited Counsellor',
        email: 'invited@wasia.com',
        role: 'Junior Counsellor',
        department: 'Visa',
        kind: 'staff',
      },
    ],
    messages: [],
  };

  const task: AiTaskRecord = {
    id: session.id,
    assigned_agent: 'general_manager',
    department: 'executive',
    triggered_by: 'CEO (ceo@wasia.com)',
    input_summary: '[Hybrid Meeting] Weekly Europe Ops',
    output_json: JSON.stringify({ kind: 'hybrid_meeting', session }),
    status: 'running',
    approval_status: 'auto',
    tokens_or_cost_note: 'Hybrid Meeting',
    created_at: session.createdAt,
  };

  assert.equal(isHybridMeetingTask(task), true);
  const parsed = parseMeetingFromTask(task);
  assert.ok(parsed);
  assert.equal(parsed?.title, 'Weekly Europe Ops');

  assert.equal(
    canStaffAccessMeeting(session, 'invited@wasia.com', 'Junior Counsellor', ['ai_team.view']),
    true
  );
  assert.equal(
    canStaffAccessMeeting(session, 'other@wasia.com', 'Junior Counsellor', ['ai_team.view']),
    false
  );
  assert.equal(
    canStaffAccessMeeting(session, 'admin@wasia.com', 'Super Admin', ['ai_team.view']),
    true
  );

  // Tech scopes include security_rbac and automation_integrations
  assert.ok(TECH_AUDIT_SCOPES.some((s) => s.id === 'security_rbac'));
  assert.ok(TECH_AUDIT_SCOPES.some((s) => s.id === 'automation_integrations'));
});
