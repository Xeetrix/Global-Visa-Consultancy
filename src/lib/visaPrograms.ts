import type {
  CountryFaq,
  CountryProgram,
  CountryVisaProgram,
  PaymentRecord,
  SiteSettings,
  StudentFile,
  VisaCategoryKey,
} from './types';

export interface VisaPresetMeta {
  category: Exclude<VisaCategoryKey, 'custom'>;
  label_en: string;
  label_bn: string;
  default_processing: string;
  default_fee: string;
  default_intake: string;
}

export const VISA_TYPE_PRESETS: readonly VisaPresetMeta[] = [
  {
    category: 'student',
    label_en: 'Student Visa',
    label_bn: 'স্টুডেন্ট ভিসা',
    default_processing: '4–8 Weeks',
    default_fee: 'University Tuition & Embassy Fee',
    default_intake: 'Jan / May / Sep',
  },
  {
    category: 'work',
    label_en: 'Work Visa',
    label_bn: 'ওয়ার্ক ভিসা',
    default_processing: '6–12 Weeks',
    default_fee: 'Work Permit & Embassy Fee',
    default_intake: 'Year-round / Employer Quota',
  },
  {
    category: 'tourist',
    label_en: 'Tourist / Visit Visa',
    label_bn: 'টুরিস্ট / ভিজিট ভিসা',
    default_processing: '2–4 Weeks',
    default_fee: 'Embassy Visa & VFS Fee',
    default_intake: 'Year-round',
  },
  {
    category: 'business',
    label_en: 'Business Visa',
    label_bn: 'বিজনেস ভিসা',
    default_processing: '2–5 Weeks',
    default_fee: 'Embassy & Invitation Filing Fee',
    default_intake: 'Year-round',
  },
  {
    category: 'family',
    label_en: 'Family / Spouse & PR',
    label_bn: 'ফ্যামিলি / স্পাউস ও পিআর',
    default_processing: '3–9 Months',
    default_fee: 'Sponsorship & Residency Fee',
    default_intake: 'Year-round',
  },
] as const;

export function createVisaProgramFromPreset(
  category: Exclude<VisaCategoryKey, 'custom'>
): CountryVisaProgram {
  const preset = VISA_TYPE_PRESETS.find((p) => p.category === category) || VISA_TYPE_PRESETS[0];
  return {
    visa_id: category,
    category,
    label_en: preset.label_en,
    label_bn: preset.label_bn,
    processing_time: preset.default_processing,
    fee_or_tuition: preset.default_fee,
    intake_or_validity: preset.default_intake,
    eligibility_en: '',
    eligibility_bn: '',
    summary_en: '',
    summary_bn: '',
    requirements: [],
    brochure_pdf_url: '',
    faqs: [],
  };
}

export function createCustomVisaProgram(labelEn: string, labelBn?: string): CountryVisaProgram {
  const cleanEn = labelEn.trim() || 'Special Visa';
  const cleanBn = (labelBn || '').trim() || cleanEn;
  const slug = cleanEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'custom';
  return {
    visa_id: `custom-${slug}-${Date.now().toString(36).slice(-4)}`,
    category: 'custom',
    label_en: cleanEn,
    label_bn: cleanBn,
    processing_time: '',
    fee_or_tuition: '',
    intake_or_validity: '',
    eligibility_en: '',
    eligibility_bn: '',
    summary_en: '',
    summary_bn: '',
    requirements: [],
    brochure_pdf_url: '',
    faqs: [],
  };
}

export function inferVisaCategoryFromLabel(label: string): VisaCategoryKey {
  const lower = label.toLowerCase();
  if (lower.includes('student') || lower.includes('study') || lower.includes('d-2') || lower.includes('d-4')) {
    return 'student';
  }
  if (lower.includes('work') || lower.includes('skill') || lower.includes('permit') || lower.includes('e-7') || lower.includes('e-9')) {
    return 'work';
  }
  if (lower.includes('tourist') || lower.includes('visit') || lower.includes('schengen') || lower.includes('travel')) {
    return 'tourist';
  }
  if (lower.includes('business') || lower.includes('investor') || lower.includes('trade')) {
    return 'business';
  }
  if (lower.includes('family') || lower.includes('spouse') || lower.includes('dependent') || lower.includes('pr') || lower.includes('resident')) {
    return 'family';
  }
  return 'custom';
}

export function normalizeVisaProgram(raw: Partial<CountryVisaProgram>, idx = 0): CountryVisaProgram {
  const labelEn = String(raw.label_en || '').trim() || `Visa Track ${idx + 1}`;
  const category: VisaCategoryKey =
    raw.category && ['student', 'work', 'tourist', 'business', 'family', 'custom'].includes(raw.category)
      ? raw.category
      : inferVisaCategoryFromLabel(labelEn);
  const preset = VISA_TYPE_PRESETS.find((p) => p.category === category);
  const labelBn = String(raw.label_bn || '').trim() || preset?.label_bn || labelEn;
  const visaId =
    String(raw.visa_id || '').trim() ||
    (category !== 'custom'
      ? category
      : `custom-${labelEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || idx}`);

  return {
    visa_id: visaId,
    category,
    label_en: labelEn,
    label_bn: labelBn,
    processing_time: String(raw.processing_time || '').trim(),
    fee_or_tuition: String(raw.fee_or_tuition || '').trim(),
    intake_or_validity: String(raw.intake_or_validity || '').trim(),
    eligibility_en: String(raw.eligibility_en || '').trim(),
    eligibility_bn: String(raw.eligibility_bn || '').trim(),
    summary_en: String(raw.summary_en || '').trim(),
    summary_bn: String(raw.summary_bn || '').trim(),
    requirements: Array.isArray(raw.requirements)
      ? raw.requirements.map((r) => String(r || '').trim()).filter(Boolean)
      : [],
    brochure_pdf_url: String(raw.brochure_pdf_url || '').trim(),
    faqs: Array.isArray(raw.faqs)
      ? raw.faqs
          .map((f) => ({
            question_en: String(f?.question_en || '').trim(),
            answer_en: String(f?.answer_en || '').trim(),
            question_bn: String(f?.question_bn || '').trim(),
            answer_bn: String(f?.answer_bn || '').trim(),
          }))
          .filter((f) => f.question_en || f.question_bn)
      : [],
  };
}

/**
 * Resolves a country's active visa programs.
 * Uses structured `visa_programs` when configured; otherwise synthesizes
 * clean programs from legacy `visa_types` + `requirements` so older Google Sheet
 * rows display seamlessly without data migration loss.
 */
export function resolveCountryVisaPrograms(country: CountryProgram): CountryVisaProgram[] {
  if (Array.isArray(country.visa_programs) && country.visa_programs.length > 0) {
    return country.visa_programs.map((v, i) => normalizeVisaProgram(v, i));
  }

  const parts = String(country.visa_types || '')
    .split(/[,/&|]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return [
      {
        ...createVisaProgramFromPreset('student'),
        processing_time: country.processing_time || '',
        fee_or_tuition: country.tuition_or_fee_range || '',
        intake_or_validity: country.intake_months || '',
        summary_en: country.short_summary_en || '',
        summary_bn: country.short_summary_bn || '',
        requirements: Array.isArray(country.requirements) ? country.requirements : [],
        faqs: [],
      },
    ];
  }

  return parts.map((label, idx) => {
    const category = inferVisaCategoryFromLabel(label);
    const preset = VISA_TYPE_PRESETS.find((p) => p.category === category);
    return {
      visa_id: category === 'custom' ? `legacy-${idx + 1}` : `${category}-${idx + 1}`,
      category,
      label_en: label,
      label_bn: preset?.label_bn || label,
      processing_time: country.processing_time || '',
      fee_or_tuition: country.tuition_or_fee_range || '',
      intake_or_validity: country.intake_months || '',
      eligibility_en: '',
      eligibility_bn: '',
      summary_en: country.short_summary_en || '',
      summary_bn: country.short_summary_bn || '',
      requirements: Array.isArray(country.requirements) ? country.requirements : [],
      brochure_pdf_url: '',
      faqs: [],
    };
  });
}

export function summarizeCountryVisaTypes(
  programs: CountryVisaProgram[],
  lang: 'en' | 'bn' = 'en'
): string {
  return programs
    .map((p) => (lang === 'bn' && p.label_bn ? p.label_bn.trim() : p.label_en.trim()))
    .filter(Boolean)
    .join(', ');
}

export function countrySupportsVisaCategory(
  country: CountryProgram,
  filterCategory: string
): boolean {
  if (!filterCategory || filterCategory === 'All') return true;
  const target = filterCategory.toLowerCase();
  const programs = resolveCountryVisaPrograms(country);
  return programs.some(
    (p) =>
      p.category.toLowerCase() === target ||
      p.label_en.toLowerCase().includes(target) ||
      p.label_bn.toLowerCase().includes(target)
  );
}

/**
 * Combines all per-visa FAQs and country default FAQs (deduplicated) for SEO JSON-LD.
 */
export function getAllCountryFaqs(country: CountryProgram): CountryFaq[] {
  const seen = new Set<string>();
  const combined: CountryFaq[] = [];
  const pushFaq = (faq: CountryFaq) => {
    const key = (faq.question_en || faq.question_bn || '').trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    combined.push(faq);
  };

  for (const vp of resolveCountryVisaPrograms(country)) {
    for (const faq of vp.faqs || []) {
      pushFaq(faq);
    }
  }
  for (const faq of country.faqs || []) {
    pushFaq(faq);
  }
  return combined;
}

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,100}$/;

/**
 * Validates that a string is strictly a safe Google Drive file identifier.
 */
export function isValidDriveFileId(id: string | undefined | null): boolean {
  return Boolean(id && DRIVE_FILE_ID_REGEX.test(id.trim()));
}

/**
 * Extracts a Google Drive file ID from any supported Drive URL format:
 * - https://drive.google.com/file/d/<ID>/view
 * - https://drive.google.com/open?id=<ID>
 * - https://drive.google.com/uc?id=<ID>&export=view
 * - https://drive.google.com/thumbnail?id=<ID>&sz=w1600
 * - https://drive.usercontent.google.com/download?id=<ID>
 * - https://lh3.googleusercontent.com/d/<ID>=w1600
 * - /api/media/drive?id=<ID>
 */
export function extractDriveFileId(rawUrl: string | undefined | null): string | null {
  const url = String(rawUrl || '').trim();
  if (!url) return null;

  const proxyMatch = url.match(/\/api\/media\/drive\?[^#]*\bid=([a-zA-Z0-9_-]+)/i);
  if (proxyMatch?.[1] && isValidDriveFileId(proxyMatch[1])) {
    return proxyMatch[1];
  }

  const lh3Match = url.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i);
  if (lh3Match?.[1] && isValidDriveFileId(lh3Match[1])) {
    return lh3Match[1];
  }

  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (fileMatch?.[1] && isValidDriveFileId(fileMatch[1])) {
    return fileMatch[1];
  }

  const queryMatch = url.match(
    /(?:drive\.google\.com|drive\.usercontent\.google\.com)\/(?:open|uc|thumbnail|download)\?[^#]*[?&]?id=([a-zA-Z0-9_-]+)/i
  );
  if (queryMatch?.[1] && isValidDriveFileId(queryMatch[1])) {
    return queryMatch[1];
  }

  return null;
}

/**
 * Converts Google Drive image links into our fast, edge-cached same-origin proxy
 * (`/api/media/drive?id=<fileId>`) so images never break from Drive 403 hotlink
 * or third-party cookie restrictions. Leaves non-Drive URLs and PDFs untouched.
 */
export function normalizeDriveImageUrl(rawUrl: string | undefined | null, kind: 'image' | 'pdf' = 'image'): string {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  // Strip any legacy hardcoded repo /images/ paths so clean brand fallback renders instead
  if (url.startsWith('/images/')) return '';
  if (kind === 'pdf') return url;

  const fileId = extractDriveFileId(url);
  if (fileId) {
    return `/api/media/drive?id=${encodeURIComponent(fileId)}`;
  }
  return url;
}

/**
 * Returns an ordered fallback chain of image URLs for client `<img>` elements:
 * 1) Same-origin edge-cached proxy (`/api/media/drive?id=<ID>`)
 * 2) Direct Google Drive thumbnail CDN (`drive.google.com/thumbnail?id=<ID>&sz=w1600`)
 * 3) Direct Google UserContent CDN (`lh3.googleusercontent.com/d/<ID>=w1600`)
 */
export function getDriveImageCandidates(rawUrl: string | undefined | null): string[] {
  const url = String(rawUrl || '').trim();
  if (!url || url.startsWith('/images/')) return [];

  const fileId = extractDriveFileId(url);
  if (fileId) {
    const encoded = encodeURIComponent(fileId);
    return [
      `/api/media/drive?id=${encoded}`,
      `https://drive.google.com/thumbnail?id=${encoded}&sz=w1600`,
      `https://lh3.googleusercontent.com/d/${encoded}=w1600`,
    ];
  }
  return [url];
}

/**
 * Resolves a relative `/api/media/drive?...` or `/assets/...` path to an absolute
 * HTTPS URL for OpenGraph tags, Twitter cards, and Meta Graph API publishing.
 */
export function resolveAbsoluteMediaUrl(
  rawUrl: string | undefined | null,
  siteUrl: string
): string {
  const normalized = normalizeDriveImageUrl(rawUrl, 'image');
  if (!normalized) return '';
  if (/^https?:\/\//i.test(normalized)) return normalized;
  if (normalized.startsWith('/')) {
    return `${siteUrl.replace(/\/$/, '')}${normalized}`;
  }
  return '';
}

export interface EligibilityInput {
  visaCategory: VisaCategoryKey;
  educationLevel: 'ssc_hsc' | 'diploma' | 'bachelors' | 'masters';
  languageStatus: 'ielts_high' | 'ielts_mid' | 'moi_or_basic' | 'none';
  passportStatus: 'valid_12m' | 'expiring_soon' | 'not_ready';
  financialReady: 'ready' | 'planning' | 'unsure';
  experienceYears?: '0' | '1_2' | '3_plus';
}

export interface EligibilityResult {
  score: number;
  tier: 'strong' | 'moderate' | 'needs_prep';
  label_en: string;
  label_bn: string;
  strengths_en: string[];
  strengths_bn: string[];
  actions_en: string[];
  actions_bn: string[];
}

/**
 * Deterministic rule-based Visa Eligibility Quick Scorer for public applicants.
 */
export function evaluateEligibilityScore(input: EligibilityInput): EligibilityResult {
  let score = 20;
  const strengths_en: string[] = [];
  const strengths_bn: string[] = [];
  const actions_en: string[] = [];
  const actions_bn: string[] = [];

  // 1. Passport readiness (up to 25 pts)
  if (input.passportStatus === 'valid_12m') {
    score += 25;
    strengths_en.push('Valid passport with 12+ months remaining');
    strengths_bn.push('১২+ মাস মেয়াদসহ বৈধ পাসপোর্ট প্রস্তুত আছে');
  } else if (input.passportStatus === 'expiring_soon') {
    score += 12;
    actions_en.push('Renew passport early to maintain at least 12 months validity before embassy filing');
    actions_bn.push('অ্যাম্বাসি সাবমিশনের আগে অন্তত ১২ মাস মেয়াদ রাখতে পাসপোর্ট রিনিউ করুন');
  } else {
    score += 4;
    actions_en.push('Apply for an e-Passport immediately so university/employer paperwork can begin');
    actions_bn.push('আবেদন শুরু করার জন্য দ্রুত ই-পাসপোর্ট তৈরি করুন');
  }

  // 2. Education / Experience fit (up to 20 pts)
  if (input.visaCategory === 'work') {
    if (input.experienceYears === '3_plus') {
      score += 20;
      strengths_en.push('3+ years verifiable work experience strengthens permit approval');
      strengths_bn.push('৩+ বছরের কাজের অভিজ্ঞতা ওয়ার্ক পারমিট অনুমোদনে বড় শক্তি');
    } else if (input.experienceYears === '1_2') {
      score += 14;
      strengths_en.push('Relevant work background aligns with skilled & semi-skilled tracks');
      strengths_bn.push('১–২ বছরের অভিজ্ঞতা সংশ্লিষ্ট জব ক্যাটাগরির জন্য উপযোগী');
    } else {
      score += 8;
      actions_en.push('Gather skill training certificates or trade verification to strengthen your work profile');
      actions_bn.push('ওয়ার্ক ভিসার প্রোফাইল শক্তিশালী করতে স্কিল ট্রেনিং বা অভিজ্ঞতার সনদ গুছিয়ে নিন');
    }
  } else if (input.educationLevel === 'masters' || input.educationLevel === 'bachelors') {
    score += 20;
    strengths_en.push('Strong academic qualification for international admissions & visa review');
    strengths_bn.push('আন্তর্জাতিক ভর্তি ও ভিসা মূল্যায়নের জন্য শক্তিশালী শিক্ষাগত যোগ্যতা');
  } else if (input.educationLevel === 'diploma') {
    score += 15;
    strengths_en.push('Diploma background fits vocational, undergraduate & pathway tracks');
    strengths_bn.push('ডিপ্লোমা ব্যাকগ্রাউন্ড ভোকেশনাল ও আন্ডারগ্র্যাজুয়েট প্রোগ্রামের জন্য উপযোগী');
  } else {
    score += 12;
    if (input.visaCategory === 'student') {
      actions_en.push('Keep attested SSC/HSC transcripts & certificates ready for foundation/bachelor entry');
      actions_bn.push('সত্যায়িত এসএসসি/এইচএসসি মার্কশিট ও সনদ আগে থেকেই প্রস্তুত রাখুন');
    }
  }

  // 3. Language proficiency (up to 20 pts)
  if (input.visaCategory === 'tourist' || input.visaCategory === 'business' || input.visaCategory === 'family') {
    score += 18;
    strengths_en.push('No mandatory IELTS required for this visa category');
    strengths_bn.push('এই ভিসা ক্যাটাগরির জন্য সাধারণত বাধ্যতামূলক IELTS লাগে না');
  } else if (input.languageStatus === 'ielts_high') {
    score += 20;
    strengths_en.push('Competitive language score (IELTS 6.5+ / TOPIK / JLPT) unlocks top options');
    strengths_bn.push('ভালো ল্যাঙ্গুয়েজ স্কোর থাকায় স্কলারশিপ ও দ্রুত ভর্তির সুযোগ বেশি');
  } else if (input.languageStatus === 'ielts_mid') {
    score += 15;
    strengths_en.push('Standard language score meets most university & employer requirements');
    strengths_bn.push('বর্তমান ল্যাঙ্গুয়েজ স্কোর বেশিরভাগ ইউনিভার্সিটি ও প্রোগ্রামের শর্ত পূরণ করে');
  } else if (input.languageStatus === 'moi_or_basic') {
    score += 10;
    actions_en.push('Confirm MOI acceptance or consider a quick IELTS / language test to widen country choices');
    actions_bn.push('MOI গ্রহণযোগ্যতা যাচাই করুন অথবা আরও বেশি অপশনের জন্য IELTS/ভাষা টেস্ট দিন');
  } else {
    score += 4;
    actions_en.push('Start basic IELTS / Korean / Japanese language preparation or explore MOI-friendly intakes');
    actions_bn.push('IELTS বা সংশ্লিষ্ট ভাষা প্রস্তুতি শুরু করুন অথবা MOI গ্রহণকারী প্রোগ্রাম দেখুন');
  }

  // 4. Financial / Sponsorship readiness (up to 15 pts)
  if (input.financialReady === 'ready') {
    score += 15;
    strengths_en.push('Bank solvency & financial documentation plan is ready');
    strengths_bn.push('ব্যাংক সলভেন্সি ও আর্থিক কাগজপত্রের প্রস্তুতি ভালো অবস্থায় আছে');
  } else if (input.financialReady === 'planning') {
    score += 10;
    actions_en.push('Review sponsor bank statement maturity window (3–6 months) with a senior counsellor');
    actions_bn.push('স্পন্সরের ব্যাংক স্টেটমেন্টের ৩–৬ মাসের ম্যাচিউরিটি সময়সীমা কাউন্সেলরের সাথে যাচাই করুন');
  } else {
    score += 4;
    actions_en.push('Book a free financial roadmap session to understand exact tuition & solvency requirements');
    actions_bn.push('সঠিক টিউশন ও ব্যাংক সলভেন্সি চাহিদা বুঝতে ফ্রি কাউন্সেলিং সেশন বুক করুন');
  }

  const finalScore = Math.max(0, Math.min(100, score));
  const tier: EligibilityResult['tier'] =
    finalScore >= 78 ? 'strong' : finalScore >= 56 ? 'moderate' : 'needs_prep';

  return {
    score: finalScore,
    tier,
    label_en:
      tier === 'strong'
        ? 'High Visa Readiness'
        : tier === 'moderate'
        ? 'Good Fit — Minor Prep Needed'
        : 'Early Stage — Guided Roadmap Recommended',
    label_bn:
      tier === 'strong'
        ? 'উচ্চ ভিসা প্রস্তুততা (আবেদনের জন্য প্রস্তুত)'
        : tier === 'moderate'
        ? 'ভালো সম্ভাবনা — সামান্য প্রস্তুতি প্রয়োজন'
        : 'প্রাথমিক ধাপ — গাইডেড রোডম্যাপ নেওয়া ভালো',
    strengths_en,
    strengths_bn,
    actions_en,
    actions_bn,
  };
}

function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

export function buildWhatsAppStatusShareUrl(
  student: Pick<
    StudentFile,
    'student_id' | 'full_name' | 'phone' | 'target_country' | 'visa_type' | 'current_stage' | 'status_note_public'
  >,
  settings?: Pick<SiteSettings, 'company_name'>
): string {
  const phone = normalizeWhatsAppPhone(student.phone);
  const brand = settings?.company_name?.trim() || 'Wasia World';
  const lines = [
    `*${brand} — File Status Update*`,
    `Applicant: ${student.full_name}`,
    `File ID: ${student.student_id}`,
    `Destination: ${student.target_country} (${student.visa_type})`,
    `Current Stage: *${student.current_stage}*`,
    student.status_note_public ? `Note: ${student.status_note_public}` : '',
    `Track live status anytime using your File ID or Passport No.`,
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join('\n'));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildWhatsAppReceiptShareUrl(
  payment: Pick<
    PaymentRecord,
    'receipt_no' | 'payment_date' | 'student_name' | 'phone' | 'purpose' | 'amount_bdt' | 'payment_method' | 'transaction_id'
  >,
  settings?: Pick<SiteSettings, 'company_name'>
): string {
  const phone = normalizeWhatsAppPhone(payment.phone);
  const brand = settings?.company_name?.trim() || 'Wasia World Accounts';
  const lines = [
    `*${brand} — Official Payment Receipt*`,
    `Receipt No: ${payment.receipt_no}`,
    `Date: ${payment.payment_date}`,
    `Applicant: ${payment.student_name}`,
    `Purpose: ${payment.purpose}`,
    `Amount Paid: BDT ${Number(payment.amount_bdt || 0).toLocaleString()}`,
    `Method: ${payment.payment_method} (Ref: ${payment.transaction_id})`,
    `Status: Verified`,
  ];
  const text = encodeURIComponent(lines.join('\n'));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
