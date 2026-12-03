import { inferVisaCategoryFromLabel } from './visaPrograms';
import type { CountryVisaProgram, CrmStage, Language, VisaCategoryKey } from './types';

export interface VisaFieldConfig {
  category: VisaCategoryKey;
  processingLabelEn: string;
  processingLabelBn: string;
  processingPlaceholderEn: string;
  processingPlaceholderBn: string;
  feeLabelEn: string;
  feeLabelBn: string;
  feePlaceholderEn: string;
  feePlaceholderBn: string;
  scheduleLabelEn: string;
  scheduleLabelBn: string;
  schedulePlaceholderEn: string;
  schedulePlaceholderBn: string;
  cardSecondMetricEn: string;
  cardSecondMetricBn: string;
  eligibilityLabelEn: string;
  eligibilityLabelBn: string;
  eligibilityPlaceholderEn: string;
  eligibilityPlaceholderBn: string;
  summaryLabelEn: string;
  summaryLabelBn: string;
  summaryPlaceholderEn: string;
  summaryPlaceholderBn: string;
  applyProfileLabelEn: string;
  applyProfileLabelBn: string;
  applyProfilePlaceholderEn: string;
  applyProfilePlaceholderBn: string;
  applyNotesLabelEn: string;
  applyNotesLabelBn: string;
  applyNotesPlaceholderEn: string;
  applyNotesPlaceholderBn: string;
}

const VISA_FIELD_CONFIGS: Record<VisaCategoryKey, VisaFieldConfig> = {
  student: {
    category: 'student',
    processingLabelEn: 'Processing Time',
    processingLabelBn: 'প্রসেসিং সময়',
    processingPlaceholderEn: 'e.g., 4–8 Weeks',
    processingPlaceholderBn: 'যেমন: ৪–৮ সপ্তাহ',
    feeLabelEn: 'Tuition & Fee Range',
    feeLabelBn: 'টিউশন ও সম্ভাব্য খরচ',
    feePlaceholderEn: 'e.g., EUR 0–3,000 / year',
    feePlaceholderBn: 'যেমন: EUR 0–3,000 / বছর',
    scheduleLabelEn: 'Available Intakes',
    scheduleLabelBn: 'ভর্তি ইনটেক',
    schedulePlaceholderEn: 'e.g., Jan / May / Sep',
    schedulePlaceholderBn: 'যেমন: জানুয়ারি / মে / সেপ্টেম্বর',
    cardSecondMetricEn: 'Intakes',
    cardSecondMetricBn: 'ইনটেক',
    eligibilityLabelEn: 'Academic & Language Criteria',
    eligibilityLabelBn: 'শিক্ষাগত ও ভাষার শর্ত',
    eligibilityPlaceholderEn: 'e.g., Min HSC/Bachelor, GPA 3.5+, IELTS 6.0+',
    eligibilityPlaceholderBn: 'যেমন: ন্যূনতম এইচএসসি/অনার্স, জিপিএ ৩.৫+, IELTS ৬.০+',
    summaryLabelEn: 'Study Program Highlights & Notes',
    summaryLabelBn: 'স্টাডি প্রোগ্রামের সুবিধা ও নোট',
    summaryPlaceholderEn: 'Post-study work rights, part-time work hours, scholarship notes...',
    summaryPlaceholderBn: 'পার্ট-টাইম কাজের সুযোগ, স্কলারশিপ ও পোস্ট-স্টাডি ওয়ার্ক নোট...',
    applyProfileLabelEn: 'Academic Qualification & Language Score *',
    applyProfileLabelBn: 'শিক্ষাগত যোগ্যতা ও ভাষা স্কোর *',
    applyProfilePlaceholderEn: 'e.g., BSc CGPA 3.45 (2024), IELTS 6.5 / MOI',
    applyProfilePlaceholderBn: 'যেমন: অনার্স সিজিপিএ ৩.৪৫ (২০২৪), IELTS ৬.৫ বা MOI',
    applyNotesLabelEn: 'Preferred Intake & Questions (optional)',
    applyNotesLabelBn: 'পছন্দের ইনটেক বা প্রশ্ন (ঐচ্ছিক)',
    applyNotesPlaceholderEn: 'Share target intake (Sep/Jan), subject choice, or scholarship query...',
    applyNotesPlaceholderBn: 'পছন্দের ইনটেক (সেপ্টেম্বর/জানুয়ারি), বিষয় বা স্কলারশিপ প্রশ্ন লিখুন...',
  },
  work: {
    category: 'work',
    processingLabelEn: 'Permit & Visa Timeline',
    processingLabelBn: 'ওয়ার্ক পারমিট ও ভিসা সময়',
    processingPlaceholderEn: 'e.g., 6–12 Weeks',
    processingPlaceholderBn: 'যেমন: ৬–১২ সপ্তাহ',
    feeLabelEn: 'Processing Cost / Package',
    feeLabelBn: 'প্রসেসিং খরচ / প্যাকেজ',
    feePlaceholderEn: 'e.g., BDT 4.5–6.5 Lakh (Stage-wise)',
    feePlaceholderBn: 'যেমন: ৪.৫–৬.৫ লক্ষ টাকা (ধাপে ধাপে)',
    scheduleLabelEn: 'Recruitment Cycle / Quota',
    scheduleLabelBn: 'নিয়োগের সময় / কোটা',
    schedulePlaceholderEn: 'e.g., Year-round / Employer Quota Open',
    schedulePlaceholderBn: 'যেমন: সারা বছর / এমপ্লয়ার কোটা চালু',
    cardSecondMetricEn: 'Salary / Contract',
    cardSecondMetricBn: 'বেতন / কন্ট্রাক্ট',
    eligibilityLabelEn: 'Skill, Age & Medical Criteria',
    eligibilityLabelBn: 'দক্ষতা, বয়স ও মেডিকেল শর্ত',
    eligibilityPlaceholderEn: 'e.g., Age 21–42, Medically Fit, Police Clearance & Basic Skill',
    eligibilityPlaceholderBn: 'যেমন: বয়স ২১–৪২, মেডিকেল ফিট, পুলিশ ক্লিয়ারেন্স ও কাজের অভিজ্ঞতা',
    summaryLabelEn: 'Work Permit Benefits & Duty Notes',
    summaryLabelBn: 'কাজের সুবিধা, ডিউটি ও শর্তাবলি',
    summaryPlaceholderEn: 'Duty hours, overtime policy, medical insurance, TRC / renewal options...',
    summaryPlaceholderBn: 'ডিউটি সময়, ওভারটাইম, মেডিকেল ইন্স্যুরেন্স ও টিআরসি/নবায়ন সুবিধা...',
    applyProfileLabelEn: 'Work Experience, Trade / Skill & Age *',
    applyProfileLabelBn: 'কাজের অভিজ্ঞতা, দক্ষতা ও বয়স *',
    applyProfilePlaceholderEn: 'e.g., Age 28, 3 yrs Warehouse / Welding / Hospitality experience',
    applyProfilePlaceholderBn: 'যেমন: বয়স ২৮, ৩ বছর ওয়্যারহাউস / ওয়েল্ডিং / হোটেল কাজের অভিজ্ঞতা',
    applyNotesLabelEn: 'Preferred Job Role, Medical Status or Questions (optional)',
    applyNotesLabelBn: 'পছন্দের কাজের ধরন, মেডিকেল অবস্থা বা প্রশ্ন (ঐচ্ছিক)',
    applyNotesPlaceholderEn: 'Share desired job sector, medical/PCC readiness, or salary expectation...',
    applyNotesPlaceholderBn: 'পছন্দের কাজের ধরন, মেডিকেল বা পুলিশ ক্লিয়ারেন্স অবস্থা ও প্রশ্ন লিখুন...',
  },
  tourist: {
    category: 'tourist',
    processingLabelEn: 'Embassy Processing Time',
    processingLabelBn: 'অ্যাম্বাসি প্রসেসিং সময়',
    processingPlaceholderEn: 'e.g., 10–21 Working Days',
    processingPlaceholderBn: 'যেমন: ১০–২১ কর্মদিবস',
    feeLabelEn: 'Embassy & VFS Fee Range',
    feeLabelBn: 'অ্যাম্বাসি ও VFS ফি',
    feePlaceholderEn: 'e.g., EUR 90 Embassy + VFS Service Fee',
    feePlaceholderBn: 'যেমন: অ্যাম্বাসি ফি + VFS চার্জ',
    scheduleLabelEn: 'Visa Validity & Max Stay',
    scheduleLabelBn: 'ভিসার মেয়াদ ও অবস্থানকাল',
    schedulePlaceholderEn: 'e.g., 30–90 Days Single / Multiple Entry',
    schedulePlaceholderBn: 'যেমন: ৩০–৯০ দিন সিঙ্গেল / মাল্টিপল এন্ট্রি',
    cardSecondMetricEn: 'Validity',
    cardSecondMetricBn: 'ভিসা মেয়াদ',
    eligibilityLabelEn: 'Applicant & Financial Ties',
    eligibilityLabelBn: 'আবেদনকারীর পেশা ও আর্থিক শর্ত',
    eligibilityPlaceholderEn: 'e.g., Job NOC or Trade License + 6-Month Bank Statement',
    eligibilityPlaceholderBn: 'যেমন: চাকরির NOC বা ট্রেড লাইসেন্স + ৬ মাসের ব্যাংক স্টেটমেন্ট',
    summaryLabelEn: 'Travel & Filing Overview',
    summaryLabelBn: 'ভ্রমণ ও ফাইলিং বিবরণ',
    summaryPlaceholderEn: 'Biometrics appointment, hotel/flight itinerary support, interview prep...',
    summaryPlaceholderBn: 'বায়োমেট্রিক্স স্লট, হোটেল-টিকিট আইটিনারারি ও ডকুমেন্ট প্রস্তুতি...',
    applyProfileLabelEn: 'Current Occupation & Travel History *',
    applyProfileLabelBn: 'বর্তমান পেশা ও ভ্রমণ ইতিহাস *',
    applyProfilePlaceholderEn: 'e.g., Private Job / Business Owner, visited Thailand & Malaysia',
    applyProfilePlaceholderBn: 'যেমন: চাকরিজীবী / ব্যবসায়ী, আগে থাইল্যান্ড ও মালয়েশিয়া ভ্রমণ করেছি',
    applyNotesLabelEn: 'Planned Travel Month & Duration (optional)',
    applyNotesLabelBn: 'সম্ভাব্য ভ্রমণের মাস ও সময়কাল (ঐচ্ছিক)',
    applyNotesPlaceholderEn: 'Share tentative travel dates, solo/family travel, or any specific query...',
    applyNotesPlaceholderBn: 'কবে ভ্রমণ করতে চান, একা নাকি সপরিবারে—বিস্তারিত লিখুন...',
  },
  business: {
    category: 'business',
    processingLabelEn: 'Processing Timeline',
    processingLabelBn: 'প্রসেসিং সময়',
    processingPlaceholderEn: 'e.g., 2–4 Weeks',
    processingPlaceholderBn: 'যেমন: ২–৪ সপ্তাহ',
    feeLabelEn: 'Embassy & Filing Fee',
    feeLabelBn: 'অ্যাম্বাসি ও ফাইলিং খরচ',
    feePlaceholderEn: 'e.g., Embassy Visa + Chamber / Legalization Fee',
    feePlaceholderBn: 'যেমন: অ্যাম্বাসি ফি ও ডকুমেন্ট ফাইলিং চার্জ',
    scheduleLabelEn: 'Validity & Entry Type',
    scheduleLabelBn: 'মেয়াদ ও এন্ট্রি ধরন',
    schedulePlaceholderEn: 'e.g., 90 Days – 1 Year Multiple Entry',
    schedulePlaceholderBn: 'যেমন: ৯০ দিন – ১ বছর মাল্টিপল এন্ট্রি',
    cardSecondMetricEn: 'Validity',
    cardSecondMetricBn: 'মেয়াদ ও এন্ট্রি',
    eligibilityLabelEn: 'Business & Invitation Criteria',
    eligibilityLabelBn: 'ব্যবসা ও ইনভাইটেশন শর্ত',
    eligibilityPlaceholderEn: 'e.g., Trade License, TIN, Company Bank Statement & Host Invitation',
    eligibilityPlaceholderBn: 'যেমন: ট্রেড লাইসেন্স, TIN, কোম্পানি ব্যাংক স্টেটমেন্ট ও ইনভাইটেশন লেটার',
    summaryLabelEn: 'Business Visa Notes & Support',
    summaryLabelBn: 'বিজনেস ভিসার নোট ও সহায়তা',
    summaryPlaceholderEn: 'Trade fair / B2B meeting documentation, chamber support, fast-track filing...',
    summaryPlaceholderBn: 'ট্রেড ফেয়ার, B2B মিটিং ইনভাইটেশন ও দ্রুত ফাইলিং সহায়তা...',
    applyProfileLabelEn: 'Business / Company Role & Trade Profile *',
    applyProfileLabelBn: 'ব্যবসা / প্রতিষ্ঠানের পদবি ও পরিচিতি *',
    applyProfilePlaceholderEn: 'e.g., Managing Director, Garments Export (Trade License & TIN active)',
    applyProfilePlaceholderBn: 'যেমন: স্বত্বাধিকারী / ডিরেক্টর, আমদানি-রপ্তানি ব্যবসা (ট্রেড লাইসেন্স আছে)',
    applyNotesLabelEn: 'Meeting Purpose, Invitation Status or Dates (optional)',
    applyNotesLabelBn: 'ব্যবসায়িক উদ্দেশ্য, ইনভাইটেশন বা তারিখ (ঐচ্ছিক)',
    applyNotesPlaceholderEn: 'Mention whether you already have a host invitation or trade fair schedule...',
    applyNotesPlaceholderBn: 'হোস্ট কোম্পানির ইনভাইটেশন আছে কিনা এবং সম্ভাব্য ভ্রমণের তারিখ লিখুন...',
  },
  family: {
    category: 'family',
    processingLabelEn: 'Processing Timeline',
    processingLabelBn: 'প্রসেসিং সময়',
    processingPlaceholderEn: 'e.g., 3–9 Months',
    processingPlaceholderBn: 'যেমন: ৩–৯ মাস',
    feeLabelEn: 'Sponsorship & Embassy Fee',
    feeLabelBn: 'স্পন্সরশিপ ও অ্যাম্বাসি ফি',
    feePlaceholderEn: 'e.g., Embassy Filing, Legalization & Translation Fees',
    feePlaceholderBn: 'যেমন: অ্যাম্বাসি ফি, সত্যায়ন ও অনুবাদ খরচ',
    scheduleLabelEn: 'Residency / Permit Duration',
    scheduleLabelBn: 'রেসিডেন্সি / পারমিট মেয়াদ',
    schedulePlaceholderEn: 'e.g., Linked to Sponsor Permit / PR Track',
    schedulePlaceholderBn: 'যেমন: স্পন্সরের মেয়াদ অনুযায়ী / পিআর ট্র্যাক',
    cardSecondMetricEn: 'Permit / Stay',
    cardSecondMetricBn: 'পারমিট মেয়াদ',
    eligibilityLabelEn: 'Sponsor & Relationship Criteria',
    eligibilityLabelBn: 'স্পন্সর ও সম্পর্কের শর্তাবলি',
    eligibilityPlaceholderEn: 'e.g., Valid Sponsor Residency, Marriage/Birth Legalization & Housing',
    eligibilityPlaceholderBn: 'যেমন: স্পন্সরের বৈধ রেসিডেন্সি, সত্যায়িত নিকাহনামা/জন্ম সনদ ও আয় প্রমাণ',
    summaryLabelEn: 'Family Reunion Notes & Legalization',
    summaryLabelBn: 'ফ্যামিলি ভিসার বিবরণ ও সত্যায়ন নোট',
    summaryPlaceholderEn: 'MOFA/Embassy marriage legalization, dependent work rights, schooling...',
    summaryPlaceholderBn: 'পররাষ্ট্র মন্ত্রণালয় সত্যায়ন, ডিপেন্ডেন্ট কাজের অনুমতি ও ফাইলিং গাইড...',
    applyProfileLabelEn: 'Relationship & Sponsor Country Status *',
    applyProfileLabelBn: 'সম্পর্ক ও স্পন্সরের বর্তমান স্ট্যাটাস *',
    applyProfilePlaceholderEn: 'e.g., Spouse of Work Permit / Student / PR holder in Germany',
    applyProfilePlaceholderBn: 'যেমন: স্পাউস / সন্তান — স্পন্সর বর্তমানে বিদেশে ওয়ার্ক পারমিট বা স্টুডেন্ট ভিসায় আছেন',
    applyNotesLabelEn: 'Sponsor Details & Legalization Questions (optional)',
    applyNotesLabelBn: 'স্পন্সরের তথ্য বা সত্যায়ন সংক্রান্ত প্রশ্ন (ঐচ্ছিক)',
    applyNotesPlaceholderEn: 'Share sponsor permit type, marriage registration status, or timeline...',
    applyNotesPlaceholderBn: 'স্পন্সরের ভিসার ধরন, ম্যারিজ সার্টিফিকেট সত্যায়ন বা অন্যান্য প্রশ্ন লিখুন...',
  },
  custom: {
    category: 'custom',
    processingLabelEn: 'Processing Time',
    processingLabelBn: 'প্রসেসিং সময়',
    processingPlaceholderEn: 'e.g., 4–8 Weeks',
    processingPlaceholderBn: 'যেমন: ৪–৮ সপ্তাহ',
    feeLabelEn: 'Estimated Cost / Fee Range',
    feeLabelBn: 'সম্ভাব্য খরচ / ফি',
    feePlaceholderEn: 'e.g., Embassy & Processing Fees',
    feePlaceholderBn: 'যেমন: অ্যাম্বাসি ও প্রসেসিং ফি',
    scheduleLabelEn: 'Validity / Filing Window',
    scheduleLabelBn: 'মেয়াদ / আবেদনের সময়',
    schedulePlaceholderEn: 'e.g., Year-round / 1-Year Permit',
    schedulePlaceholderBn: 'যেমন: সারা বছর / ১ বছরের পারমিট',
    cardSecondMetricEn: 'Validity',
    cardSecondMetricBn: 'মেয়াদ / সময়',
    eligibilityLabelEn: 'Core Eligibility Criteria',
    eligibilityLabelBn: 'মূল যোগ্যতার শর্তাবলি',
    eligibilityPlaceholderEn: 'Key age, qualification, or financial requirements...',
    eligibilityPlaceholderBn: 'প্রয়োজনীয় বয়স, যোগ্যতা বা আর্থিক শর্তাবলি...',
    summaryLabelEn: 'Visa Overview & Notes',
    summaryLabelBn: 'ভিসার সংক্ষিপ্ত বিবরণ ও নোট',
    summaryPlaceholderEn: 'Specific benefits, work/stay rights, and important embassy notes...',
    summaryPlaceholderBn: 'এই ভিসার বিশেষ সুবিধা ও গুরুত্বপূর্ণ নোট...',
    applyProfileLabelEn: 'Current Qualification / Background *',
    applyProfileLabelBn: 'বর্তমান যোগ্যতা / অভিজ্ঞতা *',
    applyProfilePlaceholderEn: 'Briefly describe your education, work experience, or travel background',
    applyProfilePlaceholderBn: 'আপনার শিক্ষাগত যোগ্যতা, কাজের অভিজ্ঞতা বা বর্তমান পেশা সংক্ষেপে লিখুন',
    applyNotesLabelEn: 'Timeline & Questions (optional)',
    applyNotesLabelBn: 'সম্ভাব্য সময় ও প্রশ্ন (ঐচ্ছিক)',
    applyNotesPlaceholderEn: 'Share your preferred timeline or any specific question...',
    applyNotesPlaceholderBn: 'কবে যেতে চান বা বিশেষ কোনো প্রশ্ন থাকলে লিখুন...',
  },
};

export function getVisaFieldConfig(category: VisaCategoryKey): VisaFieldConfig {
  return VISA_FIELD_CONFIGS[category] || VISA_FIELD_CONFIGS.custom;
}

export function getVisaFieldConfigByLabel(visaLabel?: string): VisaFieldConfig {
  const category = inferVisaCategoryFromLabel(visaLabel || '');
  return getVisaFieldConfig(category);
}

/**
 * Curated, realistic document checklist templates per visa category
 * for 1-click non-destructive insertion in CountryBuilderModal.
 */
const VISA_CHECKLIST_TEMPLATES: Record<VisaCategoryKey, string[]> = {
  student: [
    'Valid e-Passport (minimum 18 months remaining validity)',
    'All Academic Transcripts & Certificates (SSC, HSC, Bachelor/Master)',
    'English / Language Proficiency Score (IELTS / TOPIK / JLPT / MOI)',
    'Statement of Purpose (SOP) & Academic CV',
    'Two Academic / Professional Recommendation Letters',
    'Sponsor Bank Solvency Certificate & 6-Month Bank Statement',
    'Birth Certificate (English) & Passport-Size White Background Photos',
  ],
  work: [
    'Valid e-Passport (minimum 18–24 months validity)',
    'Updated Work CV & Skill / Experience Certificates',
    'Police Clearance Certificate (PCC) — Valid & QR Verified',
    'Medical Fitness Report (GAMCA / Embassy Approved Clinic)',
    'NID Copy & Recent Passport-Size Photos (White Background)',
    'Employer Job Offer / Work Permit / Calling Approval Copy',
    'Trade Test Video or Technical Training Certificate (if applicable)',
  ],
  tourist: [
    'Valid e-Passport (minimum 6+ months validity) & Previous Passports',
    'Job NOC & Salary Pay Slips OR Updated Trade License & TIN',
    'Personal Bank Statement (Last 6 Months) & Bank Solvency Certificate',
    'NID / Birth Certificate & Marriage Certificate (if travelling with family)',
    'Confirmed Hotel Booking & Return Flight Itinerary',
    'Day-by-Day Travel Plan & Travel Health Insurance',
    'Recent Embassy-Spec Passport Photographs',
  ],
  business: [
    'Valid e-Passport (minimum 6+ months validity)',
    'Official Business Invitation Letter from Host Company / Trade Fair',
    'Company Trade License (Notarized English) & Memorandum / Incorporation',
    'TIN Certificate, Tax Return Acknowledgement & Company Pad Forwarding',
    'Company & Personal Bank Statements (Last 6 Months) with Solvency',
    'Confirmed Flight Itinerary, Hotel Reservation & Travel Insurance',
  ],
  family: [
    'Valid e-Passport of Applicant & Copy of Sponsor Passport / Residence Permit',
    'Legalized Marriage Certificate (MOFA & Embassy Attested) or Birth Certificate',
    'Sponsor Employment Contract, Payslips & Tax / Income Proof',
    'Sponsor Accommodation / Tenancy Agreement Proof',
    'Formal Sponsorship & Invitation Letter from Sponsor',
    'Police Clearance Certificate (if required) & Passport-Size Photos',
  ],
  custom: [
    'Valid e-Passport (minimum 12+ months remaining validity)',
    'National ID (NID) & English Birth Certificate',
    'Updated CV & Supporting Qualification / Experience Certificates',
    'Financial / Bank Statement Proof (if required)',
    'Recent Passport-Size Photographs (White Background)',
  ],
};

export function getVisaChecklistTemplate(category: VisaCategoryKey): string[] {
  return [...(VISA_CHECKLIST_TEMPLATES[category] || VISA_CHECKLIST_TEMPLATES.custom)];
}

/**
 * Merges a visa category's suggested checklist items into existing requirements
 * without deleting or duplicating any items already typed by the admin.
 */
export function mergeChecklistTemplate(
  existing: string[],
  category: VisaCategoryKey
): { merged: string[]; addedCount: number } {
  const seen = new Set(existing.map((item) => item.trim().toLowerCase()).filter(Boolean));
  const merged = [...existing];
  let addedCount = 0;

  for (const item of getVisaChecklistTemplate(category)) {
    const key = item.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
      addedCount += 1;
    }
  }
  return { merged, addedCount };
}

/**
 * Extracts only populated Work Visa package highlights so public pages
 * never render blank boxes.
 */
export interface WorkVisaHighlightItem {
  key: 'salary_range' | 'contract_duration' | 'age_and_job_roles' | 'accommodation_and_food';
  label: string;
  value: string;
}

export function getWorkVisaHighlights(
  visa: CountryVisaProgram | undefined | null,
  lang: Language = 'en'
): WorkVisaHighlightItem[] {
  if (!visa) return [];
  const bn = lang === 'bn';
  const items: WorkVisaHighlightItem[] = [];

  if (visa.salary_range?.trim()) {
    items.push({
      key: 'salary_range',
      label: bn ? 'মাসিক বেতন রেঞ্জ' : 'Monthly Salary Range',
      value: visa.salary_range.trim(),
    });
  }
  if (visa.contract_duration?.trim()) {
    items.push({
      key: 'contract_duration',
      label: bn ? 'কন্ট্রাক্ট মেয়াদ ও নবায়ন' : 'Contract & Renewal',
      value: visa.contract_duration.trim(),
    });
  }
  if (visa.age_and_job_roles?.trim()) {
    items.push({
      key: 'age_and_job_roles',
      label: bn ? 'বয়সসীমা ও কাজের ধরন' : 'Age Limit & Job Roles',
      value: visa.age_and_job_roles.trim(),
    });
  }
  if (visa.accommodation_and_food?.trim()) {
    items.push({
      key: 'accommodation_and_food',
      label: bn ? 'থাকা ও খাওয়ার সুবিধা' : 'Accommodation & Food',
      value: visa.accommodation_and_food.trim(),
    });
  }
  return items;
}

/**
 * Resolves the 2nd summary metric on a Home country card based on the active visa track
 * so Work Visa countries show Salary / Contract instead of "Intakes: —".
 */
export function resolveCountryCardSecondMetric(
  visa: CountryVisaProgram | undefined | null,
  fallbackIntake: string,
  lang: Language = 'en'
): { label: string; value: string } {
  const category = visa?.category || 'student';
  const cfg = getVisaFieldConfig(category);

  if (category === 'work') {
    const workVal =
      visa?.salary_range?.trim() ||
      visa?.contract_duration?.trim() ||
      visa?.intake_or_validity?.trim() ||
      fallbackIntake?.trim() ||
      '—';
    const label = visa?.salary_range?.trim()
      ? lang === 'bn'
        ? 'মাসিক বেতন'
        : 'Salary'
      : visa?.contract_duration?.trim()
      ? lang === 'bn'
        ? 'কন্ট্রাক্ট মেয়াদ'
        : 'Contract'
      : lang === 'bn'
      ? cfg.cardSecondMetricBn
      : cfg.cardSecondMetricEn;
    return { label, value: workVal };
  }

  return {
    label: lang === 'bn' ? cfg.cardSecondMetricBn : cfg.cardSecondMetricEn,
    value: visa?.intake_or_validity?.trim() || fallbackIntake?.trim() || '—',
  };
}

/**
 * Dynamic Applicant Role Resolver (Student / Worker / Client)
 * based on visa category so Admin panels, 360° Drawer, and Receipts never
 * mislabel Work or Tourist clients as "Student".
 */
export interface ApplicantRoleMeta {
  category: VisaCategoryKey;
  roleEn: string;
  roleBn: string;
  fileTitleEn: string;
  fileTitleBn: string;
  orgLabelEn: string;
  orgLabelBn: string;
  orgPlaceholderEn: string;
  orgPlaceholderBn: string;
}

export function resolveApplicantRole(visaType?: string): ApplicantRoleMeta {
  const category = inferVisaCategoryFromLabel(visaType || '');
  if (category === 'student') {
    return {
      category,
      roleEn: 'Student',
      roleBn: 'শিক্ষার্থী',
      fileTitleEn: 'Student File',
      fileTitleBn: 'শিক্ষার্থী ফাইল',
      orgLabelEn: 'University / Institution',
      orgLabelBn: 'বিশ্ববিদ্যালয় / শিক্ষাপ্রতিষ্ঠান',
      orgPlaceholderEn: 'Target University / College',
      orgPlaceholderBn: 'পছন্দের বিশ্ববিদ্যালয় / কলেজ',
    };
  }
  if (category === 'work') {
    return {
      category,
      roleEn: 'Worker',
      roleBn: 'কর্মী',
      fileTitleEn: 'Worker File',
      fileTitleBn: 'কর্মী ফাইল',
      orgLabelEn: 'Employer / Recruiting Company',
      orgLabelBn: 'নিয়োগকর্তা / কোম্পানি',
      orgPlaceholderEn: 'Hiring Company / Sector',
      orgPlaceholderBn: 'নিয়োগকারী কোম্পানি / কাজের সেক্টর',
    };
  }
  return {
    category,
    roleEn: 'Client',
    roleBn: 'ক্লায়েন্ট',
    fileTitleEn: 'Client File',
    fileTitleBn: 'ক্লায়েন্ট ফাইল',
    orgLabelEn:
      category === 'business'
        ? 'Company / Host Organization'
        : category === 'family'
        ? 'Sponsor Name / Relationship'
        : 'Travel Purpose / Host',
    orgLabelBn:
      category === 'business'
        ? 'কোম্পানি / হোস্ট প্রতিষ্ঠান'
        : category === 'family'
        ? 'স্পন্সরের নাম ও সম্পর্ক'
        : 'ভ্রমণের উদ্দেশ্য / হোস্ট',
    orgPlaceholderEn:
      category === 'business'
        ? 'Host Company / Trade Fair'
        : category === 'family'
        ? 'Sponsor Name & Residency'
        : 'Destination City / Travel Purpose',
    orgPlaceholderBn:
      category === 'business'
        ? 'হোস্ট কোম্পানি বা ট্রেড ফেয়ার'
        : category === 'family'
        ? 'স্পন্সরের নাম ও অবস্থান'
        : 'ভ্রমণের শহর বা উদ্দেশ্য',
  };
}

/**
 * Progressive 9-step happy-path pipeline (excludes 'Visa Rejected' so
 * 'Flown' never ticks 'Visa Rejected' as completed!).
 */
export const HAPPY_PATH_STAGES: readonly CrmStage[] = [
  'New Lead',
  'Called',
  'Counselling Done',
  'Documents Collected',
  'File Submitted',
  'Offer Letter',
  'Visa Applied',
  'Visa Approved',
  'Flown',
] as const;

interface StageCopy {
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
}

function getStepSixCopy(category: VisaCategoryKey): StageCopy {
  switch (category) {
    case 'work':
      return {
        labelEn: 'Work Permit / Calling',
        labelBn: 'ওয়ার্ক পারমিট / কলিং',
        descEn: 'Employer work permit, calling paper, or ministry labor approval issued.',
        descBn: 'নিয়োগকর্তার ওয়ার্ক পারমিট, কলিং পেপার বা শ্রম মন্ত্রণালয়ের অনুমোদন সম্পন্ন।',
      };
    case 'tourist':
      return {
        labelEn: 'Embassy Slot & Itinerary',
        labelBn: 'অ্যাম্বাসি স্লট ও প্ল্যান',
        descEn: 'Biometrics appointment booked and verified travel itinerary & cover letter prepared.',
        descBn: 'বায়োমেট্রিক্স অ্যাপয়েন্টমেন্ট এবং ভ্রমণ পরিকল্পনা ও ডসিয়ার প্রস্তুত।',
      };
    case 'business':
      return {
        labelEn: 'Business Invitation',
        labelBn: 'বিজনেস ইনভাইটেশন',
        descEn: 'Host company invitation letter and chamber/corporate dossier verified.',
        descBn: 'হোস্ট কোম্পানির ইনভাইটেশন লেটার ও কর্পোরেট ডকুমেন্ট যাচাই সম্পন্ন।',
      };
    case 'family':
      return {
        labelEn: 'Sponsor Approval',
        labelBn: 'স্পন্সরশিপ অনুমোদন',
        descEn: 'Sponsor residency, relationship legalization, and municipal approval verified.',
        descBn: 'স্পন্সরের রেসিডেন্সি, সম্পর্ক সত্যায়ন ও প্রাথমিক অনুমোদন নিশ্চিত হয়েছে।',
      };
    case 'custom':
      return {
        labelEn: 'Pre-Visa Approval',
        labelBn: 'প্রাথমিক অনুমোদন',
        descEn: 'Primary institutional, host, or authority pre-approval issued for embassy filing.',
        descBn: 'দূতাবাস ফাইলিংয়ের জন্য প্রাথমিক প্রাতিষ্ঠানিক অনুমোদন সম্পন্ন হয়েছে।',
      };
    default:
      return {
        labelEn: 'Offer Letter',
        labelBn: 'অফার লেটার ও ভর্তি',
        descEn: 'University admission offer letter / COE / CAS issued and verified.',
        descBn: 'বিশ্ববিদ্যালয়ের অফার লেটার বা ভর্তি নিশ্চিতকরণ পত্র পাওয়া গেছে।',
      };
  }
}

function getStageCopy(stage: CrmStage, category: VisaCategoryKey): StageCopy {
  if (stage === 'Offer Letter') {
    return getStepSixCopy(category);
  }
  switch (stage) {
    case 'New Lead':
      return {
        labelEn: 'Application Logged',
        labelBn: 'আবেদন গৃহীত',
        descEn: 'Your profile has been logged with Wasia World for initial review.',
        descBn: 'আপনার প্রাথমিক আবেদন Wasia World সিস্টেমে নথিভুক্ত হয়েছে।',
      };
    case 'Called':
      return {
        labelEn: 'Initial Screening Call',
        labelBn: 'প্রাথমিক যোগাযোগ',
        descEn: 'Our advisory desk has contacted you to confirm your target visa profile.',
        descBn: 'আমাদের কাউন্সেলর আপনার সাথে প্রাথমিক ফোনে কথা বলে তথ্য যাচাই করেছেন।',
      };
    case 'Counselling Done':
      return {
        labelEn: 'Counselling Completed',
        labelBn: 'কাউন্সেলিং সম্পন্ন',
        descEn: 'Eligibility review, fee roadmap, and required checklist have been finalized.',
        descBn: 'যোগ্যতা যাচাই, খরচের স্বচ্ছ রোডম্যাপ ও প্রয়োজনীয় কাগজপত্রের তালিকা চূড়ান্ত হয়েছে।',
      };
    case 'Documents Collected':
      return {
        labelEn: 'Documents Collected',
        labelBn: 'ডকুমেন্ট সংগ্রহ',
        descEn: 'Your passport and supporting documents have been received and audited.',
        descBn: 'আপনার পাসপোর্ট ও প্রয়োজনীয় কাগজপত্র সংগ্রহ ও যাচাই করা হয়েছে।',
      };
    case 'File Submitted':
      return {
        labelEn: 'File Submitted',
        labelBn: 'ফাইল সাবমিট সম্পন্ন',
        descEn:
          category === 'work'
            ? 'Your dossier has been submitted to the employer / recruiting authority.'
            : category === 'student'
            ? 'Your admission dossier has been submitted to the target institution.'
            : 'Your verified application file has been prepared and submitted for processing.',
        descBn:
          category === 'work'
            ? 'আপনার ফাইল নিয়োগকর্তা ও সংশ্লিষ্ট কর্তৃপক্ষের কাছে সাবমিট করা হয়েছে।'
            : category === 'student'
            ? 'আপনার ভর্তির ফাইল সংশ্লিষ্ট বিশ্ববিদ্যালয়ে সাবমিট করা হয়েছে।'
            : 'আপনার যাচাইকৃত ফাইল পরবর্তী প্রসেসিংয়ের জন্য জমা দেওয়া হয়েছে।',
      };
    case 'Visa Applied':
      return {
        labelEn: 'Visa Applied (Embassy)',
        labelBn: 'অ্যাম্বাসিতে ভিসা আবেদন',
        descEn: 'Your passport and visa file have been lodged at the Embassy / VFS center.',
        descBn: 'আপনার পাসপোর্ট ও ফাইল দূতাবাস বা VFS সেন্টারে জমা দেওয়া হয়েছে।',
      };
    case 'Visa Approved':
      return {
        labelEn: 'Visa Approved',
        labelBn: 'ভিসা অনুমোদিত',
        descEn: 'Congratulations! Your visa has been granted and is ready for travel prep.',
        descBn: 'অভিনন্দন! আপনার ভিসা অনুমোদিত হয়েছে এবং ফ্লাইটের প্রস্তুতি চলছে।',
      };
    case 'Visa Rejected':
      return {
        labelEn: 'Visa Decision: Refused',
        labelBn: 'ভিসা সিদ্ধান্ত: অনুমোদিত হয়নি',
        descEn:
          'The embassy did not approve this application. Please consult your counsellor to review the refusal reason and next options (appeal or re-application).',
        descBn:
          'দূতাবাস থেকে এবারের আবেদনটি অনুমোদিত হয়নি। রিফিউজালের কারণ পর্যালোচনা ও পুনঃআবেদনের করণীয় জানতে আপনার কাউন্সেলরের সাথে যোগাযোগ করুন।',
      };
    case 'Flown':
      return {
        labelEn: 'Departed / Flown',
        labelBn: 'ফ্লাইট ও যাত্রা সম্পন্ন',
        descEn: 'Pre-departure briefing completed and applicant has safely departed.',
        descBn: 'প্রি-ডিপার্চার ব্রিফিং শেষ করে আবেদনকারী সফলভাবে যাত্রা সম্পন্ন করেছেন।',
      };
  }
}

export function getStageDisplayLabel(
  stage: CrmStage,
  visaType?: string,
  lang: Language = 'en'
): string {
  const category = inferVisaCategoryFromLabel(visaType || '');
  const copy = getStageCopy(stage, category);
  return lang === 'bn' ? copy.labelBn : copy.labelEn;
}

export interface TrackerStepView {
  stage: CrmStage;
  stepNumber: number;
  label: string;
  description: string;
  status: 'completed' | 'current' | 'upcoming';
}

export interface TrackerPipelineView {
  steps: TrackerStepView[];
  currentStepIndex: number;
  completedCount: number;
  totalSteps: number;
  isRejected: boolean;
  progressPercent: number;
  currentStageLabel: string;
  currentStageDescription: string;
}

export function resolveTrackerPipeline(
  currentStage: CrmStage,
  visaType?: string,
  lang: Language = 'en'
): TrackerPipelineView {
  const category = inferVisaCategoryFromLabel(visaType || '');
  const isRejected = currentStage === 'Visa Rejected';
  const totalSteps = HAPPY_PATH_STAGES.length; // 9 steps

  // If rejected, progress reached through 'Visa Applied' (index 6 -> 7 of 9 steps)
  const appliedIdx = HAPPY_PATH_STAGES.indexOf('Visa Applied');
  const rawIdx = HAPPY_PATH_STAGES.indexOf(currentStage);
  const currentStepIndex = isRejected ? appliedIdx : rawIdx >= 0 ? rawIdx : 0;

  const steps: TrackerStepView[] = HAPPY_PATH_STAGES.map((stage, idx) => {
    const copy = getStageCopy(stage, category);
    let status: TrackerStepView['status'] = 'upcoming';
    if (isRejected) {
      status = idx <= appliedIdx ? 'completed' : 'upcoming';
    } else if (idx < currentStepIndex) {
      status = 'completed';
    } else if (idx === currentStepIndex) {
      status = 'current';
    }
    return {
      stage,
      stepNumber: idx + 1,
      label: lang === 'bn' ? copy.labelBn : copy.labelEn,
      description: lang === 'bn' ? copy.descBn : copy.descEn,
      status,
    };
  });

  const completedCount = currentStepIndex + 1;
  const progressPercent = isRejected
    ? Math.round((completedCount / totalSteps) * 100)
    : Math.round(((currentStepIndex + 1) / totalSteps) * 100);

  const activeCopy = getStageCopy(currentStage, category);

  return {
    steps,
    currentStepIndex,
    completedCount,
    totalSteps,
    isRejected,
    progressPercent,
    currentStageLabel: lang === 'bn' ? activeCopy.labelBn : activeCopy.labelEn,
    currentStageDescription: lang === 'bn' ? activeCopy.descBn : activeCopy.descEn,
  };
}
