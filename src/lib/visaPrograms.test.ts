import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppReceiptShareUrl,
  buildWhatsAppStatusShareUrl,
  countrySupportsVisaCategory,
  createCustomVisaProgram,
  createVisaProgramFromPreset,
  evaluateEligibilityScore,
  extractDriveFileId,
  getAllCountryFaqs,
  getDriveImageCandidates,
  isValidDriveFileId,
  normalizeDriveImageUrl,
  resolveAbsoluteMediaUrl,
  resolveCountryVisaPrograms,
  summarizeCountryVisaTypes,
} from './visaPrograms';
import type { CountryProgram } from './types';

function makeSampleCountry(overrides: Partial<CountryProgram> = {}): CountryProgram {
  return {
    slug: 'germany',
    name_en: 'Germany',
    name_bn: 'জার্মানি',
    region: 'Europe',
    visa_types: 'Student Visa, Work Visa',
    processing_time: '6–10 Weeks',
    tuition_or_fee_range: 'EUR 0–1,500',
    intake_months: 'Apr / Oct',
    short_summary_en: 'Public universities and skilled job seeker pathways.',
    short_summary_bn: 'পাবলিক বিশ্ববিদ্যালয় ও স্কিলড ওয়ার্ক ভিসা।',
    requirements: ['Valid Passport', 'Academic Transcripts'],
    faqs: [
      {
        question_en: 'Is German language mandatory?',
        answer_en: 'Many English-taught programs exist.',
        question_bn: 'জার্মান ভাষা কি বাধ্যতামূলক?',
        answer_bn: 'অনেক ইংরেজি প্রোগ্রাম আছে।',
      },
    ],
    cover_image_url: '',
    featured: true,
    status: 'Active',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('resolveCountryVisaPrograms returns structured visa_programs when configured', () => {
  const student = {
    ...createVisaProgramFromPreset('student'),
    requirements: ['Blocked Account', 'Offer Letter'],
    faqs: [
      {
        question_en: 'How much blocked account is required?',
        answer_en: 'Around EUR 11,904 per year.',
        question_bn: 'ব্লকড অ্যাকাউন্ট কত লাগে?',
        answer_bn: 'প্রায় ১১,৯০৪ ইউরো।',
      },
    ],
  };
  const custom = createCustomVisaProgram('Opportunity Card', 'অপরচুনিটি কার্ড');
  const country = makeSampleCountry({ visa_programs: [student, custom] });

  const resolved = resolveCountryVisaPrograms(country);
  assert.equal(resolved.length, 2);
  assert.equal(resolved[0].category, 'student');
  assert.equal(resolved[1].category, 'custom');
  assert.equal(resolved[1].label_en, 'Opportunity Card');
  assert.equal(summarizeCountryVisaTypes(resolved), 'Student Visa, Opportunity Card');
});

test('resolveCountryVisaPrograms gracefully falls back to legacy visa_types CSV', () => {
  const country = makeSampleCountry({ visa_programs: undefined });
  const resolved = resolveCountryVisaPrograms(country);
  assert.equal(resolved.length, 2);
  assert.equal(resolved[0].category, 'student');
  assert.equal(resolved[1].category, 'work');
  assert.deepEqual(resolved[0].requirements, ['Valid Passport', 'Academic Transcripts']);
});

test('countrySupportsVisaCategory matches structured & custom visa categories', () => {
  const country = makeSampleCountry({
    visa_programs: [
      createVisaProgramFromPreset('student'),
      createVisaProgramFromPreset('tourist'),
      createCustomVisaProgram('Golden Visa', 'গোল্ডেন ভিসা'),
    ],
  });
  assert.equal(countrySupportsVisaCategory(country, 'All'), true);
  assert.equal(countrySupportsVisaCategory(country, 'student'), true);
  assert.equal(countrySupportsVisaCategory(country, 'tourist'), true);
  assert.equal(countrySupportsVisaCategory(country, 'work'), false);
  assert.equal(countrySupportsVisaCategory(country, 'golden'), true);
});

test('getAllCountryFaqs merges per-visa and default country FAQs without duplicates', () => {
  const student = {
    ...createVisaProgramFromPreset('student'),
    faqs: [
      {
        question_en: 'Is German language mandatory?',
        answer_en: 'Duplicate question should be deduped.',
        question_bn: 'জার্মান ভাষা কি বাধ্যতামূলক?',
        answer_bn: 'ডুপ্লিকেট।',
      },
      {
        question_en: 'When does Winter Intake open?',
        answer_en: 'Usually April to July.',
        question_bn: 'উইন্টার ইনটেক কবে?',
        answer_bn: 'এপ্রিল থেকে জুলাই।',
      },
    ],
  };
  const country = makeSampleCountry({ visa_programs: [student] });
  const allFaqs = getAllCountryFaqs(country);
  assert.equal(allFaqs.length, 2);
  assert.equal(allFaqs[0].question_en, 'Is German language mandatory?');
  assert.equal(allFaqs[1].question_en, 'When does Winter Intake open?');
});

test('normalizeDriveImageUrl converts Google Drive links to same-origin proxy and strips legacy /images/ paths', () => {
  assert.equal(
    normalizeDriveImageUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing'),
    '/api/media/drive?id=1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );
  assert.equal(
    normalizeDriveImageUrl('https://drive.google.com/open?id=XYZ98765432100'),
    '/api/media/drive?id=XYZ98765432100'
  );
  assert.equal(
    normalizeDriveImageUrl('https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz=w1600'),
    '/api/media/drive?id=1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );
  assert.equal(normalizeDriveImageUrl('/images/hero-consultancy.jpg'), '');
  assert.equal(
    normalizeDriveImageUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view', 'pdf'),
    'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view'
  );
});

test('extractDriveFileId, isValidDriveFileId, getDriveImageCandidates, and resolveAbsoluteMediaUrl work safely', () => {
  assert.equal(isValidDriveFileId('1AbCdEfGhIjKlMnOpQrStUvWxYz'), true);
  assert.equal(isValidDriveFileId('../../etc/passwd'), false);
  assert.equal(isValidDriveFileId('short'), false);

  assert.equal(
    extractDriveFileId('/api/media/drive?id=1AbCdEfGhIjKlMnOpQrStUvWxYz'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );
  assert.equal(
    extractDriveFileId('https://drive.usercontent.google.com/download?id=1AbCdEfGhIjKlMnOpQrStUvWxYz&export=view'),
    '1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );

  const candidates = getDriveImageCandidates(
    'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view'
  );
  assert.deepEqual(candidates, [
    '/api/media/drive?id=1AbCdEfGhIjKlMnOpQrStUvWxYz',
    'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQrStUvWxYz&sz=w1600',
    'https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz=w1600',
  ]);

  assert.equal(
    resolveAbsoluteMediaUrl('/api/media/drive?id=1AbCdEfGhIjKlMnOpQrStUvWxYz', 'https://wasiaworld.com/'),
    'https://wasiaworld.com/api/media/drive?id=1AbCdEfGhIjKlMnOpQrStUvWxYz'
  );
  assert.equal(
    resolveAbsoluteMediaUrl('https://example.com/photo.jpg', 'https://wasiaworld.com'),
    'https://example.com/photo.jpg'
  );
});

test('evaluateEligibilityScore differentiates strong vs early-stage profiles', () => {
  const strong = evaluateEligibilityScore({
    visaCategory: 'student',
    educationLevel: 'bachelors',
    languageStatus: 'ielts_high',
    passportStatus: 'valid_12m',
    financialReady: 'ready',
  });
  assert.equal(strong.tier, 'strong');
  assert.equal(strong.score, 100);

  const early = evaluateEligibilityScore({
    visaCategory: 'student',
    educationLevel: 'ssc_hsc',
    languageStatus: 'none',
    passportStatus: 'not_ready',
    financialReady: 'unsure',
  });
  assert.equal(early.tier, 'needs_prep');
  assert.ok(early.score < 56);
  assert.ok(early.actions_en.length >= 3);
});

test('WhatsApp share helpers normalize Bangladesh numbers and include tracking details', () => {
  const statusUrl = buildWhatsAppStatusShareUrl(
    {
      student_id: 'STD-2026-104',
      full_name: 'Tanvir Ahmed',
      phone: '01711223344',
      target_country: 'Germany',
      visa_type: 'Student Visa',
      current_stage: 'Offer Letter',
      status_note_public: 'Offer letter verified.',
    },
    { company_name: 'Dhaka Visa Advisory' }
  );
  assert.ok(statusUrl.startsWith('https://wa.me/8801711223344?text='));
  assert.ok(decodeURIComponent(statusUrl).includes('STD-2026-104'));
  assert.ok(decodeURIComponent(statusUrl).includes('Offer Letter'));

  const receiptUrl = buildWhatsAppReceiptShareUrl(
    {
      receipt_no: 'REC-2026-8812',
      payment_date: '2026-03-10',
      student_name: 'Tanvir Ahmed',
      phone: '+8801711223344',
      purpose: 'Embassy Filing Fee',
      amount_bdt: 25000,
      payment_method: 'bKash',
      transaction_id: 'BKX99201',
    },
    { company_name: 'Dhaka Visa Advisory' }
  );
  assert.ok(receiptUrl.startsWith('https://wa.me/8801711223344?text='));
  assert.ok(decodeURIComponent(receiptUrl).includes('REC-2026-8812'));
  assert.ok(decodeURIComponent(receiptUrl).includes('BKX99201'));
});
