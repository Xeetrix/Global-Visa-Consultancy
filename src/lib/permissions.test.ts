import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessTab,
  filterLeadsForStaff,
  filterStudentsForStaff,
  getRequiredPermissionsForAction,
  hasPermission,
  PERMISSION_CATALOG,
  resolvePermissionsForEmployee,
} from './permissions';
import { PERMISSION_KEYS, type Lead, type StudentFile } from './types';

test('permission catalog covers every atomic permission key', () => {
  assert.equal(PERMISSION_CATALOG.length, PERMISSION_KEYS.length);
  const catalogKeys = new Set(PERMISSION_CATALOG.map((p) => p.key));
  for (const key of PERMISSION_KEYS) {
    assert.ok(catalogKeys.has(key), `Missing catalog definition for ${key}`);
  }
});

test('Super Admin always resolves all atomic permissions', () => {
  const perms = resolvePermissionsForEmployee({ role: 'Super Admin', permissions: ['dashboard.view'] });
  assert.equal(perms.length, PERMISSION_KEYS.length);
  assert.equal(hasPermission(perms, 'settings.clear_demo'), true);
});

test('custom micro-permissions override role presets cleanly', () => {
  const perms = resolvePermissionsForEmployee({
    role: 'Junior Counsellor',
    permissions: ['dashboard.view', 'crm.view_own', 'crm.update_notes', 'students.docs_view'],
  });
  assert.equal(hasPermission(perms, 'crm.update_notes'), true);
  assert.equal(hasPermission(perms, 'crm.edit_details'), false);
  assert.equal(hasPermission(perms, 'crm.delete'), false);
  assert.equal(hasPermission(perms, 'students.docs_upload'), false);
  assert.equal(hasPermission(perms, 'students.docs_edit_delete'), false);
  assert.equal(canAccessTab(perms, 'finance'), false);
  assert.equal(canAccessTab(perms, 'crm'), true);
});

test('row-level ownership filter enforces crm.view_own vs crm.view_all', () => {
  const leads: Lead[] = [
    {
      lead_id: 'LD-1',
      created_at: '',
      full_name: 'A',
      phone: '1',
      email: '',
      passport_no: '',
      target_country: 'Korea',
      visa_category: 'D-2',
      education_or_profile: '',
      source: '',
      stage: 'New Lead',
      assigned_to: 'staff1@agency.com',
      next_followup_date: '',
      notes: '',
      updated_at: '',
    },
    {
      lead_id: 'LD-2',
      created_at: '',
      full_name: 'B',
      phone: '2',
      email: '',
      passport_no: '',
      target_country: 'UK',
      visa_category: 'Student',
      education_or_profile: '',
      source: '',
      stage: 'Called',
      assigned_to: 'staff2@agency.com',
      next_followup_date: '',
      notes: '',
      updated_at: '',
    },
  ];

  const ownOnly = filterLeadsForStaff(leads, 'staff1@agency.com', ['crm.view_own']);
  assert.equal(ownOnly.length, 1);
  assert.equal(ownOnly[0].lead_id, 'LD-1');

  const allLeads = filterLeadsForStaff(leads, 'staff1@agency.com', ['crm.view_all']);
  assert.equal(allLeads.length, 2);
});

test('student ownership filter enforces students.view_own vs students.view_all', () => {
  const students: StudentFile[] = [
    {
      student_id: 'STD-1',
      lead_id: '',
      full_name: 'Student A',
      phone: '1',
      email: '',
      passport_no: '',
      target_country: 'Korea',
      university_or_employer: '',
      visa_type: '',
      current_stage: 'New Lead',
      status_note_public: '',
      drive_folder_id: '',
      drive_folder_url: '',
      documents: [],
      counselor_email: 'c1@agency.com',
      created_at: '',
      updated_at: '',
    },
    {
      student_id: 'STD-2',
      lead_id: '',
      full_name: 'Student B',
      phone: '2',
      email: '',
      passport_no: '',
      target_country: 'UK',
      university_or_employer: '',
      visa_type: '',
      current_stage: 'Offer Letter',
      status_note_public: '',
      drive_folder_id: '',
      drive_folder_url: '',
      documents: [],
      counselor_email: 'c2@agency.com',
      created_at: '',
      updated_at: '',
    },
  ];

  assert.equal(filterStudentsForStaff(students, 'c2@agency.com', ['students.view_own']).length, 1);
  assert.equal(filterStudentsForStaff(students, 'c2@agency.com', ['students.view_all']).length, 2);
  assert.equal(filterStudentsForStaff(students, 'c2@agency.com', ['dashboard.view']).length, 0);
});

test('granular action guards distinguish stage, notes, doc upload, and doc delete', () => {
  assert.deepEqual(getRequiredPermissionsForAction('update_lead', { lead_id: 'LD-1', stage: 'Called' }), {
    required: ['crm.change_stage'],
    mode: 'all',
  });
  assert.deepEqual(getRequiredPermissionsForAction('add_lead_note', { lead_id: 'LD-1' }), {
    required: ['crm.update_notes'],
    mode: 'all',
  });
  assert.deepEqual(getRequiredPermissionsForAction('upload_student_doc'), {
    required: ['students.docs_upload'],
    mode: 'all',
  });
  assert.deepEqual(getRequiredPermissionsForAction('delete_student_doc'), {
    required: ['students.docs_edit_delete'],
    mode: 'all',
  });
});
