'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileDown,
  GraduationCap,
  HelpCircle,
  Printer,
  Search,
  Wallet,
} from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import BrandMediaSurface from './BrandMediaSurface';
import { sanitizeExternalUrl } from '@/lib/security';
import {
  getAllCountryFaqs,
  resolveCountryVisaPrograms,
  summarizeCountryVisaTypes,
} from '@/lib/visaPrograms';
import { getVisaFieldConfig, getWorkVisaHighlights } from '@/lib/visaDomain';
import type { CountryFaq, CountryProgram } from '@/lib/types';

export function CountryDetailClient({
  country,
  otherCountries = [],
  initialVisaParam = '',
}: {
  country: CountryProgram;
  otherCountries?: CountryProgram[];
  initialVisaParam?: string;
}) {
  const { lang, t } = useLanguage();
  const visaPrograms = useMemo(() => resolveCountryVisaPrograms(country), [country]);

  const initialVisaId = useMemo(() => {
    if (!initialVisaParam) return visaPrograms[0]?.visa_id || '';
    const q = initialVisaParam.trim().toLowerCase();
    const matched = visaPrograms.find(
      (v) =>
        v.visa_id.toLowerCase() === q ||
        v.category.toLowerCase() === q ||
        v.label_en.toLowerCase() === q
    );
    return matched?.visa_id || visaPrograms[0]?.visa_id || '';
  }, [visaPrograms, initialVisaParam]);

  const [activeVisaId, setActiveVisaId] = useState<string>(initialVisaId);
  const [openFaqKeys, setOpenFaqKeys] = useState<string[]>(['visa-0', 'default-0']);
  const [faqQuery, setFaqQuery] = useState('');

  const activeVisa =
    visaPrograms.find((v) => v.visa_id === activeVisaId) || visaPrograms[0];

  const title = lang === 'bn' && country.name_bn ? country.name_bn : country.name_en;
  const summary =
    lang === 'bn' && country.short_summary_bn ? country.short_summary_bn : country.short_summary_en;
  const visaSummaryLabel = summarizeCountryVisaTypes(visaPrograms, lang);
  const totalFaqCount = getAllCountryFaqs(country).length;

  const activeVisaLabel = activeVisa
    ? lang === 'bn' && activeVisa.label_bn
      ? activeVisa.label_bn
      : activeVisa.label_en
    : country.visa_types;

  const activeVisaSummary = activeVisa
    ? lang === 'bn' && activeVisa.summary_bn
      ? activeVisa.summary_bn
      : activeVisa.summary_en
    : '';

  const activeVisaEligibility = activeVisa
    ? lang === 'bn' && activeVisa.eligibility_bn
      ? activeVisa.eligibility_bn
      : activeVisa.eligibility_en
    : '';

  const activeRequirements = activeVisa?.requirements?.length
    ? activeVisa.requirements
    : country.requirements;

  const brochureHref = sanitizeExternalUrl(activeVisa?.brochure_pdf_url || '');

  const filterList = (list: CountryFaq[], prefix: 'visa' | 'default') => {
    const q = faqQuery.trim().toLowerCase();
    return list
      .map((faq, idx) => ({ faq, key: `${prefix}-${idx}`, idx }))
      .filter(({ faq }) => {
        if (!q) return true;
        return (
          faq.question_en.toLowerCase().includes(q) ||
          faq.answer_en.toLowerCase().includes(q) ||
          (faq.question_bn || '').toLowerCase().includes(q) ||
          (faq.answer_bn || '').toLowerCase().includes(q)
        );
      });
  };

  const visaFaqs = useMemo(
    () => filterList(activeVisa?.faqs || [], 'visa'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeVisa, faqQuery]
  );

  const defaultFaqs = useMemo(
    () => filterList(country.faqs || [], 'default'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [country.faqs, faqQuery]
  );

  const allVisibleKeys = [...visaFaqs.map((f) => f.key), ...defaultFaqs.map((f) => f.key)];
  const allExpanded =
    allVisibleKeys.length > 0 && allVisibleKeys.every((k) => openFaqKeys.includes(k));

  const toggleFaqKey = (key: string) => {
    setOpenFaqKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleExpandAll = () => {
    setOpenFaqKeys(allExpanded ? [] : allVisibleKeys);
  };

  const handleSelectVisaTab = (visaId: string) => {
    setActiveVisaId(visaId);
    setOpenFaqKeys(['visa-0', 'default-0']);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('visa', visaId);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const applyHref = `/apply?country=${encodeURIComponent(country.name_en)}&visa=${encodeURIComponent(
    activeVisa?.label_en || ''
  )}`;

  const renderFaqAccordion = (items: { faq: CountryFaq; key: string; idx: number }[]) => (
    <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white overflow-hidden">
      {items.map(({ faq, key, idx }) => {
        const isOpen = openFaqKeys.includes(key);
        const q = lang === 'bn' && faq.question_bn ? faq.question_bn : faq.question_en;
        const a = lang === 'bn' && faq.answer_bn ? faq.answer_bn : faq.answer_en;
        return (
          <div key={key}>
            <button
              type="button"
              onClick={() => toggleFaqKey(key)}
              aria-expanded={isOpen}
              className="w-full min-h-[52px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F3E5C2]/20 transition-colors cursor-pointer"
            >
              <span className="text-sm sm:text-base font-medium text-[#0F1E36] leading-snug">
                <span className="font-mono text-xs text-[#9A6D14] mr-2.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                {q}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                  isOpen ? 'rotate-180 text-[#D49B2A]' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="px-5 sm:px-6 pb-5 pt-1 text-sm text-[#1E293B]/85 leading-relaxed pl-11 sm:pl-14">
                {a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Banner */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 lg:py-16">
          <Link
            href="/#countries"
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-[#1E293B]/70 hover:text-[#0F1E36] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            {t('All Destinations', 'সকল দেশসমূহ')}
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14]">
                {country.region} · {visaSummaryLabel}
              </p>
              <h1 className="text-3xl sm:text-5xl font-medium tracking-tight text-[#0F1E36] text-balance leading-[1.12]">
                {title} — {t('Complete Visa Guide', 'পূর্ণাঙ্গ ভিসা গাইড')}
              </h1>
              {summary && (
                <p className="text-base text-[#1E293B]/85 leading-relaxed max-w-2xl">{summary}</p>
              )}

              <div className="no-print flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={applyHref}
                  className="inline-flex min-h-[46px] items-center gap-2 px-6 py-3 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors shadow-xs"
                >
                  {t('Apply for', 'আবেদন করুন:')} {activeVisaLabel}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[46px] items-center gap-2 px-4 py-3 text-sm font-medium text-[#0F1E36] bg-white border border-slate-300 hover:bg-[#F3E5C2]/30 rounded-md transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#9A6D14]" aria-hidden="true" />
                  {t('Print Selected Checklist', 'চেকলিস্ট প্রিন্ট')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#F3E5C2] shadow-xs">
                <BrandMediaSurface
                  src={country.cover_image_url}
                  alt={country.name_en}
                  variant="country-hero"
                  priority
                  eyebrow={country.region}
                  title={title}
                  subtitle={visaSummaryLabel}
                  className="h-full w-full"
                />
              </div>
            </div>
          </div>

          {/* Interactive Visa Type Tabs */}
          {visaPrograms.length > 0 && (
            <div className="mt-10 pt-6 border-t border-slate-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                {t('Available Visa Categories in', 'উপলব্ধ ভিসা ক্যাটাগরি —')} {title} (
                {visaPrograms.length})
              </p>
              <div
                role="tablist"
                aria-label={t('Select visa category', 'ভিসা ক্যাটাগরি সিলেক্ট করুন')}
                className="flex flex-wrap items-center gap-2"
              >
                {visaPrograms.map((vp) => {
                  const isActive = vp.visa_id === activeVisa?.visa_id;
                  const label = lang === 'bn' && vp.label_bn ? vp.label_bn : vp.label_en;
                  return (
                    <button
                      key={vp.visa_id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectVisaTab(vp.visa_id)}
                      className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#0F1E36] text-[#F3E5C2] border-[#0F1E36] shadow-xs'
                          : 'bg-white text-[#0F1E36] border-slate-300 hover:border-[#D49B2A] hover:bg-[#F3E5C2]/25'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selected Visa Key Fact Strip */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeVisa?.visa_id || 'default'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="mt-6 rounded-xl border border-[#F3E5C2] bg-[#F8FAFC] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9A6D14]">
                    {t('Selected Visa Track', 'সিলেক্টেড ভিসা প্রোগ্রাম')}
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1E36] mt-0.5">
                    {activeVisaLabel}
                  </h2>
                </div>
                {brochureHref && (
                  <a
                    href={brochureHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F1E36] bg-[#F3E5C2]/40 border border-[#D49B2A]/50 hover:bg-[#F3E5C2]/70 rounded-md"
                  >
                    <FileDown className="w-4 h-4 text-[#9A6D14]" aria-hidden="true" />
                    {t('Download PDF Brochure', 'PDF চেকলিস্ট ডাউনলোড')}
                  </a>
                )}
              </div>

              {activeVisaSummary && (
                <p className="text-sm text-[#1E293B]/85 leading-relaxed">{activeVisaSummary}</p>
              )}

              {(() => {
                const fieldCfg = getVisaFieldConfig(activeVisa?.category || 'student');
                const workHighlights = getWorkVisaHighlights(activeVisa, lang);
                return (
                  <div className="space-y-4">
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-3 border-t border-slate-200/80">
                      <div className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-[#D49B2A] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <dt className="text-xs text-slate-500">
                            {lang === 'bn' ? fieldCfg.processingLabelBn : fieldCfg.processingLabelEn}
                          </dt>
                          <dd className="font-mono text-sm font-semibold text-[#0F1E36] mt-0.5">
                            {activeVisa?.processing_time || country.processing_time || '—'}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Wallet className="w-5 h-5 text-[#D49B2A] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <dt className="text-xs text-slate-500">
                            {lang === 'bn' ? fieldCfg.feeLabelBn : fieldCfg.feeLabelEn}
                          </dt>
                          <dd className="text-sm font-semibold text-[#0F1E36] mt-0.5">
                            {activeVisa?.fee_or_tuition || country.tuition_or_fee_range || '—'}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-[#D49B2A] shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <dt className="text-xs text-slate-500">
                            {lang === 'bn' ? fieldCfg.scheduleLabelBn : fieldCfg.scheduleLabelEn}
                          </dt>
                          <dd className="text-sm font-semibold text-[#0F1E36] mt-0.5">
                            {activeVisa?.intake_or_validity || country.intake_months || '—'}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    {workHighlights.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200/80">
                        {workHighlights.map((item) => (
                          <div key={item.key} className="rounded-xl border border-[#D49B2A]/40 bg-[#F3E5C2]/20 p-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A6D14]">
                              {item.label}
                            </p>
                            <p className="text-sm font-semibold text-[#0F1E36] mt-1">
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeVisaEligibility && (
                      <div className="pt-3 border-t border-slate-200/80 flex items-start gap-2.5 text-sm text-[#1E293B]">
                        <GraduationCap
                          className="w-5 h-5 text-[#0F1E36] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#9A6D14]">
                            {lang === 'bn' ? fieldCfg.eligibilityLabelBn : fieldCfg.eligibilityLabelEn}
                          </p>
                          <p className="mt-1 leading-relaxed">{activeVisaEligibility}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Main Content: Selected Visa Requirements + Per-Visa & Default Country FAQs */}
      <section className="py-14 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Selected Visa Requirements Checklist */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A6D14]">
                    {activeVisaLabel}
                  </p>
                  <h2 className="text-lg font-medium text-[#0F1E36] mt-0.5">
                    {t('Document Checklist', 'ডকুমেন্ট চেকলিস্ট')}
                  </h2>
                </div>
                <span className="font-mono text-xs text-slate-500">
                  {activeRequirements.length}
                </span>
              </div>

              {activeRequirements.length === 0 ? (
                <p className="text-sm text-slate-500">
                  {t(
                    'Checklist items are tailored during your counselling session.',
                    'কাউন্সেলিং সেশনে আপনার প্রোফাইল অনুযায়ী ডকুমেন্ট তালিকা প্রদান করা হবে।'
                  )}
                </p>
              ) : (
                <ul className="space-y-3">
                  {activeRequirements.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#1E293B] leading-relaxed"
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

              <div className="no-print pt-4 border-t border-slate-100 space-y-2.5">
                <Link
                  href={applyHref}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors"
                >
                  {t('Evaluate My Profile', 'আমার প্রোফাইল যাচাই করুন')}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Searchable Bilingual FAQ Sections: Per-Visa FAQs + Default Country FAQs */}
          <div className="lg:col-span-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14] mb-1">
                  {t('Frequently Asked Questions', 'সাধারণ জিজ্ঞাসা ও উত্তর')} ({totalFaqCount})
                </p>
                <h2 className="text-2xl font-medium text-[#0F1E36]">
                  {title} — {t('Visa & Country FAQs', 'ভিসা ও দেশভিত্তিক প্রশ্নোত্তর')}
                </h2>
              </div>

              {totalFaqCount > 0 && (
                <div className="no-print flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:flex-initial">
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
                      className="h-10 pl-8 pr-3 w-full sm:w-56 text-xs bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={toggleExpandAll}
                    className="h-10 px-3 text-xs font-medium text-[#1E293B] hover:text-[#0F1E36] bg-white border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {allExpanded
                      ? t('Collapse All', 'সব বন্ধ')
                      : t('Expand All', 'সব খুলুন')}
                  </button>
                </div>
              )}
            </div>

            {/* 1. Selected Visa Specific FAQs */}
            {visaFaqs.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F1E36] flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                  {activeVisaLabel} — {t('Specific FAQs', 'নির্দিষ্ট প্রশ্নোত্তর')} ({visaFaqs.length})
                </h3>
                {renderFaqAccordion(visaFaqs)}
              </div>
            )}

            {/* 2. Default Country-Wide FAQs */}
            {defaultFaqs.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F1E36] flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  {title} — {t('General Country FAQs', 'সাধারণ দেশভিত্তিক প্রশ্নোত্তর')} (
                  {defaultFaqs.length})
                </h3>
                {renderFaqAccordion(defaultFaqs)}
              </div>
            )}

            {visaFaqs.length === 0 && defaultFaqs.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                {totalFaqCount === 0
                  ? t(
                      'Detailed FAQs for this destination are being prepared.',
                      'এই গন্তব্যের বিস্তারিত প্রশ্নোত্তর হালনাগাদ করা হচ্ছে।'
                    )
                  : t(
                      'No FAQ matched your search keyword.',
                      'আপনার সার্চের সাথে কোনো প্রশ্ন মেলেনি।'
                    )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Active Destinations */}
      {otherCountries.length > 0 && (
        <section className="no-print py-12 bg-white border-t border-slate-200">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 space-y-6">
            <h2 className="text-xl font-medium text-[#0F1E36]">
              {t('Explore Other Active Destinations', 'অন্যান্য সক্রিয় গন্তব্যসমূহ দেখুন')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {otherCountries.map((other) => (
                <Link
                  key={other.slug}
                  href={`/countries/${other.slug}`}
                  className="group p-5 bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#D49B2A]/60 rounded-xl transition-all space-y-2"
                >
                  <p className="text-xs text-slate-500">{other.region}</p>
                  <h3 className="font-serif text-lg font-medium text-[#0F1E36] group-hover:text-[#9A6D14] transition-colors">
                    {lang === 'bn' && other.name_bn ? other.name_bn : other.name_en}
                  </h3>
                  <p className="text-xs text-[#1E293B]/80 line-clamp-2">
                    {summarizeCountryVisaTypes(resolveCountryVisaPrograms(other), lang)}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A6D14] pt-1">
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
