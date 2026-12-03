import {
  PERMISSION_KEYS,
  type Employee,
  type EmployeeRole,
  type Lead,
  type PermissionKey,
  type StudentFile,
} from './types';

export interface PermissionDefinition {
  key: PermissionKey;
  group: string;
  label_en: string;
  label_bn: string;
}

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  // 1. Dashboard & Reports
  { key: 'dashboard.view', group: '1. Dashboard & Reports', label_en: 'View Dashboard Overview', label_bn: 'ড্যাশবোর্ড দেখা' },
  { key: 'reports.export_csv', group: '1. Dashboard & Reports', label_en: 'Export CSV Reports', label_bn: 'CSV রিপোর্ট ডাউনলোড' },
  { key: 'audit.view', group: '1. Dashboard & Reports', label_en: 'View System Audit Logs', label_bn: 'অডিট লগ দেখা' },

  // 2. CRM (Leads)
  { key: 'crm.view_own', group: '2. CRM (Leads)', label_en: 'View Own Assigned Leads', label_bn: 'শুধু নিজের অ্যাসাইন করা লিড দেখা' },
  { key: 'crm.view_all', group: '2. CRM (Leads)', label_en: 'View All Staff Leads', label_bn: 'সকল স্টাফের সব লিড দেখা' },
  { key: 'crm.create', group: '2. CRM (Leads)', label_en: 'Add New Lead', label_bn: 'নতুন লিড অ্যাড করা' },
  { key: 'crm.edit_details', group: '2. CRM (Leads)', label_en: 'Edit Lead Contact & Profile', label_bn: 'লিডের ফোন, পাসপোর্ট ও তথ্য এডিট' },
  { key: 'crm.update_notes', group: '2. CRM (Leads)', label_en: 'Update Notes & Follow-Up Log', label_bn: 'কাউন্সেলর নোট ও কল লগ আপডেট' },
  { key: 'crm.change_stage', group: '2. CRM (Leads)', label_en: 'Change 10-Step Pipeline Stage', label_bn: 'লিডের স্টেজ পরিবর্তন' },
  { key: 'crm.assign_staff', group: '2. CRM (Leads)', label_en: 'Assign / Reassign Counsellor', label_bn: 'অন্য স্টাফকে লিড অ্যাসাইন করা' },
  { key: 'crm.convert_student', group: '2. CRM (Leads)', label_en: 'Convert Lead to Student File', label_bn: 'লিডকে স্টুডেন্ট ফাইলে কনভার্ট' },
  { key: 'crm.delete', group: '2. CRM (Leads)', label_en: 'Delete Lead Record', label_bn: 'লিড ডিলিট করা' },

  // 3. Student Files & Documents
  { key: 'students.view_own', group: '3. Student Files & Docs', label_en: 'View Own Student Files', label_bn: 'নিজের স্টুডেন্ট ফাইল দেখা' },
  { key: 'students.view_all', group: '3. Student Files & Docs', label_en: 'View All Student Files', label_bn: 'সব স্টুডেন্ট ফাইল দেখা' },
  { key: 'students.create', group: '3. Student Files & Docs', label_en: 'Open New Student File', label_bn: 'নতুন স্টুডেন্ট ফাইল খোলা' },
  { key: 'students.edit_profile', group: '3. Student Files & Docs', label_en: 'Edit Student Profile, Partner & Fee', label_bn: 'প্রোফাইল, পার্টনার ও চুক্তি ফি এডিট' },
  { key: 'students.update_stage', group: '3. Student Files & Docs', label_en: 'Update Stage & Public Tracker Note', label_bn: 'স্টেজ ও পাবলিক ট্র্যাকার নোট আপডেট' },
  { key: 'students.checklist_edit', group: '3. Student Files & Docs', label_en: 'Update Document Checklist', label_bn: 'ডকুমেন্ট চেকলিস্ট আপডেট' },
  { key: 'students.docs_view', group: '3. Student Files & Docs', label_en: 'View Uploaded Documents & Drive', label_bn: 'ডকুমেন্ট ও ড্রাইভ ফাইল দেখা' },
  { key: 'students.docs_upload', group: '3. Student Files & Docs', label_en: 'Upload New Documents', label_bn: 'নতুন ডকুমেন্ট আপলোড করা' },
  { key: 'students.docs_edit_delete', group: '3. Student Files & Docs', label_en: 'Edit or Remove Documents', label_bn: 'ডকুমেন্ট এডিট বা রিমুভ করা' },
  { key: 'students.delete', group: '3. Student Files & Docs', label_en: 'Delete Student File', label_bn: 'স্টুডেন্ট ফাইল ডিলিট করা' },

  // 4. Partners Hub
  { key: 'partners.view', group: '4. Partners Hub', label_en: 'View Partners Directory', label_bn: 'পার্টনার তালিকা দেখা' },
  { key: 'partners.create', group: '4. Partners Hub', label_en: 'Add B2B / Service / University Partner', label_bn: 'নতুন পার্টনার যোগ করা' },
  { key: 'partners.edit', group: '4. Partners Hub', label_en: 'Edit Partner Contact & Scope', label_bn: 'পার্টনার তথ্য এডিট করা' },
  { key: 'partners.edit_rates', group: '4. Partners Hub', label_en: 'Edit Commission & B2B Charge Rates', label_bn: 'কমিশন ও B2B চার্জ রেট বদলানো' },
  { key: 'partners.delete', group: '4. Partners Hub', label_en: 'Delete Partner Profile', label_bn: 'পার্টনার ডিলিট করা' },

  // 5. Finance & Partner Ledger
  { key: 'finance.view_summary', group: '5. Finance & Partner Ledger', label_en: 'View Revenue & Due Totals', label_bn: 'মোট আয় ও বকেয়া সামারি দেখা' },
  { key: 'finance.student_payments_view', group: '5. Finance & Partner Ledger', label_en: 'View Student Payments Ledger', label_bn: 'স্টুডেন্ট পেমেন্ট তালিকা দেখা' },
  { key: 'finance.student_payment_create', group: '5. Finance & Partner Ledger', label_en: 'Record bKash / Bank Payment', label_bn: 'নতুন বিকাশ/ব্যাংক পেমেন্ট এন্ট্রি' },
  { key: 'finance.student_payment_edit', group: '5. Finance & Partner Ledger', label_en: 'Edit / Verify Payment Status', label_bn: 'পেমেন্ট স্ট্যাটাস এডিট/ভেরিফাই' },
  { key: 'finance.receipt_print', group: '5. Finance & Partner Ledger', label_en: 'Print Official Student Receipts', label_bn: 'অফিশিয়াল রিসিট প্রিন্ট করা' },
  { key: 'finance.partner_ledger_view', group: '5. Finance & Partner Ledger', label_en: 'View Partner Finance Ledger', label_bn: 'পার্টনার ফিন্যান্স লেজার দেখা' },
  { key: 'finance.partner_ledger_settle', group: '5. Finance & Partner Ledger', label_en: 'Record Partner Settlements & Vouchers', label_bn: 'B2B পাওনা/কমিশন সেটেলমেন্ট ও ভাউচার' },
  { key: 'finance.delete_entry', group: '5. Finance & Partner Ledger', label_en: 'Delete Financial Entry', label_bn: 'ফিন্যান্স এন্ট্রি ডিলিট করা' },

  // 6. Website CMS
  { key: 'cms.countries_manage', group: '6. Website CMS', label_en: 'Manage Countries, Requirements & 10 FAQs', label_bn: 'দেশ ও ১০-FAQ এডিট/ডিলিট' },
  { key: 'cms.notices_manage', group: '6. Website CMS', label_en: 'Manage Notices & Circulars', label_bn: 'নোটিশ Add/Edit/Delete' },
  { key: 'cms.blogs_manage', group: '6. Website CMS', label_en: 'Manage Blog Guides', label_bn: 'ব্লগ Add/Edit/Delete' },
  { key: 'cms.stories_manage', group: '6. Website CMS', label_en: 'Manage Visa Success Stories', label_bn: 'ভিসা সাকসেস স্টোরি ম্যানেজ' },

  // 7. Marketing, Social & Push
  { key: 'marketing.view', group: '7. Marketing, Social & Push', label_en: 'View Social Calendar', label_bn: 'সোশ্যাল ক্যালেন্ডার দেখা' },
  { key: 'marketing.draft', group: '7. Marketing, Social & Push', label_en: 'Create & Edit Post Drafts', label_bn: 'পোস্ট ড্রাফট ও এডিট করা' },
  { key: 'marketing.publish_meta', group: '7. Marketing, Social & Push', label_en: 'Publish Directly to Facebook & Instagram', label_bn: 'সরাসরি Facebook/Instagram পাবলিশ' },
  { key: 'marketing.trigger_webhook', group: '7. Marketing, Social & Push', label_en: 'Publish to LinkedIn, YouTube & TikTok', label_bn: 'LinkedIn, YouTube ও TikTok পাবলিশ' },
  { key: 'marketing.push_broadcast', group: '7. Marketing, Social & Push', label_en: 'Send Push Notification Broadcasts', label_bn: 'সকল ভিজিটরকে Push Notification পাঠানো' },

  // 7B. Meta Social Hub
  { key: 'meta.hub_view', group: '7. Marketing, Social & Push', label_en: 'View Meta Social Hub & Page Insights', label_bn: 'মেটা সোশ্যাল হাব ও পেজ ইনসাইটস দেখা' },
  { key: 'meta.engage', group: '7. Marketing, Social & Push', label_en: 'Reply to FB/IG Comments & Inbox Messages', label_bn: 'ফেসবুক/ইনস্টাগ্রাম কমেন্ট ও ইনবক্স রিপ্লাই' },
  { key: 'meta.leads_sync', group: '7. Marketing, Social & Push', label_en: 'Sync Facebook Lead Ads to CRM Pipeline', label_bn: 'ফেসবুক লিড অ্যাডস CRM-এ সিঙ্ক করা' },
  { key: 'meta.ads_view', group: '7. Marketing, Social & Push', label_en: 'View & Manage Meta Ad Campaigns', label_bn: 'ফেসবুক অ্যাড ক্যাম্পেইন ও বাজেট দেখা' },

  // 8. Team, Attendance & Settings
  { key: 'attendance.self_checkin', group: '8. Team, Attendance & Settings', label_en: 'Check In / Out Own Attendance', label_bn: 'নিজের হাজিরা দেওয়া' },
  { key: 'attendance.view_all', group: '8. Team, Attendance & Settings', label_en: 'View All Staff Attendance & Alerts', label_bn: 'সবার হাজিরা ও অ্যালার্ট দেখা' },
  { key: 'team.view', group: '8. Team, Attendance & Settings', label_en: 'View Staff Directory & Tasks', label_bn: 'স্টাফ তালিকা ও টাস্ক দেখা' },
  { key: 'team.manage_staff', group: '8. Team, Attendance & Settings', label_en: 'Add / Edit Staff & Reset PINs', label_bn: 'স্টাফ যোগ/এডিট ও PIN রিসেট' },
  { key: 'team.manage_permissions', group: '8. Team, Attendance & Settings', label_en: 'Configure Staff Permission Matrix', label_bn: 'স্টাফদের মাইক্রো-পারমিশন ঠিক করা' },
  { key: 'settings.view_edit', group: '8. Team, Attendance & Settings', label_en: 'Edit Site Settings & Branding', label_bn: 'সেটিংস ও ব্র্যান্ডিং বদলানো' },
  { key: 'settings.clear_demo', group: '8. Team, Attendance & Settings', label_en: 'Clear Demo Data (Fresh Start)', label_bn: 'সব ডেমো ডেটা ক্লিয়ার করা' },

  // 9. AI + Human Hybrid Team HQ
  { key: 'ai_team.view', group: '9. AI Team HQ', label_en: 'View AI Team HQ, Organogram & Logs', label_bn: 'AI Team HQ, অর্গানোগ্রাম ও টাস্ক লগ দেখা' },
  { key: 'ai_team.run_tasks', group: '9. AI Team HQ', label_en: 'Run AI Agent Tasks & Generate Reports', label_bn: 'AI এজেন্ট টাস্ক চালানো ও রিপোর্ট তৈরি' },
  { key: 'ai_team.approve_tasks', group: '9. AI Team HQ', label_en: 'Approve / Reject High-Risk AI Outputs', label_bn: 'ফিন্যান্স, কমপ্লায়েন্স ও কনটেন্ট অ্যাপ্রুভাল দেওয়া' },
  { key: 'ai_team.calling_queue', group: '9. AI Team HQ', label_en: 'Manage Human Calling Queue & AI Scripts', label_bn: 'হিউম্যান কলিং কিউ ও AI কল স্ক্রিপ্ট পরিচালনা' },
  { key: 'ai_team.manage_kb', group: '9. AI Team HQ', label_en: 'Manage AI Knowledge Base Rules', label_bn: 'AI নলেজ বেস ও ভিসা রুল পরিচালনা' },
];

export const ROLE_PRESET_PERMISSIONS: Record<EmployeeRole, PermissionKey[]> = {
  'Super Admin': [...PERMISSION_KEYS],
  'Senior Counsellor': [
    'dashboard.view',
    'crm.view_all',
    'crm.create',
    'crm.edit_details',
    'crm.update_notes',
    'crm.change_stage',
    'crm.assign_staff',
    'crm.convert_student',
    'students.view_all',
    'students.create',
    'students.edit_profile',
    'students.update_stage',
    'students.checklist_edit',
    'students.docs_view',
    'students.docs_upload',
    'partners.view',
    'finance.student_payments_view',
    'attendance.self_checkin',
    'team.view',
    'ai_team.view',
    'ai_team.run_tasks',
    'ai_team.calling_queue',
  ],
  'Junior Counsellor': [
    'dashboard.view',
    'crm.view_own',
    'crm.create',
    'crm.update_notes',
    'crm.change_stage',
    'students.view_own',
    'students.docs_view',
    'attendance.self_checkin',
    'ai_team.view',
    'ai_team.calling_queue',
  ],
  'Document & File Officer': [
    'dashboard.view',
    'crm.view_all',
    'crm.update_notes',
    'students.view_all',
    'students.edit_profile',
    'students.update_stage',
    'students.checklist_edit',
    'students.docs_view',
    'students.docs_upload',
    'students.docs_edit_delete',
    'partners.view',
    'attendance.self_checkin',
    'ai_team.view',
    'ai_team.run_tasks',
    'ai_team.manage_kb',
  ],
  'Partner Manager': [
    'dashboard.view',
    'crm.view_all',
    'crm.create',
    'crm.update_notes',
    'students.view_all',
    'partners.view',
    'partners.create',
    'partners.edit',
    'partners.edit_rates',
    'finance.partner_ledger_view',
    'attendance.self_checkin',
    'ai_team.view',
  ],
  'Accounts Officer': [
    'dashboard.view',
    'reports.export_csv',
    'students.view_all',
    'partners.view',
    'finance.view_summary',
    'finance.student_payments_view',
    'finance.student_payment_create',
    'finance.student_payment_edit',
    'finance.receipt_print',
    'finance.partner_ledger_view',
    'finance.partner_ledger_settle',
    'attendance.self_checkin',
    'ai_team.view',
    'ai_team.run_tasks',
  ],
  'Marketing & Social': [
    'dashboard.view',
    'cms.countries_manage',
    'cms.notices_manage',
    'cms.blogs_manage',
    'cms.stories_manage',
    'marketing.view',
    'marketing.draft',
    'marketing.publish_meta',
    'marketing.trigger_webhook',
    'marketing.push_broadcast',
    'meta.hub_view',
    'meta.engage',
    'meta.leads_sync',
    'meta.ads_view',
    'attendance.self_checkin',
    'ai_team.view',
    'ai_team.run_tasks',
  ],
};

const VALID_PERM_SET = new Set<string>(PERMISSION_KEYS);

export function normalizeRole(role: string | undefined): EmployeeRole {
  if (!role) return 'Junior Counsellor';
  if (role === 'Accounts') return 'Accounts Officer';
  if (role === 'Marketing') return 'Marketing & Social';
  if (role === 'File Processor') return 'Document & File Officer';
  if (role in ROLE_PRESET_PERMISSIONS) return role as EmployeeRole;
  return 'Junior Counsellor';
}

export function resolvePermissionsForEmployee(
  employee: Pick<Employee, 'role' | 'permissions'> | { role: string; permissions?: PermissionKey[] }
): PermissionKey[] {
  const normalizedRole = normalizeRole(employee.role);
  if (normalizedRole === 'Super Admin') {
    return [...PERMISSION_KEYS];
  }
  if (Array.isArray(employee.permissions) && employee.permissions.length > 0) {
    return employee.permissions.filter((p): p is PermissionKey => VALID_PERM_SET.has(p));
  }
  return [...ROLE_PRESET_PERMISSIONS[normalizedRole]];
}

export function hasPermission(
  permissions: readonly PermissionKey[] | undefined,
  required: PermissionKey | readonly PermissionKey[]
): boolean {
  if (!permissions || permissions.length === 0) return false;
  if (Array.isArray(required)) {
    return required.some((perm) => permissions.includes(perm));
  }
  return permissions.includes(required as PermissionKey);
}

export function hasAllPermissions(
  permissions: readonly PermissionKey[] | undefined,
  required: readonly PermissionKey[]
): boolean {
  if (!permissions || permissions.length === 0) return false;
  return required.every((perm) => permissions.includes(perm));
}

export type AdminTabId =
  | 'dashboard'
  | 'ai_team'
  | 'crm'
  | 'students'
  | 'partners'
  | 'finance'
  | 'cms'
  | 'meta'
  | 'marketing'
  | 'team'
  | 'settings';

export function canAccessTab(permissions: readonly PermissionKey[], tab: AdminTabId): boolean {
  switch (tab) {
    case 'dashboard':
      return hasPermission(permissions, 'dashboard.view');
    case 'ai_team':
      return hasPermission(permissions, [
        'ai_team.view',
        'ai_team.run_tasks',
        'ai_team.approve_tasks',
        'ai_team.calling_queue',
        'ai_team.manage_kb',
      ]);
    case 'crm':
      return hasPermission(permissions, ['crm.view_own', 'crm.view_all', 'crm.create']);
    case 'students':
      return hasPermission(permissions, ['students.view_own', 'students.view_all', 'students.create']);
    case 'partners':
      return hasPermission(permissions, ['partners.view', 'partners.create']);
    case 'finance':
      return hasPermission(permissions, [
        'finance.view_summary',
        'finance.student_payments_view',
        'finance.student_payment_create',
        'finance.partner_ledger_view',
      ]);
    case 'cms':
      return hasPermission(permissions, [
        'cms.countries_manage',
        'cms.notices_manage',
        'cms.blogs_manage',
        'cms.stories_manage',
      ]);
    case 'meta':
      return hasPermission(permissions, [
        'meta.hub_view',
        'meta.engage',
        'meta.leads_sync',
        'meta.ads_view',
        'marketing.publish_meta',
      ]);
    case 'marketing':
      return hasPermission(permissions, [
        'marketing.view',
        'marketing.draft',
        'marketing.publish_meta',
        'marketing.push_broadcast',
      ]);
    case 'team':
      return hasPermission(permissions, [
        'attendance.self_checkin',
        'attendance.view_all',
        'team.view',
        'team.manage_staff',
        'team.manage_permissions',
      ]);
    case 'settings':
      return hasPermission(permissions, ['settings.view_edit', 'settings.clear_demo', 'audit.view']);
    default:
      return false;
  }
}

export function filterLeadsForStaff(
  leads: Lead[],
  staffEmail: string,
  permissions: readonly PermissionKey[]
): Lead[] {
  if (hasPermission(permissions, 'crm.view_all')) return leads;
  if (hasPermission(permissions, 'crm.view_own')) {
    const emailLower = staffEmail.trim().toLowerCase();
    return leads.filter((l) => l.assigned_to.trim().toLowerCase() === emailLower);
  }
  return [];
}

export function filterStudentsForStaff(
  students: StudentFile[],
  staffEmail: string,
  permissions: readonly PermissionKey[]
): StudentFile[] {
  if (hasPermission(permissions, 'students.view_all')) return students;
  if (hasPermission(permissions, 'students.view_own')) {
    const emailLower = staffEmail.trim().toLowerCase();
    return students.filter((s) => s.counselor_email.trim().toLowerCase() === emailLower);
  }
  return [];
}

/**
 * Maps every server admin action to the exact atomic permission(s) required.
 * When `mode === 'any'`, having any listed permission passes; otherwise all are required.
 */
export function getRequiredPermissionsForAction(
  action: string,
  payload?: Record<string, unknown>
): { required: PermissionKey[]; mode: 'any' | 'all' } | null {
  switch (action) {
    case 'create_lead':
      return { required: ['crm.create'], mode: 'all' };
    case 'update_lead': {
      const p = payload || {};
      const keys = Object.keys(p).filter((k) => k !== 'lead_id');
      if (keys.length === 1 && keys[0] === 'stage') {
        return { required: ['crm.change_stage'], mode: 'all' };
      }
      if (keys.every((k) => k === 'notes' || k === 'notes_log' || k === 'next_followup_date')) {
        return { required: ['crm.update_notes', 'crm.edit_details'], mode: 'any' };
      }
      if (keys.length === 1 && keys[0] === 'assigned_to') {
        return { required: ['crm.assign_staff'], mode: 'all' };
      }
      return { required: ['crm.edit_details', 'crm.update_notes'], mode: 'any' };
    }
    case 'add_lead_note':
      return { required: ['crm.update_notes'], mode: 'all' };
    case 'delete_lead':
      return { required: ['crm.delete'], mode: 'all' };

    case 'convert_lead_to_student':
      return { required: ['crm.convert_student', 'students.create'], mode: 'any' };
    case 'upsert_student': {
      const p = payload || {};
      if (!p.student_id) return { required: ['students.create', 'crm.convert_student'], mode: 'any' };
      const keys = Object.keys(p).filter((k) => k !== 'student_id');
      if (keys.every((k) => k === 'current_stage' || k === 'status_note_public')) {
        return { required: ['students.update_stage', 'students.edit_profile'], mode: 'any' };
      }
      if (keys.length === 1 && keys[0] === 'checklist') {
        return { required: ['students.checklist_edit'], mode: 'all' };
      }
      return { required: ['students.edit_profile', 'students.update_stage'], mode: 'any' };
    }
    case 'add_student_note':
      return { required: ['students.edit_profile', 'students.update_stage'], mode: 'any' };
    case 'upload_student_doc':
      return { required: ['students.docs_upload'], mode: 'all' };
    case 'update_student_doc':
    case 'delete_student_doc':
      return { required: ['students.docs_edit_delete'], mode: 'all' };
    case 'delete_student':
      return { required: ['students.delete'], mode: 'all' };

    case 'upsert_partner': {
      const p = payload || {};
      if (!p.partner_id) return { required: ['partners.create'], mode: 'all' };
      return { required: ['partners.edit', 'partners.edit_rates'], mode: 'any' };
    }
    case 'delete_partner':
      return { required: ['partners.delete'], mode: 'all' };

    case 'create_payment':
      return { required: ['finance.student_payment_create'], mode: 'all' };
    case 'update_payment':
      return { required: ['finance.student_payment_edit'], mode: 'all' };
    case 'delete_payment':
      return { required: ['finance.delete_entry'], mode: 'all' };

    case 'upsert_partner_ledger':
      return { required: ['finance.partner_ledger_settle'], mode: 'all' };
    case 'delete_partner_ledger':
      return { required: ['finance.delete_entry'], mode: 'all' };

    case 'upsert_country':
    case 'delete_country':
      return { required: ['cms.countries_manage'], mode: 'all' };
    case 'upsert_notice':
    case 'delete_notice':
      return { required: ['cms.notices_manage'], mode: 'all' };
    case 'upsert_blog':
    case 'delete_blog':
      return { required: ['cms.blogs_manage'], mode: 'all' };
    case 'upsert_story':
    case 'delete_story':
      return { required: ['cms.stories_manage'], mode: 'all' };

    case 'upsert_marketing':
    case 'delete_marketing':
      return { required: ['marketing.draft'], mode: 'all' };
    case 'publish_social_post':
      return { required: ['marketing.publish_meta', 'marketing.trigger_webhook'], mode: 'any' };
    case 'broadcast_push':
      return { required: ['marketing.push_broadcast'], mode: 'all' };

    case 'upsert_employee': {
      const p = payload || {};
      if (Array.isArray(p.permissions) && Object.keys(p).length <= 3) {
        return { required: ['team.manage_permissions'], mode: 'all' };
      }
      return { required: ['team.manage_staff', 'team.manage_permissions'], mode: 'any' };
    }
    case 'update_employee_permissions':
      return { required: ['team.manage_permissions'], mode: 'all' };
    case 'delete_employee':
      return { required: ['team.manage_staff'], mode: 'all' };
    case 'log_attendance':
      return { required: ['attendance.self_checkin', 'attendance.view_all'], mode: 'any' };
    case 'check_morning_attendance':
      return { required: ['attendance.view_all'], mode: 'all' };

    case 'save_settings':
    case 'test_webhook':
    case 'repair_backend_schema':
      return { required: ['settings.view_edit'], mode: 'all' };
    case 'test_sheets_connection':
      return { required: ['settings.view_edit', 'dashboard.view'], mode: 'any' };
    case 'clear_demo_data':
      return { required: ['settings.clear_demo'], mode: 'all' };
    default:
      return null;
  }
}
