import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPPY_PATH_STAGES,
  getStageDisplayLabel,
  getVisaChecklistTemplate,
  getVisaFieldConfig,
  getWorkVisaHighlights,
  mergeChecklistTemplate,
  resolveApplicantRole,
  resolveCountryCardSecondMetric,
  resolveTrackerPipeline,
} from './visaDomain';
import { evaluateEligibilityScore } from './visaPrograms';

test('getVisaFieldConfig switches labels cleanly per visa category without Student leakage', () => {
  const workCfg = getVisaFieldConfig('work');
  assert.equal(workCfg.scheduleLabelEn.includes('Intake'), false);
  assert.equal(workCfg.feeLabelEn.includes('Tuition'), false);
  assert.ok(workCfg.applyNotesLabelEn.includes('Job Role'));

  const touristCfg = getVisaFieldConfig('tourist');
  assert.equal(touristCfg.scheduleLabelEn.includes('Intake'), false);
  assert.ok(touristCfg.applyProfileLabelEn.includes('Travel History'));

  const studentCfg = getVisaFieldConfig('student');
  assert.ok(studentCfg.scheduleLabelEn.includes('Intake'));
  assert.ok(studentCfg.feeLabelEn.includes('Tuition'));
});

test('mergeChecklistTemplate adds suggested items non-destructively without duplicates', () => {
  const existing = [
    'Valid e-Passport (minimum 18–24 months validity)',
    'Custom Special Employer Letter',
  ];
  const { merged, addedCount } = mergeChecklistTemplate(existing, 'work');
  assert.equal(merged.includes('Custom Special Employer Letter'), true);
  assert.equal(
    merged.filter((item) => item === 'Valid e-Passport (minimum 18–24 months validity)').length,
    1
  );
  assert.equal(addedCount, getVisaChecklistTemplate('work').length - 1);
});

test('getWorkVisaHighlights and resolveCountryCardSecondMetric prioritize Work Visa package fields', () => {
  const workProgram = {
    visa_id: 'work',
    category: 'work' as const,
    label_en: 'Work Visa',
    label_bn: 'ওয়ার্ক ভিসা',
    processing_time: '6–10 Weeks',
    fee_or_tuition: 'BDT 5.5 Lakh',
    intake_or_validity: 'Employer Quota',
    salary_range: 'USD 850–1,100 / mo',
    contract_duration: '2 Years (Renewable)',
    age_and_job_roles: 'Age 21–40 · Warehouse / Factory',
    accommodation_and_food: 'Company Accommodation Provided',
    eligibility_en: '',
    eligibility_bn: '',
    summary_en: '',
    summary_bn: '',
    requirements: [],
    brochure_pdf_url: '',
    faqs: [],
  };

  const highlights = getWorkVisaHighlights(workProgram, 'en');
  assert.equal(highlights.length, 4);
  assert.equal(highlights[0].value, 'USD 850–1,100 / mo');

  const secondMetric = resolveCountryCardSecondMetric(workProgram, '', 'en');
  assert.equal(secondMetric.label, 'Salary');
  assert.equal(secondMetric.value, 'USD 850–1,100 / mo');

  const bnMetric = resolveCountryCardSecondMetric(workProgram, '', 'bn');
  assert.equal(bnMetric.label, 'মাসিক বেতন');
});

test('resolveApplicantRole maps Student vs Worker vs Client accurately', () => {
  const studentRole = resolveApplicantRole('Student Visa');
  assert.equal(studentRole.roleEn, 'Student');
  assert.equal(studentRole.orgLabelEn, 'University / Institution');

  const workerRole = resolveApplicantRole('Work Visa');
  assert.equal(workerRole.roleEn, 'Worker');
  assert.equal(workerRole.orgLabelEn, 'Employer / Recruiting Company');

  const touristRole = resolveApplicantRole('Tourist / Visit Visa');
  assert.equal(touristRole.roleEn, 'Client');
  assert.equal(touristRole.fileTitleEn, 'Client File');
});

test('resolveTrackerPipeline fixes Visa Rejected bug, adapts step 6 per visa, and translates to Bangla', () => {
  // Happy path Flown must be 9/9 completed and NEVER include Visa Rejected
  const flownView = resolveTrackerPipeline('Flown', 'Work Visa', 'en');
  assert.equal(flownView.isRejected, false);
  assert.equal(flownView.totalSteps, 9);
  assert.equal(HAPPY_PATH_STAGES.includes('Visa Rejected'), false);
  assert.equal(flownView.progressPercent, 100);
  assert.equal(flownView.steps[5].label, 'Work Permit / Calling');

  // Tourist step 6 and Bangla localization
  const touristBn = resolveTrackerPipeline('Offer Letter', 'Tourist Visa', 'bn');
  assert.equal(touristBn.steps[5].label, 'অ্যাম্বাসি স্লট ও প্ল্যান');
  assert.equal(touristBn.currentStageLabel, 'অ্যাম্বাসি স্লট ও প্ল্যান');

  // Visa Rejected stops progress at Visa Applied (step 7 of 9) and marks isRejected
  const rejectedView = resolveTrackerPipeline('Visa Rejected', 'Work Visa', 'bn');
  assert.equal(rejectedView.isRejected, true);
  assert.equal(rejectedView.completedCount, 7);
  assert.equal(rejectedView.steps[6].status, 'completed');
  assert.equal(rejectedView.steps[7].status, 'upcoming');
  assert.equal(getStageDisplayLabel('Offer Letter', 'Work Visa', 'en'), 'Work Permit / Calling');
});

test('evaluateEligibilityScore gives domain-relevant actions for Work and Tourist visas', () => {
  const workEarly = evaluateEligibilityScore({
    visaCategory: 'work',
    educationLevel: 'ssc_hsc',
    languageStatus: 'none',
    passportStatus: 'valid_12m',
    financialReady: 'unsure',
    experienceYears: '0',
    workMedicalFit: 'needs_check',
  });
  const workText = [...workEarly.strengths_en, ...workEarly.actions_en].join(' ');
  assert.equal(workText.includes('IELTS'), false);
  assert.equal(workText.includes('tuition'), false);
  assert.ok(workText.toLowerCase().includes('medical') || workText.toLowerCase().includes('trade'));

  const touristStrong = evaluateEligibilityScore({
    visaCategory: 'tourist',
    educationLevel: 'bachelors',
    languageStatus: 'none',
    passportStatus: 'valid_12m',
    financialReady: 'ready',
    occupationProof: 'stable_job_biz',
    travelHistory: 'frequent',
  });
  assert.equal(touristStrong.score, 100);
  assert.equal(touristStrong.tier, 'strong');
});
