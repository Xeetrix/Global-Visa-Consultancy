'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { ResilientImage } from './ResilientImage';
import { AssessmentForm } from './AssessmentForm';
import type {
  BlogPost,
  CountryProgram,
  NoticeItem,
  SiteSettings,
  SuccessStory,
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
  const { t } = useLanguage();
  const [regionFilter, setRegionFilter] = useState<string>('All');

  const regions = useMemo(() => {
    const set = new Set(countries.map((c) => c.region).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [countries]);

  const visibleCountries = useMemo(() => {
    if (regionFilter === 'All') return countries;
    return countries.filter((c) => c.region === regionFilter);
  }, [countries, regionFilter]);

  const metrics = [
    {
      value: settings.stat_1_value || '98.2%',
      label: t(settings.stat_1_label_en, settings.stat_1_label_bn),
    },
    {
      value: settings.stat_2_value || `${countries.length}+`,
      label: t(settings.stat_2_label_en, settings.stat_2_label_bn),
    },
    {
      value: settings.stat_3_value || '10 Stages',
      label: t(settings.stat_3_label_en, settings.stat_3_label_bn),
    },
    {
      value: settings.stat_4_value || '100%',
      label: t(settings.stat_4_label_en, settings.stat_4_label_bn),
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-5">
                  {t(settings.tagline, settings.tagline_bn)} · {t(settings.office_hours, settings.office_hours_bn)}
                </p>
                <h1 className="text-[clamp(2.2rem,3.9vw,3.5rem)] font-medium leading-[1.09] tracking-tight text-[#0B1F3A] mb-6">
                  {t(settings.hero_title, settings.hero_title_bn)}
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[56ch] mb-8">
                  {t(settings.hero_subtitle, settings.hero_subtitle_bn)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#assessment"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] transition-colors rounded-md whitespace-nowrap shrink-0"
                >
                  {t('Start Free Assessment', 'ফ্রি অ্যাসেসমেন্ট শুরু করুন')}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <Link
                  href="/track"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-[#0B1F3A] bg-white border border-slate-300 hover:border-slate-400 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  {t('Track File by Passport', 'পাসপোর্ট দিয়ে ফাইল ট্র্যাক')}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-lg overflow-hidden border border-slate-200 bg-[#0B1F3A]">
                <ResilientImage
                  src={settings.hero_image_url || '/images/hero-consultancy.jpg'}
                  alt={`${settings.company_name} advisory office`}
                  fallbackTitle={settings.company_name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1F3A]/85 via-[#0B1F3A]/40 to-transparent px-6 py-5">
                  <p className="text-xs text-white/90 font-medium">
                    {t(settings.address, settings.address_bn)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column quantitative proof strip */}
          <div className="mt-14 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {metrics.map((m, idx) => (
              <div key={`${idx}-${m.value}`} className="space-y-1.5">
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#0B1F3A] tracking-tight">
                  {m.value}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-snug">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 01. Destination Countries (Asymmetric Bento Grid) */}
      <section id="countries" className="py-20 border-t border-slate-200 bg-white">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-500 mb-3">
                {t('01. Destination Programs', '০১. দেশভিত্তিক ভিসা প্রোগ্রাম')}
              </p>
              <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A]">
                {t(
                  'Dedicated country desks with transparent eligibility and 10-FAQ guides.',
                  'প্রতিটি দেশের জন্য আলাদা ডেস্ক, নির্ভুল যোগ্যতা এবং ১০টি করে প্রশ্নোত্তর গাইড।'
                )}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md self-start lg:self-auto">
              {regions.map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                    regionFilter === region
                      ? 'bg-white text-[#0B1F3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCountries.map((country, idx) => {
              const isWide = regionFilter === 'All' && idx === 0;
              return (
                <article
                  key={country.slug}
                  className={`bg-[#F8F9FA] border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors ${
                    isWide ? 'lg:col-span-2' : 'lg:col-span-1'
                  }`}
                >
                  <div>
                    <div className="h-52 w-full overflow-hidden border-b border-slate-200 bg-[#0B1F3A]">
                      <ResilientImage
                        src={country.cover_image_url}
                        alt={country.name_en}
                        fallbackTitle={country.name_en}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                        <span>{country.region}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{country.processing_time}</span>
                        <span aria-hidden="true">·</span>
                        <span>{country.faqs.length} FAQs</span>
                      </div>

                      <h3 className="text-2xl font-medium text-[#0B1F3A] mb-2">
                        {t(country.name_en, country.name_bn)}
                      </h3>
                      <p className="text-xs font-medium text-[#1D4ED8] mb-3">{country.visa_types}</p>
                      <p className="text-sm text-slate-600 leading-relaxed mb-5">
                        {t(country.short_summary_en, country.short_summary_bn)}
                      </p>

                      <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-xs">
                        <div>
                          <dt className="text-slate-500 mb-0.5">{t('Fee / Tuition', 'আনুমানিক খরচ')}</dt>
                          <dd className="font-mono font-medium text-[#0B1F3A]">
                            {country.tuition_or_fee_range}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 mb-0.5">{t('Intakes', 'ইনটেক')}</dt>
                          <dd className="font-medium text-[#0B1F3A]">{country.intake_months}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between">
                    <Link
                      href={`/countries/${country.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B1F3A] hover:text-[#1D4ED8] transition-colors"
                    >
                      {t('View Full Guide & 10 FAQs', 'বিস্তারিত গাইড ও ১০টি FAQ')}
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 02. Success Stories / Visa Gallery */}
      <section id="success" className="py-20 border-t border-slate-200 bg-[#F8F9FA]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-slate-500 mb-3">
              {t('02. Visa Gallery & Verified Approvals', '০২. সাফল্যের গল্প ও ভিসা গ্যালারি')}
            </p>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A]">
              {t('Recent grants across Korea, Europe, and the UK.', 'দক্ষিণ কোরিয়া, ইউরোপ ও যুক্তরাজ্যে সাম্প্রতিক ভিসা সাফল্য।')}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {successStories.map((story, idx) => (
              <article
                key={story.id}
                className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
                    <span className="font-mono">0{idx + 1} / {story.grant_month}</span>
                    <span className="font-medium text-[#16A34A]">{t('Visa Approved', 'ভিসা অনুমোদিত')}</span>
                  </div>

                  <p className="font-mono tabular-nums text-2xl font-medium text-[#0B1F3A] mb-1">
                    {story.approval_days}
                  </p>
                  <p className="text-xs text-slate-500 mb-5">
                    {t(story.country_name_en, story.country_name_bn)} · {story.visa_type}
                  </p>

                  <blockquote className="text-sm text-slate-700 leading-relaxed italic mb-6">
                    “{t(story.quote_en, story.quote_bn)}”
                  </blockquote>
                </div>

                <div className="pt-4 border-t border-slate-200 text-xs">
                  <p className="font-semibold text-[#0B1F3A]">{story.applicant_name}</p>
                  <p className="text-slate-500 mt-0.5">{story.institution}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 03. Notices & Blog Insights Split */}
      <section className="py-20 border-t border-slate-200 bg-white">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <div className="flex items-baseline justify-between mb-6">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">
                  {t('03. Embassy Circulars', '০৩. নোটিশ ও অ্যাম্বাসি সার্কুলার')}
                </p>
                <h2 className="text-2xl font-medium text-[#0B1F3A]">
                  {t('Latest Notices', 'সর্বশেষ নোটিশ')}
                </h2>
              </div>
              <Link href="/notices" className="text-sm font-medium text-[#1D4ED8] hover:underline">
                {t('View All', 'সব দেখুন')}
              </Link>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-[#F8F9FA]">
              {notices.slice(0, 3).map((notice) => (
                <div key={notice.notice_id} className="p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <span className="font-mono">{notice.publish_date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{notice.category}</span>
                    {notice.is_pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1D4ED8] font-medium">{t('Pinned', 'গুরুত্বপূর্ণ')}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-medium text-[#0B1F3A] mb-1.5">
                    {t(notice.title_en, notice.title_bn)}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(notice.summary_en, notice.summary_bn)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-baseline justify-between mb-6">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1.5">
                  {t('04. Knowledge Base', '০৪. ভিসা গাইড ও ব্লগ')}
                </p>
                <h2 className="text-2xl font-medium text-[#0B1F3A]">
                  {t('Recent Articles', 'সাম্প্রতিক প্রবন্ধ')}
                </h2>
              </div>
              <Link href="/blog" className="text-sm font-medium text-[#1D4ED8] hover:underline">
                {t('All Guides', 'সব গাইড')}
              </Link>
            </div>

            <div className="space-y-4">
              {blogs.slice(0, 2).map((post) => (
                <article
                  key={post.slug}
                  className="p-5 border border-slate-200 rounded-lg bg-[#F8F9FA] hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                    <span>{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{post.published_at}</span>
                  </div>
                  <Link href={`/blog/${post.slug}`}>
                    <h3 className="text-lg font-medium text-[#0B1F3A] hover:text-[#1D4ED8] mb-2">
                      {t(post.title_en, post.title_bn)}
                    </h3>
                  </Link>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {t(post.excerpt_en, post.excerpt_bn)}
                  </p>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                  >
                    {t('Read Full Guide', 'বিস্তারিত পড়ুন')}
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 05. Free Assessment Form Section */}
      <section id="assessment" className="py-20 border-t border-slate-200 bg-[#0B1F3A]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 text-white space-y-5">
            <p className="text-xs font-medium text-slate-300 tracking-wide">
              {t('05. Free Eligibility Assessment', '০৫. ফ্রি ভিসা এলিজিবিলিটি অ্যাসেসমেন্ট')}
            </p>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-white">
              {t(
                'Get a written country & scholarship roadmap within 24 hours.',
                '২৪ ঘণ্টার মধ্যে আপনার প্রোফাইল অনুযায়ী দেশ ও স্কলারশিপ রোডম্যাপ নিন।'
              )}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed tracking-[0.01em]">
              {t(
                'Every submission enters our live CRM pipeline, notifies our country specialist, and creates a trackable reference ID.',
                'প্রতিটি আবেদন সরাসরি আমাদের CRM সিস্টেমে যুক্ত হয়ে দেশভিত্তিক কাউন্সিলরের কাছে পৌঁছে যায় এবং আপনি একটি ট্র্যাকিং আইডি পাবেন।'
              )}
            </p>
            <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-slate-300">
              <p className="font-semibold text-white">{t('Direct Office Contact', 'সরাসরি অফিস যোগাযোগ')}</p>
              <p className="font-mono">{t(settings.phone, settings.phone_bn)}</p>
              <p>{t(settings.address, settings.address_bn)}</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            <AssessmentForm countries={countries} compact />
          </div>
        </div>
      </section>
    </div>
  );
}
