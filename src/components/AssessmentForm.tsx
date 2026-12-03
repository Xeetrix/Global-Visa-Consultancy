'use client';

import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, CheckCircle2, Copy, MessageCircle, ShieldCheck } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { VISA_TYPE_PRESETS, resolveCountryVisaPrograms } from '@/lib/visaPrograms';
import { getVisaFieldConfigByLabel } from '@/lib/visaDomain';
import type { CountryProgram, SiteSettings } from '@/lib/types';

export function AssessmentForm({
  countries,
  defaultCountry = '',
  defaultVisa = '',
  settings,
}: {
  countries: CountryProgram[];
  defaultCountry?: string;
  defaultVisa?: string;
  settings?: SiteSettings;
}) {
  const { lang, t } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [targetCountry, setTargetCountry] = useState(() => {
    if (defaultCountry) {
      const matched = countries.find(
        (c) =>
          c.name_en.toLowerCase() === defaultCountry.toLowerCase() ||
          c.slug.toLowerCase() === defaultCountry.toLowerCase()
      );
      return matched ? matched.name_en : defaultCountry;
    }
    return countries[0]?.name_en || 'Other / Consultation Needed';
  });

  const getOptionsForCountry = (countryName: string): string[] => {
    const selected = countries.find(
      (c) => c.name_en.toLowerCase() === countryName.toLowerCase()
    );
    if (selected) {
      const programs = resolveCountryVisaPrograms(selected);
      if (programs.length > 0) {
        return Array.from(new Set(programs.map((p) => p.label_en)));
      }
    }
    return VISA_TYPE_PRESETS.map((p) => p.label_en);
  };

  const visaOptions = useMemo(() => {
    const opts = getOptionsForCountry(targetCountry);
    if (defaultVisa && !opts.some((o) => o.toLowerCase() === defaultVisa.toLowerCase())) {
      return [defaultVisa, ...opts];
    }
    return opts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countries, targetCountry, defaultVisa]);

  const [visaCategory, setVisaCategory] = useState(() => {
    if (defaultVisa) {
      const matched = visaOptions.find((o) => o.toLowerCase() === defaultVisa.toLowerCase());
      return matched || defaultVisa;
    }
    return visaOptions[0] || 'Student Visa';
  });

  const handleCountryChange = (nextCountry: string) => {
    setTargetCountry(nextCountry);
    const nextOptions = getOptionsForCountry(nextCountry);
    if (nextOptions.length > 0 && !nextOptions.includes(visaCategory)) {
      setVisaCategory(nextOptions[0]);
    }
  };
  const [educationProfile, setEducationProfile] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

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
          education_or_profile: educationProfile,
          notes,
          source: 'Website Assessment Form',
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; data?: { lead_id: string } };
      if (!res.ok || !json.ok) {
        setError(json.error || t('Submission failed. Please retry.', 'জমা দেওয়া যায়নি। আবার চেষ্টা করুন।'));
      } else {
        setSubmittedRef(json.data?.lead_id || 'CONFIRMED');
      }
    } catch {
      setError(t('Network error. Please try again.', 'নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।'));
    } finally {
      setSubmitting(false);
    }
  };

  const copyRefId = async () => {
    if (!submittedRef || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(submittedRef);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const waDigits = (settings?.whatsapp_number || settings?.phone || '').replace(/\D+/g, '');

  if (submittedRef) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-6 shadow-xs">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-7 h-7 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-2xl font-medium text-[#0F1E36]">
              {t('Assessment Request Logged', 'আপনার অ্যাসেসমেন্ট আবেদন গৃহীত হয়েছে')}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {t(
                'Our specialist counsellor will review your credentials and reach out via phone or WhatsApp during office hours.',
                'আমাদের অভিজ্ঞ কাউন্সেলর আপনার তথ্য যাচাই করে অফিস সময়ে ফোন বা হোয়াটসঅ্যাপে যোগাযোগ করবেন।'
              )}
            </p>
          </div>
        </div>

        <div className="bg-[#F8FAFC] border border-[#F3E5C2] rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              {t('Your File Reference Number', 'আপনার রেফারেন্স নম্বর')}
            </p>
            <p className="font-mono text-2xl font-semibold text-[#0F1E36] mt-1">{submittedRef}</p>
          </div>
          <button
            type="button"
            onClick={copyRefId}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F1E36] bg-white border border-slate-300 hover:border-[#D49B2A] rounded-md cursor-pointer"
          >
            {copiedRef ? (
              <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {copiedRef ? t('Copied!', 'কপি হয়েছে!') : t('Copy Reference ID', 'আইডি কপি করুন')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={`/track?q=${encodeURIComponent(submittedRef)}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors"
          >
            {t('Track Status Now', 'এখনই স্ট্যাটাস দেখুন')}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>

          {waDigits && (
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Hello, I just submitted an assessment form. Reference ID: ${submittedRef} (${targetCountry} — ${visaCategory}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              {t('Fast-Track on WhatsApp', 'হোয়াটসঅ্যাপে দ্রুত কথা বলুন')}
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              setSubmittedRef(null);
              setFullName('');
              setPhone('');
              setEmail('');
              setPassportNo('');
              setEducationProfile('');
              setNotes('');
            }}
            className="px-4 py-2.5 text-sm font-medium text-[#0F1E36] border border-slate-300 rounded-md hover:bg-[#F8FAFC] hover:border-[#0F1E36]/40 cursor-pointer"
          >
            {t('Submit Another Profile', 'আরেকটি আবেদন করুন')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6 shadow-xs"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="lead-name" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
            {t('Full Name (as per passport) *', 'পূর্ণ নাম (পাসপোর্ট অনুযায়ী) *')}
          </label>
          <input
            id="lead-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t('Enter your full legal name', 'আপনার পূর্ণ নাম লিখুন')}
            className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="lead-phone" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
            {t('Phone / WhatsApp Number *', 'ফোন / হোয়াটসঅ্যাপ নম্বর *')}
          </label>
          <input
            id="lead-phone"
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t('Enter active phone or WhatsApp', 'সচল মোবাইল / হোয়াটসঅ্যাপ নম্বর')}
            className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="lead-email" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
            {t('Email Address', 'ইমেইল ঠিকানা')}
          </label>
          <input
            id="lead-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('name@domain.com', 'আপনার ইমেইল ঠিকানা')}
            className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="lead-passport" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
            {t('Passport Number (optional)', 'পাসপোর্ট নম্বর (ঐচ্ছিক)')}
          </label>
          <input
            id="lead-passport"
            value={passportNo}
            onChange={(e) => setPassportNo(e.target.value)}
            placeholder={t('Optional — enables instant file tracking', 'ঐচ্ছিক — ফাইল ট্র্যাকিংয়ের জন্য')}
            className="w-full h-11 px-3.5 text-sm font-mono uppercase bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="lead-country" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
            {t('Preferred Destination *', 'পছন্দের গন্তব্য দেশ *')}
          </label>
          <select
            id="lead-country"
            value={targetCountry}
            onChange={(e) => handleCountryChange(e.target.value)}
            className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
          >
            {defaultCountry &&
              !countries.some((c) => c.name_en.toLowerCase() === defaultCountry.toLowerCase()) && (
                <option value={defaultCountry}>{defaultCountry}</option>
              )}
            {countries.map((c) => (
              <option key={c.slug} value={c.name_en}>
                {lang === 'bn' && c.name_bn ? `${c.name_bn} (${c.name_en})` : c.name_en}
              </option>
            ))}
            <option value="Other / Consultation Needed">
              {t('Other / Need Counsellor Guidance', 'অন্যান্য / কাউন্সেলর পরামর্শ প্রয়োজন')}
            </option>
          </select>
        </div>

        <div>
          <label htmlFor="lead-visa" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
            {t('Visa Category *', 'ভিসার ধরন *')}
          </label>
          <select
            id="lead-visa"
            value={visaCategory}
            onChange={(e) => setVisaCategory(e.target.value)}
            className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
          >
            {visaOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(() => {
        const fieldCfg = getVisaFieldConfigByLabel(visaCategory);
        return (
          <>
            <div>
              <label htmlFor="lead-profile" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
                {lang === 'bn' ? fieldCfg.applyProfileLabelBn : fieldCfg.applyProfileLabelEn}
              </label>
              <input
                id="lead-profile"
                required
                value={educationProfile}
                onChange={(e) => setEducationProfile(e.target.value)}
                placeholder={lang === 'bn' ? fieldCfg.applyProfilePlaceholderBn : fieldCfg.applyProfilePlaceholderEn}
                className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lead-notes" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
                {lang === 'bn' ? fieldCfg.applyNotesLabelBn : fieldCfg.applyNotesLabelEn}
              </label>
              <textarea
                id="lead-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={lang === 'bn' ? fieldCfg.applyNotesPlaceholderBn : fieldCfg.applyNotesPlaceholderEn}
                className="w-full p-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>
          </>
        );
      })()}

      {error && (
        <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5">
          {error}
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-500 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
          {t(
            '100% Free Eligibility Check · Zero Cash Payment Policy',
            '১০০% ফ্রি যোগ্যতা যাচাই · সম্পূর্ণ ক্যাশ-ফ্রি নীতিমালা'
          )}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
        >
          {submitting
            ? t('Submitting...', 'জমা হচ্ছে...')
            : t('Submit Free Assessment', 'ফ্রি অ্যাসেসমেন্ট জমা দিন')}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
