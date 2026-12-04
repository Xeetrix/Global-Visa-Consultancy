'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import BrandMediaSurface from './BrandMediaSurface';
import EligibilityScorer from './EligibilityScorer';
import { BRAND_NAME_BN, BRAND_NAME_EN } from '@/lib/brand';
import {
  VISA_TYPE_PRESETS,
  countrySupportsVisaCategory,
  getAllCountryFaqs,
  resolveCountryVisaPrograms,
  summarizeCountryVisaTypes,
} from '@/lib/visaPrograms';
import { resolveCountryCardSecondMetric } from '@/lib/visaDomain';
import type {
  BlogPost,
  CountryProgram,
  NoticeItem,
  SiteSettings,
  SuccessStory,
  VisaCategoryKey,
} from '@/lib/types';

interface HomeClientProps {
  settings: SiteSettings;
  countries: CountryProgram[];
  notices: NoticeItem[];
  blogs: BlogPost[];
  successStories: SuccessStory[];
}

export function HomeClient({
  settings,
  countries,
  notices,
  blogs,
  successStories,
}: HomeClientProps) {
  const { lang, t } = useLanguage();
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [visaFilter, setVisaFilter] = useState<'all' | VisaCategoryKey>('all');
  const [countrySearch, setCountrySearch] = useState('');

  const companyName =
    (lang === 'bn' && settings.company_name_bn ? settings.company_name_bn : settings.company_name) ||
    t(BRAND_NAME_EN, BRAND_NAME_BN);
  const taglineText =
    lang === 'bn' && settings.tagline_bn ? settings.tagline_bn : settings.tagline;
  const heroTitle =
    (lang === 'bn' && settings.hero_title_bn ? settings.hero_title_bn : settings.hero_title) ||
    t('Transparent Study & Work Visa Advisory', 'স্বচ্ছ স্টাডি ও ওয়ার্ক ভিসা কনসালটেন্সি');
  const heroSubtitle =
    (lang === 'bn' && settings.hero_subtitle_bn
      ? settings.hero_subtitle_bn
      : settings.hero_subtitle) ||
    t(
      'Verified documentation, structured embassy filing, cash-free official receipts, and live passport file status tracking.',
      'নির্ভুল ডকুমেন্টেশন, স্বচ্ছ দূতাবাস ফাইলিং, ক্যাশ-ফ্রি অফিশিয়াল রিসিট এবং লাইভ পাসপোর্ট স্ট্যাটাস ট্র্যাকিং।'
    );
  const addressText =
    lang === 'bn' && settings.address_bn ? settings.address_bn : settings.address;
  const hoursText =
    lang === 'bn' && settings.office_hours_bn ? settings.office_hours_bn : settings.office_hours;

  // Dynamic stats — only render metrics that have a real value in Settings
  const stats = [
    {
      value: settings.stat_1_value,
      label: lang === 'bn' ? settings.stat_1_label_bn : settings.stat_1_label_en,
    },
    {
      value: settings.stat_2_value,
      label: lang === 'bn' ? settings.stat_2_label_bn : settings.stat_2_label_en,
    },
    {
      value: settings.stat_3_value,
      label: lang === 'bn' ? settings.stat_3_label_bn : settings.stat_3_label_en,
    },
    {
      value: settings.stat_4_value,
      label: lang === 'bn' ? settings.stat_4_label_bn : settings.stat_4_label_en,
    },
  ].filter((s) => Boolean(s.value && s.value.trim()));

  // Dynamically extract distinct regions
  const regions = useMemo(() => {
    const unique = Array.from(
      new Set(countries.map((c) => c.region.trim()).filter(Boolean))
    );
    return ['All', ...unique];
  }, [countries]);

  // Distinct visa categories available across active countries
  const activeVisaCategories = useMemo(() => {
    const present = new Set<VisaCategoryKey>();
    for (const c of countries) {
      for (const vp of resolveCountryVisaPrograms(c)) {
        present.add(vp.category);
      }
    }
    return VISA_TYPE_PRESETS.filter((p) => present.has(p.category));
  }, [countries]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return countries.filter((c) => {
      if (regionFilter !== 'All' && c.region.trim() !== regionFilter) return false;
      if (visaFilter !== 'all' && !countrySupportsVisaCategory(c, visaFilter)) return false;
      if (!q) return true;
      const visas = resolveCountryVisaPrograms(c);
      const visaLabels = visas.map((v) => `${v.label_en} ${v.label_bn}`).join(' ').toLowerCase();
      return (
        c.name_en.toLowerCase().includes(q) ||
        c.name_bn.toLowerCase().includes(q) ||
        c.visa_types.toLowerCase().includes(q) ||
        visaLabels.includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.intake_months.toLowerCase().includes(q)
      );
    });
  }, [countries, regionFilter, visaFilter, countrySearch]);

  const processSteps = [
    {
      num: '01',
      title: t('Eligibility Audit', 'যোগ্যতা ও প্রোফাইল যাচাই'),
      desc: t(
        'Academic, language, and financial evaluation matched against current embassy circulars.',
        'সাম্প্রতিক দূতাবাস সার্কুলার অনুযায়ী একাডেমিক, ভাষা ও আর্থিক যোগ্যতা বিশ্লেষণ।'
      ),
    },
    {
      num: '02',
      title: t('Dossier & Legalization', 'ডসিয়ার ও সত্যায়ন প্রস্তুতি'),
      desc: t(
        'Structured checklist tracking for university admission, apostille, and sponsor compliance.',
        'ভর্তি, অ্যাপোস্টিল ও স্পনসর ডকুমেন্টের ধাপে ধাপে চেকলিস্ট ভেরিফিকেশন।'
      ),
    },
    {
      num: '03',
      title: t('Embassy Submission', 'দূতাবাস ফাইলিং ও বায়োমেট্রিক্স'),
      desc: t(
        'Verified digital receipting (bKash & Bank only) and mock interview coaching before filing.',
        'শতভাগ ক্যাশ-ফ্রি ভেরিফায়েড রিসিট এবং দূতাবাস ইন্টারভিউ প্রস্তুতি।'
      ),
    },
    {
      num: '04',
      title: t('Grant & Pre-Departure', 'ভিসা গ্র্যান্ট ও প্রি-ডিপার্চার'),
      desc: t(
        'Live 8-stage adaptive file tracking from passport collection through arrival orientation.',
        'পাসপোর্ট সংগ্রহ থেকে ফ্লাইট ও প্রি-ডিপার্চার ব্রিফিং পর্যন্ত লাইভ ৮-ধাপের ট্র্যাকিং।'
      ),
    },
  ];

  const pinnedNotice = notices.find((n) => n.is_pinned) || notices[0];

  return (
    <div className="bg-[#F8FAFC]">
      {/* Pinned Top Notice Strip */}
      {pinnedNotice && (
        <div className="bg-[#091324] text-white border-b border-[#D49B2A]/30">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-2.5 flex items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-3.5 h-3.5 text-[#D49B2A] shrink-0" aria-hidden="true" />
              <span className="font-mono text-[11px] text-[#F3E5C2]/80 shrink-0 hidden sm:inline">
                {pinnedNotice.publish_date}
              </span>
              <span className="truncate font-medium">
                {lang === 'bn' && pinnedNotice.title_bn
                  ? pinnedNotice.title_bn
                  : pinnedNotice.title_en}
              </span>
            </div>
            <Link
              href="/notices"
              className="shrink-0 inline-flex items-center gap-1 text-[#F3E5C2] hover:text-[#D49B2A] underline underline-offset-4"
            >
              {t('All Notices', 'সব নোটিশ')}
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section — Editorial Asymmetric Split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-12 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="lg:col-span-6 space-y-6"
            >
              {taglineText && (
                <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14]">
                  {taglineText}
                </p>
              )}

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-medium tracking-tight text-[#0F1E36] leading-[1.1] text-balance">
                {heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-[#1E293B]/85 leading-relaxed max-w-xl">
                {heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/apply"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors shadow-xs"
                >
                  {t('Start Free Eligibility Check', 'ফ্রি যোগ্যতা যাচাই শুরু করুন')}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/track"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-[#0F1E36] bg-white hover:bg-[#F3E5C2]/30 border border-[#0F1E36]/20 rounded-md transition-colors"
                >
                  <FileSearch className="w-4 h-4 text-[#9A6D14]" aria-hidden="true" />
                  {t('Track Existing File', 'ফাইল স্ট্যাটাস দেখুন')}
                </Link>
              </div>

              <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#1E293B]/75">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                  {t('100% Cash-Free bKash & Bank Receipts', '১০০% ক্যাশ-ফ্রি বিকাশ ও ব্যাংক রিসিট')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                  {t('Direct Embassy Compliance', 'দূতাবাস কমপ্লায়েন্স অনুসরণ')}
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: 'easeOut' }}
              className="lg:col-span-6"
            >
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#F3E5C2] shadow-sm">
                <BrandMediaSurface
                  src={settings.hero_image_url}
                  alt={companyName}
                  variant="hero"
                  priority
                  eyebrow={taglineText || t(BRAND_NAME_EN, BRAND_NAME_BN)}
                  title={companyName}
                  subtitle={
                    addressText ||
                    t(
                      'Study, Work, Tourist, Business & Family Visa Advisory',
                      'স্টাডি, ওয়ার্ক, টুরিস্ট, বিজনেস ও ফ্যামিলি ভিসা সেবা'
                    )
                  }
                  className="h-full w-full"
                  imageOverlay={
                    addressText || hoursText ? (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#091324]/92 via-[#091324]/50 to-transparent p-6 text-white">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          {addressText && (
                            <span className="inline-flex items-center gap-1.5 font-medium">
                              <MapPin className="w-3.5 h-3.5 text-[#D49B2A] shrink-0" aria-hidden="true" />
                              <span className="line-clamp-1">{addressText}</span>
                            </span>
                          )}
                          {hoursText && (
                            <span className="text-[#F3E5C2] font-mono text-[11px]">{hoursText}</span>
                          )}
                        </div>
                      </div>
                    ) : undefined
                  }
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Dynamic Quantitative Proof Strip */}
      {stats.length > 0 && (
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10">
            <div
              className={`grid grid-cols-2 ${
                stats.length === 1
                  ? 'lg:grid-cols-1'
                  : stats.length === 2
                  ? 'lg:grid-cols-2'
                  : stats.length === 3
                  ? 'lg:grid-cols-3'
                  : 'lg:grid-cols-4'
              } gap-8`}
            >
              {stats.map((stat, idx) => (
                <div
                  key={`${stat.label}-${idx}`}
                  className="border-t-2 border-[#D49B2A]/60 pt-4"
                >
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#0F1E36]">
                    {stat.value}
                  </p>
                  <p className="text-xs sm:text-sm text-[#1E293B]/75 mt-1.5 leading-snug">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Interactive Destination Programs with Visa Type + Region Filters */}
      {countries.length > 0 && (
        <section id="countries" className="py-16 lg:py-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14] mb-2">
                  {t('Active Destination Programs', 'সক্রিয় গন্তব্য ও ভিসা প্রোগ্রাম')}
                </p>
                <h2 className="text-2xl sm:text-4xl font-medium tracking-tight text-[#0F1E36] text-balance">
                  {t(
                    'Explore Countries by Visa Category',
                    'দেশ ও ভিসা ক্যাটাগরি অনুযায়ী পূর্ণাঙ্গ গাইড'
                  )}
                </h2>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    aria-label={t('Filter destination programs', 'ভিসা গন্তব্য খুঁজুন')}
                    placeholder={t('Search country or visa...', 'দেশ বা ভিসার ধরন খুঁজুন...')}
                    className="h-11 pl-9 pr-3 w-full sm:w-64 text-sm bg-white border border-slate-300 rounded-md text-[#1E293B] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Visa Category Filter Tabs + Region Filter */}
            <div className="space-y-3 mb-8 border-b border-slate-200 pb-4">
              {activeVisaCategories.length > 0 && (
                <div
                  role="tablist"
                  aria-label={t('Filter destinations by visa type', 'ভিসার ধরন অনুযায়ী ফিল্টার')}
                  className="flex flex-wrap items-center gap-2"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={visaFilter === 'all'}
                    onClick={() => setVisaFilter('all')}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      visaFilter === 'all'
                        ? 'bg-[#D49B2A] text-[#091324]'
                        : 'bg-white text-[#1E293B] border border-slate-200 hover:border-[#D49B2A]'
                    }`}
                  >
                    {t('All Visa Types', 'সব ধরনের ভিসা')}
                  </button>
                  {activeVisaCategories.map((preset) => {
                    const active = visaFilter === preset.category;
                    return (
                      <button
                        key={preset.category}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setVisaFilter(preset.category)}
                        className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#D49B2A] text-[#091324]'
                            : 'bg-white text-[#1E293B] border border-slate-200 hover:border-[#D49B2A]'
                        }`}
                      >
                        {lang === 'bn' ? preset.label_bn : preset.label_en}
                      </button>
                    );
                  })}
                </div>
              )}

              {regions.length > 2 && (
                <div
                  role="tablist"
                  aria-label={t('Filter destinations by region', 'অঞ্চল অনুযায়ী গন্তব্য')}
                  className="flex flex-wrap items-center gap-2"
                >
                  {regions.map((region) => {
                    const active = regionFilter === region;
                    return (
                      <button
                        key={region}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setRegionFilter(region)}
                        className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0F1E36] text-white'
                            : 'bg-transparent text-[#1E293B]/75 border border-slate-200 hover:border-[#0F1E36] hover:text-[#0F1E36]'
                        }`}
                      >
                        {region === 'All' ? t('All Regions', 'সব অঞ্চল') : region}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {filteredCountries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-[#1E293B]/80">
                  {t(
                    'No destination matched your filter. Reset filters to view all active programs.',
                    'আপনার সার্চের সাথে কোনো গন্তব্য মেলেনি। সব প্রোগ্রাম দেখতে ফিল্টার রিসেট করুন।'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRegionFilter('All');
                    setVisaFilter('all');
                    setCountrySearch('');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-[#0F1E36] bg-[#F3E5C2]/40 border border-[#D49B2A]/50 rounded-md hover:bg-[#F3E5C2]/70 cursor-pointer"
                >
                  {t('Reset Filters', 'ফিল্টার রিসেট করুন')}
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 md:grid-cols-2 ${
                  filteredCountries.length === 2 || filteredCountries.length === 4
                    ? 'lg:grid-cols-2'
                    : 'lg:grid-cols-3'
                } gap-6`}
              >
                {filteredCountries.map((country) => {
                  const visas = resolveCountryVisaPrograms(country);
                  const visaSummary = summarizeCountryVisaTypes(visas, lang);
                  const totalFaqs = getAllCountryFaqs(country).length;
                  const matchingVisa =
                    visaFilter !== 'all'
                      ? visas.find((v) => v.category === visaFilter) || visas[0]
                      : visas[0];
                  const detailHref =
                    visaFilter !== 'all' && matchingVisa
                      ? `/countries/${country.slug}?visa=${encodeURIComponent(matchingVisa.visa_id)}`
                      : `/countries/${country.slug}`;
                  const applyHref = matchingVisa
                    ? `/apply?country=${encodeURIComponent(country.name_en)}&visa=${encodeURIComponent(matchingVisa.label_en)}`
                    : `/apply?country=${encodeURIComponent(country.name_en)}`;

                  return (
                    <article
                      key={country.slug}
                      className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#D49B2A]/70 hover:shadow-md transition-all duration-200"
                    >
                      <div className="relative h-52 w-full overflow-hidden">
                        <BrandMediaSurface
                          src={country.cover_image_url}
                          alt={country.name_en}
                          variant="country-card"
                          eyebrow={country.region}
                          title={
                            lang === 'bn' && country.name_bn ? country.name_bn : country.name_en
                          }
                          subtitle={visaSummary}
                          className="h-full w-full"
                          imageOverlay={
                            <>
                              <div className="absolute inset-0 bg-gradient-to-t from-[#091324]/85 via-[#091324]/20 to-transparent pointer-events-none" />
                              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2 text-white">
                                <div>
                                  <p className="text-[11px] uppercase tracking-wider text-[#F3E5C2]">
                                    {country.region}
                                  </p>
                                  <h3 className="font-serif text-xl font-semibold leading-tight">
                                    {lang === 'bn' && country.name_bn
                                      ? country.name_bn
                                      : country.name_en}
                                  </h3>
                                </div>
                                <span className="font-mono text-[11px] text-[#F3E5C2]/90 shrink-0">
                                  {visas.length} {t('Visas', 'ভিসা')} · {totalFaqs} FAQs
                                </span>
                              </div>
                            </>
                          }
                        />
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <p className="font-semibold text-[#9A6D14] line-clamp-1">
                              {visaSummary}
                            </p>
                            {!country.cover_image_url && (
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                {totalFaqs} FAQs
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-[#1E293B]/80 leading-relaxed line-clamp-3">
                            {lang === 'bn' && country.short_summary_bn
                              ? country.short_summary_bn
                              : country.short_summary_en}
                          </p>

                          <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                            <div>
                              <dt className="text-slate-500 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#D49B2A]" aria-hidden="true" />
                                {t('Processing', 'প্রসেসিং')}
                              </dt>
                              <dd className="font-mono font-medium text-[#0F1E36] mt-0.5 truncate">
                                {matchingVisa?.processing_time || country.processing_time || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate-500 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#D49B2A]" aria-hidden="true" />
                                {(() => {
                                  const secondMetric = resolveCountryCardSecondMetric(
                                    matchingVisa,
                                    country.intake_months,
                                    lang
                                  );
                                  return secondMetric.label;
                                })()}
                              </dt>
                              <dd className="font-medium text-[#0F1E36] mt-0.5 truncate">
                                {(() => {
                                  const secondMetric = resolveCountryCardSecondMetric(
                                    matchingVisa,
                                    country.intake_months,
                                    lang
                                  );
                                  return secondMetric.value;
                                })()}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                          <Link
                            href={detailHref}
                            className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#0F1E36] group-hover:text-[#9A6D14] transition-colors"
                          >
                            {t('Visas & Checklist', 'ভিসা ও চেকলিস্ট')}
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                          <Link
                            href={applyHref}
                            className="text-xs font-semibold text-[#9A6D14] hover:text-[#0F1E36]"
                          >
                            {t('Apply →', 'আবেদন →')}
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Interactive 60-Second Visa Readiness Scorer */}
      <EligibilityScorer countries={countries} />

      {/* Transparent 4-Step Advisory Workflow */}
      <section className="py-16 lg:py-20 bg-white border-y border-slate-200">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9A6D14] mb-2">
              {t('How We Process Every File', 'আমাদের ৪ ধাপের স্বচ্ছ প্রক্রিয়া')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#0F1E36] text-balance">
              {t(
                'Structured compliance from first assessment to departure.',
                'প্রাথমিক যাচাই থেকে ফ্লাইট পর্যন্ত প্রতিটি ধাপে স্বচ্ছ তদারকি।'
              )}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {processSteps.map((step) => (
              <div key={step.num} className="space-y-3 border-t-2 border-[#F3E5C2] pt-5">
                <span className="font-mono text-xs font-semibold text-[#9A6D14]">
                  STEP {step.num}
                </span>
                <h3 className="text-lg font-medium text-[#0F1E36]">{step.title}</h3>
                <p className="text-sm text-[#1E293B]/80 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Visa Success Stories */}
      {successStories.length > 0 && (
        <section className="py-16 lg:py-24 bg-[#F8FAFC] border-b border-slate-200">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-[#16A34A] mb-2">
                  {t('Verified Visa Approvals', 'ভেরিফায়েড ভিসা অনুমোদন')}
                </p>
                <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-[#0F1E36]">
                  {t(
                    'Recent Visa Grants Across Active Destinations',
                    'সক্রিয় গন্তব্যগুলোতে সাম্প্রতিক ভিসা সাফল্য'
                  )}
                </h2>
              </div>
              <Link
                href="/apply"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A6D14] hover:text-[#0F1E36] hover:underline"
              >
                {t('Start Your Application', 'আপনার আবেদন শুরু করুন')}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {successStories.slice(0, 6).map((story) => (
                <article
                  key={story.id}
                  className="bg-white border border-slate-200 hover:border-[#F3E5C2] rounded-xl p-6 flex flex-col justify-between space-y-5 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#16A34A]">{story.visa_type}</span>
                      <span className="font-mono text-slate-500">{story.approval_days}</span>
                    </div>
                    <p className="text-sm text-[#1E293B] leading-relaxed">
                      &ldquo;
                      {lang === 'bn' && story.quote_bn ? story.quote_bn : story.quote_en}
                      &rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
                    <BrandMediaSurface
                      src={story.photo_url}
                      alt={story.applicant_name}
                      title={story.applicant_name}
                      variant="avatar"
                      className="w-10 h-10 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F1E36] truncate">
                        {story.applicant_name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {lang === 'bn' && story.country_name_bn
                          ? story.country_name_bn
                          : story.country_name_en}
                        {story.institution ? ` · ${story.institution}` : ''}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Notices & Immigration Guides */}
      {(notices.length > 0 || blogs.length > 0) && (
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
            {notices.length > 0 && (
              <div className={`${blogs.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-5`}>
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                    <h2 className="text-xl font-medium text-[#0F1E36]">
                      {t('Official Notices', 'অফিশিয়াল নোটিশ')}
                    </h2>
                  </div>
                  <Link href="/notices" className="text-xs font-semibold text-[#9A6D14] hover:underline">
                    {t('View All', 'সব দেখুন')}
                  </Link>
                </div>

                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-[#F8FAFC]">
                  {notices.slice(0, 4).map((notice) => (
                    <div key={notice.notice_id} className="p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-semibold text-[#9A6D14]">{notice.category}</span>
                        <span className="font-mono">{notice.publish_date}</span>
                      </div>
                      <h3 className="text-base font-medium text-[#0F1E36] leading-snug">
                        {lang === 'bn' && notice.title_bn ? notice.title_bn : notice.title_en}
                      </h3>
                      <p className="text-xs text-[#1E293B]/80 leading-relaxed line-clamp-2">
                        {lang === 'bn' && notice.summary_bn ? notice.summary_bn : notice.summary_en}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {blogs.length > 0 && (
              <div className={`${notices.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                    <h2 className="text-xl font-medium text-[#0F1E36]">
                      {t('Immigration Guides & Insights', 'ইমিগ্রেশন গাইড ও ব্লগ')}
                    </h2>
                  </div>
                  <Link href="/blog" className="text-xs font-semibold text-[#9A6D14] hover:underline">
                    {t('All Articles', 'সব আর্টিকেল')}
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {blogs.slice(0, 4).map((post) => (
                    <Link
                      key={post.slug}
                      href={`/blog/${post.slug}`}
                      className="group border border-slate-200 rounded-xl p-5 bg-white hover:border-[#D49B2A]/60 hover:shadow-sm transition-all flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-[#9A6D14]">{post.category}</span>
                          <span className="font-mono">{post.published_at}</span>
                        </div>
                        <h3 className="text-base font-medium text-[#0F1E36] group-hover:text-[#9A6D14] transition-colors leading-snug">
                          {lang === 'bn' && post.title_bn ? post.title_bn : post.title_en}
                        </h3>
                        <p className="text-xs text-[#1E293B]/80 leading-relaxed line-clamp-3">
                          {lang === 'bn' && post.excerpt_bn ? post.excerpt_bn : post.excerpt_en}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F1E36] group-hover:text-[#9A6D14]">
                        {t('Read Guide', 'বিস্তারিত পড়ুন')}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Bottom Institutional CTA Band — Deep Satin Navy + Warm Amber Gold CTA */}
      <section className="bg-[#091324] text-white border-t border-[#D49B2A]/35">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-white">
              {t(
                'Ready to evaluate your study or work visa profile?',
                'আপনার স্টাডি বা ওয়ার্ক ভিসার যোগ্যতা যাচাই করতে প্রস্তুত?'
              )}
            </h2>
            <p className="text-sm text-[#F3E5C2]/80 leading-relaxed">
              {t(
                'Receive an honest eligibility assessment, transparent fee structure, and a live 8-stage file tracking ID.',
                'সঠিক যোগ্যতা যাচাই, স্বচ্ছ ফি কাঠামো এবং লাইভ ৮-ধাপের ফাইল ট্র্যাকিং আইডি পান।'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/apply"
              className="inline-flex min-h-[46px] items-center gap-2 px-6 py-3 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors shadow-xs"
            >
              {t('Book Free Assessment', 'ফ্রি অ্যাসেসমেন্ট বুক করুন')}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/track"
              className="inline-flex min-h-[46px] items-center gap-2 px-5 py-3 text-sm font-medium text-[#F3E5C2] border border-[#F3E5C2]/30 hover:bg-[#0F1E36] rounded-md transition-colors"
            >
              {t('Track File', 'ফাইল ট্র্যাক')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
