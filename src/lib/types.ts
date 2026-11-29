export type Language = 'en' | 'bn';

export const CRM_STAGES = [
  'New Lead',
  'Called',
  'Counselling Done',
  'Documents Collected',
  'File Submitted',
  'Offer Letter',
  'Visa Applied',
  'Visa Approved',
  'Visa Rejected',
  'Flown',
] as const;

export type CrmStage = (typeof CRM_STAGES)[number];

export type PaymentMethod = 'bKash' | 'Bank Transfer';

export interface SiteSettings {
  company_name: string;
  company_name_bn: string;
  tagline: string;
  tagline_bn: string;
  logo_url: string;
  phone: string;
  phone_bn: string;
  whatsapp_number: string;
  email: string;
  address: string;
  address_bn: string;
  office_hours: string;
  office_hours_bn: string;
  facebook_url: string;
  youtube_url: string;
  linkedin_url: string;
  hero_title: string;
  hero_title_bn: string;
  hero_subtitle: string;
  hero_subtitle_bn: string;
  whatsapp_menu_intro: string;
  whatsapp_menu_intro_bn: string;
  footer_disclaimer: string;
  footer_disclaimer_bn: string;
}

export interface CountryFaq {
  question_en: string;
  answer_en: string;
  question_bn: string;
  answer_bn: string;
}

export interface CountryProgram {
  slug: string;
  name_en: string;
  name_bn: string;
  region: string;
  visa_types: string;
  processing_time: string;
  tuition_or_fee_range: string;
  intake_months: string;
  short_summary_en: string;
  short_summary_bn: string;
  requirements: string[];
  faqs: CountryFaq[];
  cover_image_url: string;
  featured: boolean;
  status: 'Active' | 'Draft';
  updated_at: string;
}

export interface Lead {
  lead_id: string;
  created_at: string;
  full_name: string;
  phone: string;
  email: string;
  passport_no: string;
  target_country: string;
  visa_category: string;
  education_or_profile: string;
  source: string;
  stage: CrmStage;
  assigned_to: string;
  next_followup_date: string;
  notes: string;
  updated_at: string;
}

export interface StudentDocument {
  doc_id: string;
  title: string;
  file_name: string;
  url: string;
  uploaded_at: string;
  uploaded_by: string;
}

export interface StudentFile {
  student_id: string;
  lead_id: string;
  full_name: string;
  phone: string;
  email: string;
  passport_no: string;
  target_country: string;
  university_or_employer: string;
  visa_type: string;
  current_stage: CrmStage;
  status_note_public: string;
  drive_folder_id: string;
  drive_folder_url: string;
  documents: StudentDocument[];
  counselor_email: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentRecord {
  receipt_no: string;
  payment_date: string;
  student_id: string;
  student_name: string;
  phone: string;
  purpose: string;
  amount_bdt: number;
  payment_method: PaymentMethod;
  transaction_id: string;
  sender_account_or_bank: string;
  slip_drive_url: string;
  verified_by: string;
  status: 'Verified' | 'Pending Verification';
  notes: string;
  created_at: string;
}

export interface NoticeItem {
  notice_id: string;
  title_en: string;
  title_bn: string;
  category: string;
  publish_date: string;
  summary_en: string;
  summary_bn: string;
  attachment_drive_url: string;
  is_pinned: boolean;
  status: 'Published' | 'Archived';
}

export interface BlogPost {
  slug: string;
  title_en: string;
  title_bn: string;
  category: string;
  country_slug: string;
  excerpt_en: string;
  excerpt_bn: string;
  content_en: string;
  content_bn: string;
  cover_image_url: string;
  author_name: string;
  published_at: string;
  status: 'Published' | 'Draft';
}

export interface EmployeeTask {
  task_id: string;
  title: string;
  due_date: string;
  status: 'Open' | 'Done';
}

export interface Employee {
  employee_id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'Super Admin' | 'Senior Counsellor' | 'Accounts' | 'Marketing' | 'File Processor';
  pin_hash: string;
  department: string;
  assigned_tasks: EmployeeTask[];
  doc_folder_url: string;
  status: 'Active' | 'Inactive';
  joined_at: string;
}

export interface AttendanceLog {
  log_id: string;
  date: string;
  employee_id: string;
  employee_name: string;
  email: string;
  check_in_time: string;
  check_out_time: string;
  status: 'Present' | 'Late' | 'Leave';
  note: string;
}

export interface MarketingPost {
  post_id: string;
  scheduled_date: string;
  platform: 'Facebook' | 'YouTube' | 'Instagram' | 'TikTok' | 'LinkedIn';
  country_focus: string;
  title: string;
  caption_brief: string;
  asset_drive_url: string;
  assigned_to: string;
  status: 'Planned' | 'In Design' | 'Scheduled' | 'Published';
  published_link: string;
}

export interface SuccessStory {
  id: string;
  applicant_name: string;
  country_name_en: string;
  country_name_bn: string;
  visa_type: string;
  approval_days: string;
  institution: string;
  quote_en: string;
  quote_bn: string;
  grant_month: string;
}

export interface AutomationLog {
  id: string;
  event: 'lead.created' | 'visa.approved' | 'attendance.missing' | 'webhook.test';
  channel: string;
  recipient: string;
  summary: string;
  created_at: string;
}

export interface PublicTrackingResult {
  reference_id: string;
  applicant_masked: string;
  target_country: string;
  visa_type: string;
  institution_or_track: string;
  current_stage: CrmStage;
  status_note_public: string;
  updated_at: string;
}
