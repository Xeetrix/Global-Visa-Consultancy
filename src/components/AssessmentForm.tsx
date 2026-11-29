'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import type { CountryProgram } from '@/lib/types';

interface AssessmentFormProps {
  countries: CountryProgram[];
  defaultCountry?: string;
  compact?: boolean;
}

export function AssessmentForm({
  countries,
  defaultCountry = '',
  compact = false,
}: AssessmentFormProps) {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [targetCountry, setTargetCountry] = useState(
    defaultCountry || countries[0]?.name_en || 'South Korea'
  );
  const [visaCategory, setVisaCategory] = useState('Student Visa');
  const [educationOrProfile, setEducationOrProfile] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdLead, setCreatedLead] = useState<{
    lead_id: string;
    full_name: string;
    target_country: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          email,
          passport_no: passportNo,
          target_country: targetCountry,
          visa_category: visaCategory,
          education_or_profile: educationOrProfile,
          notes,
          source: compact ? 'Home Assessment Form' : 'Apply Page Form',
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { lead_id: string; full_name: string; target_country: string };
      };
      if (!json.ok || !json.data) {
        setError(json.error || t('Submission failed. Please review your details.', 'সাবমিট ব্যর্থ হয়েছে। তথ্য যাচাই করুন।'));
      } else {
        setCreatedLead(json.data);
      }
    } catch {
      setError(t('Network error. Please try again.', 'নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।'));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdLead) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="text-2xl font-medium text-[#0B1F3A]">
              {t('Assessment Received', 'আপনার অ্যাসেসমেন্ট জমা হয়েছে')}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {t('Tracking Reference:', 'ট্র্যাকিং রেফারেন্স:')}{' '}
              <span className="font-mono font-semibold text-[#0B1F3A]">{createdLead.lead_id}</span>
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          {t(
            `Thank you, ${createdLead.full_name}. Your ${createdLead.target_country} inquiry has been logged in our CRM and assigned to a specialist counsellor.`,
            `ধন্যবাদ, ${createdLead.full_name}। আপনার ${createdLead.target_country} আবেদনটি আমাদের CRM-এ যুক্ত হয়েছে এবং একজন কাউন্সিলর শীঘ্রই যোগাযোগ করবেন।`
          )}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href={`/track?q=${encodeURIComponent(passportNo || phone)}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap"
          >
            {t('Track File Status', 'ফাইল স্ট্যাটাস দেখুন')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreatedLead(null);
              setFullName('');
              setPhone('');
              setEmail('');
              setPassportNo('');
              setEducationOrProfile('');
              setNotes('');
            }}
            className="px-4 py-2 text-sm font-medium text-[#0B1F3A] bg-[#F8F9FA] border border-slate-300 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          >
            {t('Submit Another Assessment', 'আরেকটি আবেদন করুন')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="lead-name" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Full Name *', 'পূর্ণ নাম *')}
          </label>
          <input
            id="lead-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t('e.g. Tanvir Rahman', 'যেমন: তানভীর রহমান')}
            className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>

        <div>
          <label htmlFor="lead-phone" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Phone / WhatsApp *', 'ফোন / হোয়াটসঅ্যাপ নম্বর *')}
          </label>
          <input
            id="lead-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+880 17XX-XXXXXX"
            className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="lead-email" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Email Address', 'ইমেইল ঠিকানা')}
          </label>
          <input
            id="lead-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="applicant@email.com"
            className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>

        <div>
          <label htmlFor="lead-passport" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Passport No. (Optional — for File Tracking)', 'পাসপোর্ট নম্বর (ঐচ্ছিক — ফাইল ট্র্যাকিংয়ের জন্য)')}
          </label>
          <input
            id="lead-passport"
            type="text"
            value={passportNo}
            onChange={(e) => setPassportNo(e.target.value)}
            placeholder="e.g. A09481221"
            className="w-full h-11 px-3.5 text-sm font-mono uppercase bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="lead-country" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Target Country *', 'পছন্দের দেশ *')}
          </label>
          <select
            id="lead-country"
            value={targetCountry}
            onChange={(e) => setTargetCountry(e.target.value)}
            className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          >
            {countries.map((c) => (
              <option key={c.slug} value={c.name_en}>
                {t(c.name_en, c.name_bn)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="lead-visa" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Visa Category', 'ভিসার ধরন')}
          </label>
          <select
            id="lead-visa"
            value={visaCategory}
            onChange={(e) => setVisaCategory(e.target.value)}
            className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          >
            <option value="Student Visa">{t('Student / University Visa', 'স্টুডেন্ট / বিশ্ববিদ্যালয় ভিসা')}</option>
            <option value="Skilled Work Visa">{t('Skilled Work / Opportunity Card', 'স্কিল্ড ওয়ার্ক / অপরচুনিটি কার্ড')}</option>
            <option value="Language Program">{t('Language Institute (D-4)', 'ল্যাঙ্গুয়েজ প্রোগ্রাম (D-4)')}</option>
            <option value="Family / Residency">{t('Family / Residency Visa', 'ফ্যামিলি / রেসিডেন্সি ভিসা')}</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="lead-education" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
          {t('Education, GPA & IELTS / TOPIK Score', 'শিক্ষাগত যোগ্যতা, জিপিএ ও IELTS / TOPIK স্কোর')}
        </label>
        <input
          id="lead-education"
          type="text"
          value={educationOrProfile}
          onChange={(e) => setEducationOrProfile(e.target.value)}
          placeholder={t('e.g. BSc CGPA 3.45, IELTS 6.0, 2 yrs experience', 'যেমন: অনার্স ৩.৪৫, IELTS ৬.০')}
          className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
        />
      </div>

      {!compact && (
        <div>
          <label htmlFor="lead-notes" className="block text-sm font-medium text-[#0B1F3A] mb-1.5">
            {t('Additional Notes or Intake Goal', 'অতিরিক্ত তথ্য বা পছন্দের ইনটেক')}
          </label>
          <textarea
            id="lead-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('Preferred intake month, budget range, or questions...', 'পছন্দের ইনটেক বা আপনার যেকোনো প্রশ্ন...')}
            className="w-full px-3.5 py-2.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-slate-500">
          {t('No consultation charge. Direct review by country specialist.', 'সম্পূর্ণ ফ্রি মূল্যায়ন। সরাসরি দেশভিত্তিক কাউন্সিলর রিভিউ করবেন।')}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          {submitting
            ? t('Submitting...', 'জমা হচ্ছে...')
            : t('Submit Free Assessment', 'ফ্রি অ্যাসেসমেন্ট জমা দিন')}
        </button>
      </div>
    </form>
  );
}
