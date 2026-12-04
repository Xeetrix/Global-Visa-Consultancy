'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Compass, Sparkles } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import {
  VISA_TYPE_PRESETS,
  evaluateEligibilityScore,
  resolveCountryVisaPrograms,
  type EligibilityInput,
} from '@/lib/visaPrograms';
import type { CountryProgram, VisaCategoryKey } from '@/lib/types';

interface EligibilityScorerProps {
  countries: CountryProgram[];
}

export default function EligibilityScorer({ countries }: EligibilityScorerProps) {
  const { lang } = useLanguage();
  const [selectedCountrySlug, setSelectedCountrySlug] = useState(countries[0]?.slug || '');
  const [visaCategory, setVisaCategory] = useState<VisaCategoryKey>('student');
  const [educationLevel, setEducationLevel] =
    useState<EligibilityInput['educationLevel']>('bachelors');
  const [languageStatus, setLanguageStatus] =
    useState<EligibilityInput['languageStatus']>('ielts_mid');
  const [passportStatus, setPassportStatus] =
    useState<EligibilityInput['passportStatus']>('valid_12m');
  const [financialReady, setFinancialReady] =
    useState<EligibilityInput['financialReady']>('planning');
  const [experienceYears, setExperienceYears] =
    useState<EligibilityInput['experienceYears']>('1_2');
  const [workMedicalFit, setWorkMedicalFit] =
    useState<EligibilityInput['workMedicalFit']>('fit_age_21_40');
  const [occupationProof, setOccupationProof] =
    useState<EligibilityInput['occupationProof']>('stable_job_biz');
  const [travelHistory, setTravelHistory] =
    useState<EligibilityInput['travelHistory']>('regional');
  const [calculated, setCalculated] = useState(false);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.slug === selectedCountrySlug) || null,
    [countries, selectedCountrySlug]
  );

  const availableVisasForCountry = useMemo(() => {
    if (!selectedCountry) return VISA_TYPE_PRESETS;
    const programs = resolveCountryVisaPrograms(selectedCountry);
    if (programs.length === 0) return VISA_TYPE_PRESETS;
    return programs.map((p) => ({
      category: p.category,
      label_en: p.label_en,
      label_bn: p.label_bn,
    }));
  }, [selectedCountry]);

  const result = useMemo(
    () =>
      evaluateEligibilityScore({
        visaCategory,
        educationLevel,
        languageStatus,
        passportStatus,
        financialReady,
        experienceYears,
        workMedicalFit,
        occupationProof,
        travelHistory,
      }),
    [
      visaCategory,
      educationLevel,
      languageStatus,
      passportStatus,
      financialReady,
      experienceYears,
      workMedicalFit,
      occupationProof,
      travelHistory,
    ]
  );

  const selectedVisaLabel =
    availableVisasForCountry.find((v) => v.category === visaCategory)?.label_en ||
    VISA_TYPE_PRESETS.find((v) => v.category === visaCategory)?.label_en ||
    'Student Visa';

  const applyHref = `/apply?${new URLSearchParams({
    ...(selectedCountry ? { country: selectedCountry.name_en } : {}),
    visa: selectedVisaLabel,
  }).toString()}`;

  const tierTone =
    result.tier === 'strong'
      ? { bar: 'bg-[#16A34A]', text: 'text-[#15803D]', soft: 'bg-[#F0FDF4] border-[#BBF7D0]' }
      : result.tier === 'moderate'
      ? { bar: 'bg-[#D49B2A]', text: 'text-[#9A6D14]', soft: 'bg-[#F3E5C2]/30 border-[#F3E5C2]' }
      : { bar: 'bg-[#0F1E36]', text: 'text-[#0F1E36]', soft: 'bg-[#F8FAFC] border-slate-200' };

  return (
    <section
      id="eligibility"
      className="border-t border-slate-200 bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A6D14]">
            {lang === 'bn' ? 'তাৎক্ষণিক যোগ্যতা যাচাই' : 'Interactive Pre-Assessment'}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#0F1E36] sm:text-4xl">
            {lang === 'bn'
              ? '৬০ সেকেন্ডে আপনার ভিসা প্রস্তুততা যাচাই করুন'
              : 'Check Your Visa Readiness in 60 Seconds'}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#1E293B]/80 sm:text-base">
            {lang === 'bn'
              ? 'পছন্দের দেশ, ভিসার ধরন ও বর্তমান প্রস্তুতি নির্বাচন করুন—তাৎক্ষণিকভাবে আপনার স্কোর ও পরবর্তী করণীয় দেখুন।'
              : 'Select your target destination, visa track, and current preparation to get an instant readiness score and action checklist.'}
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Interactive Form Card */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              {countries.length > 0 ? (
                <div>
                  <label
                    htmlFor="elig-country"
                    className="mb-1.5 block text-xs font-semibold text-[#334155]"
                  >
                    {lang === 'bn' ? 'পছন্দের দেশ' : 'Target Destination'}
                  </label>
                  <select
                    id="elig-country"
                    value={selectedCountrySlug}
                    onChange={(e) => {
                      const nextSlug = e.target.value;
                      setSelectedCountrySlug(nextSlug);
                      const nextC = countries.find((c) => c.slug === nextSlug);
                      if (nextC) {
                        const nextVisas = resolveCountryVisaPrograms(nextC);
                        if (nextVisas.length > 0) {
                          setVisaCategory(nextVisas[0].category);
                        }
                      }
                      setCalculated(true);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                  >
                    <option value="">
                      {lang === 'bn' ? 'যেকোনো উপযুক্ত দেশ' : 'Any Suitable Destination'}
                    </option>
                    {countries.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {lang === 'bn' ? c.name_bn : c.name_en}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="elig-visa"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  {lang === 'bn' ? 'ভিসার ধরন' : 'Visa Category'}
                </label>
                <select
                  id="elig-visa"
                  value={visaCategory}
                  onChange={(e) => {
                    setVisaCategory(e.target.value as VisaCategoryKey);
                    setCalculated(true);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                >
                  {availableVisasForCountry.map((v) => (
                    <option key={v.category} value={v.category}>
                      {lang === 'bn' ? v.label_bn : v.label_en}
                    </option>
                  ))}
                </select>
              </div>

              {visaCategory === 'work' ? (
                <>
                  <div>
                    <label
                      htmlFor="elig-exp"
                      className="mb-1.5 block text-xs font-semibold text-[#334155]"
                    >
                      {lang === 'bn' ? 'কাজের অভিজ্ঞতা' : 'Work Experience'}
                    </label>
                    <select
                      id="elig-exp"
                      value={experienceYears}
                      onChange={(e) => {
                        setExperienceYears(e.target.value as EligibilityInput['experienceYears']);
                        setCalculated(true);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="3_plus">{lang === 'bn' ? '৩+ বছর' : '3+ Years'}</option>
                      <option value="1_2">{lang === 'bn' ? '১–২ বছর' : '1–2 Years'}</option>
                      <option value="0">
                        {lang === 'bn' ? 'ফ্রেশার / ট্রেনিং' : 'Fresher / Trade Training'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="elig-medical"
                      className="mb-1.5 block text-xs font-semibold text-[#334155]"
                    >
                      {lang === 'bn' ? 'বয়স ও মেডিকেল ফিটনেস' : 'Age & Medical Fitness'}
                    </label>
                    <select
                      id="elig-medical"
                      value={workMedicalFit}
                      onChange={(e) => {
                        setWorkMedicalFit(e.target.value as EligibilityInput['workMedicalFit']);
                        setCalculated(true);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="fit_age_21_40">
                        {lang === 'bn' ? 'বয়স ২১–৪০ ও মেডিকেল ফিট' : 'Age 21–40 & Medically Fit'}
                      </option>
                      <option value="fit_age_41_50">
                        {lang === 'bn' ? 'বয়স ৪১–৫০ (অভিজ্ঞ ট্রেড)' : 'Age 41–50 (Experienced Trade)'}
                      </option>
                      <option value="needs_check">
                        {lang === 'bn' ? 'মেডিকেল / PCC যাচাই বাকি' : 'Medical / PCC Check Pending'}
                      </option>
                    </select>
                  </div>
                </>
              ) : visaCategory === 'tourist' || visaCategory === 'business' ? (
                <>
                  <div>
                    <label
                      htmlFor="elig-occupation"
                      className="mb-1.5 block text-xs font-semibold text-[#334155]"
                    >
                      {lang === 'bn' ? 'পেশা / ব্যবসার প্রমাণ' : 'Occupation & Home Ties'}
                    </label>
                    <select
                      id="elig-occupation"
                      value={occupationProof}
                      onChange={(e) => {
                        setOccupationProof(e.target.value as EligibilityInput['occupationProof']);
                        setCalculated(true);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="stable_job_biz">
                        {lang === 'bn'
                          ? 'নিয়মিত চাকরি / ট্রেড লাইসেন্সধারী ব্যবসা'
                          : 'Salaried Job / Registered Business'}
                      </option>
                      <option value="self_employed">
                        {lang === 'bn' ? 'ফ্রিল্যান্সার / স্ব-কর্মসংস্থান (TIN আছে)' : 'Self-Employed / Freelancer (TIN)'}
                      </option>
                      <option value="student_other">
                        {lang === 'bn' ? 'শিক্ষার্থী / পারিবারিক স্পন্সর' : 'Student / Family Sponsored'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="elig-travel"
                      className="mb-1.5 block text-xs font-semibold text-[#334155]"
                    >
                      {lang === 'bn' ? 'পূর্ববর্তী বিদেশ ভ্রমণের ইতিহাস' : 'International Travel History'}
                    </label>
                    <select
                      id="elig-travel"
                      value={travelHistory}
                      onChange={(e) => {
                        setTravelHistory(e.target.value as EligibilityInput['travelHistory']);
                        setCalculated(true);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="frequent">
                        {lang === 'bn' ? 'একাধিক আন্তর্জাতিক ভ্রমণ (UK/Schengen/USA/ইত্যাদি)' : 'Frequent International Travel'}
                      </option>
                      <option value="regional">
                        {lang === 'bn' ? 'আঞ্চলিক ভ্রমণ (দুবাই/মালয়েশিয়া/থাইল্যান্ড/ইন্ডিয়া)' : 'Regional Travel Stamps'}
                      </option>
                      <option value="none">
                        {lang === 'bn' ? 'নতুন পাসপোর্ট (কোনো ভ্রমণ নেই)' : 'Fresh Passport (No Prior Travel)'}
                      </option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="elig-edu"
                      className="mb-1.5 block text-xs font-semibold text-[#334155]"
                    >
                      {lang === 'bn' ? 'সর্বোচ্চ শিক্ষাগত যোগ্যতা' : 'Highest Education'}
                    </label>
                    <select
                      id="elig-edu"
                      value={educationLevel}
                      onChange={(e) => {
                        setEducationLevel(e.target.value as EligibilityInput['educationLevel']);
                        setCalculated(true);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="masters">{lang === 'bn' ? 'মাস্টার্স / সমমান' : "Master's Degree"}</option>
                      <option value="bachelors">{lang === 'bn' ? 'অনার্স / বিএসসি' : "Bachelor's Degree"}</option>
                      <option value="diploma">{lang === 'bn' ? 'ডিপ্লোমা' : 'Diploma'}</option>
                      <option value="ssc_hsc">{lang === 'bn' ? 'এইচএসসি / এ-লেভেল' : 'HSC / A-Level'}</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="elig-lang"
                      className="mb-1.5 block text-xs font-semibold text-[#334155]"
                    >
                      {lang === 'bn' ? 'ভাষা দক্ষতা (IELTS / অন্যান্য)' : 'Language Proficiency'}
                    </label>
                    <select
                      id="elig-lang"
                      value={languageStatus}
                      onChange={(e) => {
                        setLanguageStatus(e.target.value as EligibilityInput['languageStatus']);
                        setCalculated(true);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="ielts_high">
                        {lang === 'bn' ? 'IELTS 6.5+ / TOPIK / JLPT' : 'IELTS 6.5+ / TOPIK / JLPT'}
                      </option>
                      <option value="ielts_mid">
                        {lang === 'bn' ? 'IELTS 5.5–6.0 / সমমান' : 'IELTS 5.5–6.0 / Equivalent'}
                      </option>
                      <option value="moi_or_basic">
                        {lang === 'bn' ? 'MOI / মৌলিক ইংরেজি' : 'MOI / Basic Proficiency'}
                      </option>
                      <option value="none">
                        {lang === 'bn' ? 'এখনো টেস্ট দিইনি' : 'Not Taken Yet'}
                      </option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="elig-passport"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  {lang === 'bn' ? 'পাসপোর্টের অবস্থা' : 'Passport Status'}
                </label>
                <select
                  id="elig-passport"
                  value={passportStatus}
                  onChange={(e) => {
                    setPassportStatus(e.target.value as EligibilityInput['passportStatus']);
                    setCalculated(true);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                >
                  <option value="valid_12m">
                    {lang === 'bn' ? 'বৈধ পাসপোর্ট আছে (১২+ মাস মেয়াদ)' : 'Valid Passport (12+ Months)'}
                  </option>
                  <option value="expiring_soon">
                    {lang === 'bn' ? 'মেয়াদ ১২ মাসের কম' : 'Expiring Under 12 Months'}
                  </option>
                  <option value="not_ready">
                    {lang === 'bn' ? 'এখনো পাসপোর্ট করিনি' : 'Not Issued Yet'}
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="elig-fin"
                  className="mb-1.5 block text-xs font-semibold text-[#334155]"
                >
                  {lang === 'bn' ? 'আর্থিক ও ব্যাংক প্রস্তুতি' : 'Financial & Solvency Plan'}
                </label>
                <select
                  id="elig-fin"
                  value={financialReady}
                  onChange={(e) => {
                    setFinancialReady(e.target.value as EligibilityInput['financialReady']);
                    setCalculated(true);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                >
                  <option value="ready">
                    {lang === 'bn' ? 'ব্যাংক স্টেটমেন্ট ও স্পন্সর প্রস্তুত' : 'Bank Solvency & Sponsor Ready'}
                  </option>
                  <option value="planning">
                    {lang === 'bn' ? 'প্রস্তুতি নিচ্ছি / পরামর্শ দরকার' : 'In Progress / Need Guidance'}
                  </option>
                  <option value="unsure">
                    {lang === 'bn' ? 'খরচ সম্পর্কে জানতে চাই' : 'Need Full Budget Breakdown'}
                  </option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-5">
              <p className="text-xs text-[#64748B]">
                {lang === 'bn'
                  ? 'স্কোরটি প্রাথমিক গাইডলাইন—চূড়ান্ত যাচাই সিনিয়র কাউন্সেলর করবেন।'
                  : 'Indicative guidance — final eligibility is verified by a senior counsellor.'}
              </p>
              <button
                type="button"
                onClick={() => setCalculated(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F1E36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#193052] cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#D49B2A]" />
                <span>{lang === 'bn' ? 'রিপোর্ট আপডেট করুন' : 'Evaluate Readiness'}</span>
              </button>
            </div>
          </div>

          {/* Live Score & Action Plan Card */}
          <motion.div
            key={`${result.score}-${calculated}`}
            initial={{ opacity: 0.85, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col justify-between rounded-2xl border border-[#F3E5C2] bg-white p-5 sm:p-7 lg:col-span-5"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {lang === 'bn' ? 'প্রস্তুততা স্কোর' : 'Readiness Score'}
                  </p>
                  <h3 className={`mt-1 text-base font-semibold ${tierTone.text}`}>
                    {lang === 'bn' ? result.label_bn : result.label_en}
                  </h3>
                </div>
                <div className="text-right font-mono text-3xl font-bold tabular-nums text-[#0F1E36]">
                  {result.score}
                  <span className="text-sm font-normal text-slate-400">/100</span>
                </div>
              </div>

              <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${result.score}%` }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full ${tierTone.bar}`}
                />
              </div>

              {(lang === 'bn' ? result.strengths_bn : result.strengths_en).length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F1E36]">
                    {lang === 'bn' ? 'আপনার ইতিবাচক দিক' : 'Your Strengths'}
                  </p>
                  <ul className="mt-2 space-y-2">
                    {(lang === 'bn' ? result.strengths_bn : result.strengths_en).map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-[#1E293B]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {(lang === 'bn' ? result.actions_bn : result.actions_en).length > 0 ? (
                <div className={`mt-4 rounded-xl border p-3.5 ${tierTone.soft}`}>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1E36]">
                    <ClipboardCheck className="h-3.5 w-3.5 text-[#9A6D14]" />
                    <span>{lang === 'bn' ? 'পরবর্তী করণীয়' : 'Recommended Next Steps'}</span>
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {(lang === 'bn' ? result.actions_bn : result.actions_en).map((a, idx) => (
                      <li key={idx} className="text-xs leading-relaxed text-[#1E293B]">
                        • {a}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <Link
                href={applyHref}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#D49B2A] px-5 py-3 text-sm font-semibold text-[#091324] transition-colors hover:bg-[#BC8720] shadow-xs"
              >
                <Compass className="h-4 w-4" />
                <span>
                  {lang === 'bn'
                    ? 'এই প্রোফাইল দিয়ে ফ্রি অ্যাসেসমেন্ট বুক করুন'
                    : 'Proceed to Free Expert Assessment'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
