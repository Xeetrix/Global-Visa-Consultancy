'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { ResilientImage } from './ResilientImage';
import type { CountryProgram } from '@/lib/types';

interface CountryDetailClientProps {
  country: CountryProgram;
}

export function CountryDetailClient({ country }: CountryDetailClientProps) {
  const { t } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
        <Link
          href="/#countries"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#0B1F3A] mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {t('All Destination Countries', 'সকল দেশের তালিকা')}
        </Link>

        {/* Country Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch pb-14 border-b border-slate-200">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-3">
                {country.region} · {country.visa_types}
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.08] tracking-tight text-[#0B1F3A] mb-5">
                {t(
                  `Study & Work Visas in ${country.name_en}`,
                  `${country.name_bn} — স্টাডি ও ওয়ার্ক ভিসা গাইড`
                )}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mb-8">
                {t(country.short_summary_en, country.short_summary_bn)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href={`/apply?country=${encodeURIComponent(country.name_en)}`}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap"
              >
                {t(`Apply for ${country.name_en}`, `${country.name_bn}-এর জন্য আবেদন করুন`)}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/track"
                className="px-4 py-3 text-sm font-medium text-[#0B1F3A] hover:text-[#1D4ED8] underline-offset-4 hover:underline"
              >
                {t('Track Existing File', 'ফাইল ট্র্যাক করুন')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-lg overflow-hidden border border-slate-200 bg-[#0B1F3A]">
              <ResilientImage
                src={country.cover_image_url}
                alt={`${country.name_en} visa and admissions guide`}
                fallbackTitle={country.name_en}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Tabular Fact Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-8 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500 mb-1">
              {t('Typical Processing Time', 'সাধারণ প্রসেসিং সময়')}
            </p>
            <p className="font-mono tabular-nums text-lg font-medium text-[#0B1F3A]">
              {country.processing_time}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-1">
              {t('Estimated Tuition / Fee Range', 'আনুমানিক টিউশন / ফি')}
            </p>
            <p className="font-mono tabular-nums text-lg font-medium text-[#0B1F3A]">
              {country.tuition_or_fee_range}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-1">
              {t('Major Intakes / Cycles', 'প্রধান ইনটেক ও সময়কাল')}
            </p>
            <p className="text-base font-medium text-[#0B1F3A]">{country.intake_months}</p>
          </div>
        </div>

        {/* Statutory Requirements */}
        <section className="py-14 border-b border-slate-200">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-slate-500 mb-2">
              {t('01. Core Eligibility & Dossier Requirements', '০১. মূল যোগ্যতা ও প্রয়োজনীয় ডকুমেন্ট')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-medium text-[#0B1F3A] mb-6">
              {t(`Mandatory checklist for ${country.name_en}`, `${country.name_bn}-এর বাধ্যতামূলক চেকলিস্ট`)}
            </h2>
            <ul className="space-y-3">
              {country.requirements.map((req, idx) => (
                <li
                  key={req}
                  className="flex items-start gap-3.5 p-4 bg-white border border-slate-200 rounded-md text-sm text-slate-700 leading-relaxed"
                >
                  <span className="font-mono tabular-nums text-xs text-slate-500 mt-0.5">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 10 SEO & AI-Search Structured FAQs */}
        <section id="faqs" className="py-14">
          <div className="max-w-4xl">
            <p className="text-xs font-medium text-slate-500 mb-2">
              {t(
                `02. Frequently Asked Questions (${country.faqs.length} Verified Answers)`,
                `০২. সচরাচর জিজ্ঞাসিত প্রশ্নোত্তর (${country.faqs.length}টি উত্তর)`
              )}
            </p>
            <h2 className="text-2xl sm:text-3xl font-medium text-[#0B1F3A] mb-8">
              {t(
                `${country.name_en} Visa & Admission FAQs`,
                `${country.name_bn} ভিসা ও ভর্তি সংক্রান্ত প্রশ্নোত্তর`
              )}
            </h2>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
              {country.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.question_en}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-medium text-[#0B1F3A]">
                        <span className="font-mono text-xs text-slate-400 mr-2.5">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        {t(faq.question_en, faq.question_bn)}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed">
                        {t(faq.answer_en, faq.answer_bn)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
