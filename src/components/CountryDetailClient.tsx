'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Printer,
  Search,
  Wallet,
} from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import type { CountryProgram } from '@/lib/types';

export function CountryDetailClient({
  country,
  otherCountries = [],
}: {
  country: CountryProgram;
  otherCountries?: CountryProgram[];
}) {
  const { lang, t } = useLanguage();
  const [openIndices, setOpenIndices] = useState<number[]>([0]);
  const [faqQuery, setFaqQuery] = useState('');

  const title = lang === 'bn' && country.name_bn ? country.name_bn : country.name_en;
  const summary =
    lang === 'bn' && country.short_summary_bn ? country.short_summary_bn : country.short_summary_en;

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return country.faqs
      .map((faq, idx) => ({ faq, idx }))
      .filter(({ faq }) => {
        if (!q) return true;
        return (
          faq.question_en.toLowerCase().includes(q) ||
          faq.answer_en.toLowerCase().includes(q) ||
          (faq.question_bn || '').toLowerCase().includes(q) ||
          (faq.answer_bn || '').toLowerCase().includes(q)
        );
      });
  }, [country.faqs, faqQuery]);

  const toggleIdx = (idx: number) => {
    setOpenIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const allExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every(({ idx }) => openIndices.includes(idx));

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenIndices([]);
    } else {
      setOpenIndices(filteredFaqs.map(({ idx }) => idx));
    }
  };

  return (
    <div className="bg-[#F8F9FA]">
      {/* Hero Banner */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12 lg:py-16">
          <Link
            href="/#countries"
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            {t('All Destinations', 'সকল দেশসমূহ')}
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-medium tracking-wider uppercase text-[#1D4ED8]">
                {country.region} · {country.visa_types}
              </p>
              <h1 className="text-3xl sm:text-5xl font-medium tracking-tight text-[#0B1F3A] text-balance leading-[1.12]">
                {title} — {t('Study & Work Visa Guide', 'স্টাডি ও ওয়ার্ক ভিসা গাইড')}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">{summary}</p>

              <div className="no-print flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/apply?country=${encodeURIComponent(country.name_en)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors"
                >
                  {t('Free Assessment for', 'ফ্রি অ্যাসেসমেন্ট:')} {title}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  {t('Print Checklist', 'চেকলিস্ট প্রিন্ট')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-xs">
                <Image
                  src={country.cover_image_url || '/images/hero-consultancy.jpg'}
                  alt={country.name_en}
                  fill
                  priority
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Key Fact Strip */}
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-10 pt-8 border-t border-slate-200">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500">{t('Processing Time', 'প্রসেসিং সময়')}</dt>
                <dd className="font-mono text-sm font-semibold text-[#0B1F3A] mt-0.5">
                  {country.processing_time || '—'}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Wallet className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500">
                  {t('Tuition / Financial Requirement', 'টিউশন / আর্থিক চাহিদা')}
                </dt>
                <dd className="text-sm font-semibold text-[#0B1F3A] mt-0.5">
                  {country.tuition_or_fee_range || '—'}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <dt className="text-xs text-slate-500">{t('Major Intakes', 'প্রধান ইনটেক')}</dt>
                <dd className="text-sm font-semibold text-[#0B1F3A] mt-0.5">
                  {country.intake_months || '—'}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Content: Requirements + Searchable FAQ */}
      <section className="py-14 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Requirements Checklist */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-medium text-[#0B1F3A]">
                  {t('Document & Eligibility Checklist', 'ডকুমেন্ট ও যোগ্যতার চেকলিস্ট')}
                </h2>
                <span className="font-mono text-xs text-slate-500">
                  {country.requirements.length}
                </span>
              </div>
              {country.requirements.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {t(
                    'Checklist items are tailored during your counselling session.',
                    'কাউন্সেলিং সেশনে আপনার প্রোফাইল অনুযায়ী ডকুমেন্ট তালিকা প্রদান করা হবে।'
                  )}
                </p>
              ) : (
                <ul className="space-y-3">
                  {country.requirements.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#16A34A] shrink-0 mt-1"
                        aria-hidden="true"
                      />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="no-print pt-4 border-t border-slate-100">
                <Link
                  href={`/apply?country=${encodeURIComponent(country.name_en)}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md transition-colors"
                >
                  {t('Evaluate My Profile', 'আমার প্রোফাইল যাচাই করুন')}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Searchable Bilingual FAQ Accordion */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-wider uppercase text-[#1D4ED8] mb-1">
                  {t('Frequently Asked Questions', 'সাধারণ জিজ্ঞাসা ও উত্তর')} ({country.faqs.length})
                </p>
                <h2 className="text-2xl font-medium text-[#0B1F3A]">
                  {title} — {t('Visa Requirements & Compliance', 'ভিসা ও নিয়মাবলি')}
                </h2>
              </div>

              {country.faqs.length > 0 && (
                <div className="no-print flex items-center gap-2">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={faqQuery}
                      onChange={(e) => setFaqQuery(e.target.value)}
                      aria-label={t('Search FAQs', 'প্রশ্ন খুঁজুন')}
                      placeholder={t('Search questions...', 'প্রশ্ন খুঁজুন...')}
                      className="h-9 pl-8 pr-3 w-48 sm:w-56 text-xs bg-white border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={toggleExpandAll}
                    className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] bg-white border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {allExpanded
                      ? t('Collapse All', 'সব বন্ধ')
                      : t('Expand All', 'সব খুলুন')}
                  </button>
                </div>
              )}
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                {country.faqs.length === 0
                  ? t(
                      'Detailed FAQs for this destination are being prepared.',
                      'এই গন্তব্যের বিস্তারিত প্রশ্নোত্তর হালনাগাদ করা হচ্ছে।'
                    )
                  : t(
                      'No FAQ matched your search keyword.',
                      'আপনার সার্চের সাথে কোনো প্রশ্ন মেলেনি।'
                    )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
                {filteredFaqs.map(({ faq, idx }) => {
                  const isOpen = openIndices.includes(idx);
                  const q = lang === 'bn' && faq.question_bn ? faq.question_bn : faq.question_en;
                  const a = lang === 'bn' && faq.answer_bn ? faq.answer_bn : faq.answer_en;
                  return (
                    <div key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleIdx(idx)}
                        aria-expanded={isOpen}
                        className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <span className="text-sm sm:text-base font-medium text-[#0B1F3A] leading-snug">
                          <span className="font-mono text-xs text-slate-400 mr-2.5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                            isOpen ? 'rotate-180 text-[#1D4ED8]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed pl-12 sm:pl-14">
                          {a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Active Destinations */}
      {otherCountries.length > 0 && (
        <section className="no-print py-12 bg-white border-t border-slate-200">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10 space-y-6">
            <h2 className="text-xl font-medium text-[#0B1F3A]">
              {t('Explore Other Active Destinations', 'অন্যান্য সক্রিয় গন্তব্যসমূহ দেখুন')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {otherCountries.map((other) => (
                <Link
                  key={other.slug}
                  href={`/countries/${other.slug}`}
                  className="group p-5 bg-[#F8F9FA] hover:bg-white border border-slate-200 hover:border-[#0B1F3A]/40 rounded-xl transition-all space-y-2"
                >
                  <p className="text-xs text-slate-500">{other.region}</p>
                  <h3 className="font-serif text-lg font-medium text-[#0B1F3A] group-hover:text-[#1D4ED8] transition-colors">
                    {lang === 'bn' && other.name_bn ? other.name_bn : other.name_en}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{other.visa_types}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] pt-1">
                    {t('View Guide', 'গাইড দেখুন')}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
