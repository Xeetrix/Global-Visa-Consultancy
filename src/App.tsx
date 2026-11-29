import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Header } from './components/Header';
import { ResilientImage } from './components/ResilientImage';
import {
  AssessmentSelection,
  EligibilityEstimator,
} from './components/EligibilityEstimator';
import {
  ConsultationForm,
  ConsultationPrefill,
} from './components/ConsultationForm';
import {
  ADVISORY_STAGES,
  CASE_OUTCOMES,
  CATEGORY_FILTERS,
  HERO_IMAGE,
  JurisdictionId,
  PROOF_METRICS,
  VISA_PATHWAYS,
  VisaCategory,
  VisaPathway,
} from './data/visaData';

export default function App() {
  const [activeFilter, setActiveFilter] = useState<VisaCategory>('all');
  const [estimatorJurisdiction, setEstimatorJurisdiction] = useState<JurisdictionId>('uk');
  const [estimatorCategory, setEstimatorCategory] =
    useState<Exclude<VisaCategory, 'all'>>('skilled-work');
  const [consultationPrefill, setConsultationPrefill] = useState<ConsultationPrefill | null>(null);

  const filteredPathways = useMemo(() => {
    if (activeFilter === 'all') return VISA_PATHWAYS;
    return VISA_PATHWAYS.filter((p) => p.category === activeFilter);
  }, [activeFilter]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleInspectPathway = (pathway: VisaPathway) => {
    setEstimatorJurisdiction(pathway.jurisdictionId);
    setEstimatorCategory(pathway.category);
    scrollToSection('assessment');
  };

  const handleApplyAssessment = (selection: AssessmentSelection) => {
    setConsultationPrefill({
      jurisdictionId: selection.jurisdictionId,
      visaTrack: selection.primaryVisa,
      notes: selection.readinessSummary,
    });
    scrollToSection('consultation');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#0B1F3A]">
      <Header onBookConsultation={() => scrollToSection('consultation')} />

      <main className="flex-1">
        {/* Hero Section */}
        <section aria-labelledby="hero-heading" className="pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-5">
                    Corporate & Private Immigration Advisory · London · Singapore · Toronto
                  </p>
                  <h1
                    id="hero-heading"
                    className="text-[clamp(2.25rem,4vw,3.6rem)] font-medium leading-[1.08] tracking-tight text-[#0B1F3A] mb-6"
                  >
                    Cross-border work permits and residency, filed without ambiguity.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[56ch] mb-8">
                    We structure sponsor licences, executive transfers, investor residencies, and
                    family settlement dossiers across 34 jurisdictions—combining statutory precision
                    with clear filing calendars.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => scrollToSection('consultation')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] transition-colors duration-150 rounded-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    Schedule Discovery Call
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('assessment')}
                    className="inline-flex items-center justify-center px-5 py-3 text-sm font-medium text-[#0B1F3A] hover:text-[#1D4ED8] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    Check Pathway Eligibility
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-lg overflow-hidden border border-slate-200 bg-[#0B1F3A]">
                  <ResilientImage
                    src={HERO_IMAGE.src}
                    alt={HERO_IMAGE.alt}
                    fallbackTitle="London & Global Advisory Practice"
                    className="w-full h-full lg:h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1F3A]/85 via-[#0B1F3A]/40 to-transparent px-6 py-5">
                    <p className="text-xs text-white/90 font-medium">
                      Regulated Immigration Representation · Direct Ministry & Consular Filings
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-column quantitative proof strip */}
            <div className="mt-14 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {PROOF_METRICS.map((metric) => (
                <div key={metric.label} className="space-y-1.5">
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-[#0B1F3A] tracking-tight">
                    {metric.value}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 leading-snug">{metric.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 01. Visa Pathways (Asymmetric Bento Grid with Interactive Category Filters) */}
        <section
          id="pathways"
          aria-labelledby="pathways-heading"
          className="py-20 lg:py-24 border-t border-slate-200"
        >
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-slate-500 mb-3">
                  01. Core Immigration Pathways
                </p>
                <h2
                  id="pathways-heading"
                  className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A]"
                >
                  Jurisdiction programs structured for predictable approval.
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Filter visa pathways by category"
                className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-md self-start lg:self-auto"
              >
                {CATEGORY_FILTERS.map((filter) => {
                  const isActive = activeFilter === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(filter.id)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                        isActive
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPathways.map((pathway) => {
                const isWide = activeFilter === 'all' && pathway.colSpan === 'wide';
                return (
                  <article
                    key={pathway.id}
                    className={`bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between transition-colors duration-150 hover:border-slate-300 ${
                      isWide ? 'lg:col-span-2' : 'lg:col-span-1'
                    }`}
                  >
                    <div>
                      {pathway.featuredImage && (
                        <div className="h-52 sm:h-60 w-full overflow-hidden border-b border-slate-200 bg-[#0B1F3A]">
                          <ResilientImage
                            src={pathway.featuredImage}
                            alt={pathway.featuredAlt ?? pathway.title}
                            fallbackTitle={pathway.jurisdictionName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-6 sm:p-7">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2.5">
                          <span>{pathway.jurisdictionName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{pathway.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{pathway.processingWindow}</span>
                        </div>

                        <h3 className="text-xl sm:text-2xl font-medium tracking-tight text-[#0B1F3A] mb-3">
                          {pathway.title}
                        </h3>

                        <p className="text-sm text-slate-600 leading-relaxed mb-6">
                          {pathway.summary}
                        </p>

                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-xs">
                          <div>
                            <dt className="text-slate-500 mb-0.5">Initial Validity</dt>
                            <dd className="font-medium text-[#0B1F3A]">{pathway.initialValidity}</dd>
                          </div>
                          <div>
                            <dt className="text-slate-500 mb-0.5">Settlement Path</dt>
                            <dd className="font-medium text-[#0B1F3A]">{pathway.settlementPath}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-slate-500 mb-0.5">Primary Statutory Requirement</dt>
                            <dd className="font-medium text-[#0B1F3A]">
                              {pathway.statutoryRequirement}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    <div className="px-6 sm:px-7 py-4 border-t border-slate-100 bg-[#F8F9FA]/60 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        Inspect checklist & fees
                      </span>
                      <button
                        type="button"
                        onClick={() => handleInspectPathway(pathway)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded-sm"
                      >
                        Check Eligibility
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 02. Interactive Eligibility & Document Readiness Assessment */}
        <EligibilityEstimator
          selectedJurisdiction={estimatorJurisdiction}
          selectedCategory={estimatorCategory}
          onChangeJurisdiction={setEstimatorJurisdiction}
          onChangeCategory={setEstimatorCategory}
          onApplyToConsultation={handleApplyAssessment}
        />

        {/* 03. Representative Case Outcomes (Claim-to-Proof Adjacency) */}
        <section
          id="outcomes"
          aria-labelledby="outcomes-heading"
          className="py-20 lg:py-24 border-t border-slate-200 bg-[#F8F9FA]"
        >
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-slate-500 mb-3">
                03. Representative Case Outcomes
              </p>
              <h2
                id="outcomes-heading"
                className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-4"
              >
                Documented filings across corporate expansion and private mobility.
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                Measured adjudication timelines and client-verified results from recent cross-border
                mandates.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {CASE_OUTCOMES.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-lg p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                      <span className="font-mono tabular-nums">{item.indexLabel}</span>
                      <span aria-hidden="true">/</span>
                      <span>{item.jurisdiction}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.clientType}</span>
                    </div>

                    <div className="pb-5 mb-5 border-b border-slate-200">
                      <p className="font-mono tabular-nums text-3xl font-medium text-[#0B1F3A] tracking-tight">
                        {item.headlineMetric}
                      </p>
                      <p className="text-xs text-slate-600 mt-1.5 leading-snug">
                        {item.metricContext}
                      </p>
                    </div>

                    <h3 className="text-lg font-medium text-[#0B1F3A] mb-3">{item.visaProgram}</h3>

                    <div className="space-y-3 text-sm text-slate-600 leading-relaxed mb-6">
                      <p>
                        <span className="font-semibold text-[#0B1F3A]">Before: </span>
                        {item.challenge}
                      </p>
                      <p>
                        <span className="font-semibold text-[#0B1F3A]">Approach: </span>
                        {item.intervention}
                      </p>
                      <p>
                        <span className="font-semibold text-[#0B1F3A]">Outcome: </span>
                        {item.outcome}
                      </p>
                    </div>
                  </div>

                  <blockquote className="pt-5 border-t border-slate-200">
                    <p className="text-sm text-[#0B1F3A] italic leading-relaxed mb-3">
                      “{item.quote}”
                    </p>
                    <footer className="text-xs text-slate-500">
                      <span className="font-semibold text-[#0B1F3A]">{item.authorName}</span> ·{' '}
                      {item.authorRole}, {item.authorOrg}
                    </footer>
                  </blockquote>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 04. Four-Stage Advisory Process */}
        <section
          id="process"
          aria-labelledby="process-heading"
          className="py-20 lg:py-24 border-t border-slate-200 bg-[#0B1F3A] text-white"
        >
          <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-slate-300 tracking-wide mb-3">
                  04. Operating Methodology
                </p>
                <h2
                  id="process-heading"
                  className="text-3xl sm:text-4xl font-medium tracking-tight text-white"
                >
                  A disciplined four-stage filing sequence from audit to landing.
                </h2>
              </div>
              <p className="text-sm text-slate-300 max-w-md leading-relaxed tracking-[0.01em]">
                Every engagement is anchored to a single senior case lead, transparent fixed-fee
                milestones, and pre-submission statutory compliance checks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {ADVISORY_STAGES.map((stage) => (
                <div
                  key={stage.number}
                  className="border border-white/15 bg-white/[0.03] rounded-lg p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-300 font-mono tabular-nums mb-5">
                      <span>{stage.number}.</span>
                      <span>{stage.duration}</span>
                    </div>
                    <h3 className="text-xl font-medium text-white mb-3 tracking-tight">
                      {stage.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed tracking-[0.01em] mb-6">
                      {stage.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10">
                    <p className="text-xs text-slate-400 mb-0.5">Primary Deliverable</p>
                    <p className="text-xs font-medium text-white">{stage.deliverable}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 05. Consultation Lead Capture */}
        <ConsultationForm prefill={consultationPrefill} />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-[#F8F9FA]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-10 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-200">
            <div>
              <p className="font-serif text-lg font-semibold text-[#0B1F3A]">
                Global Visa Consultancy
              </p>
              <p className="text-xs text-slate-500 mt-1">
                London · Singapore · Toronto — Cross-Border Immigration & Residency Practice
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
              <a href="#pathways" className="hover:text-[#0B1F3A] transition-colors">
                Visa Pathways
              </a>
              <a href="#assessment" className="hover:text-[#0B1F3A] transition-colors">
                Assessment
              </a>
              <a href="#outcomes" className="hover:text-[#0B1F3A] transition-colors">
                Case Outcomes
              </a>
              <a href="#process" className="hover:text-[#0B1F3A] transition-colors">
                Process
              </a>
              <a href="#consultation" className="hover:text-[#0B1F3A] transition-colors">
                Book Consultation
              </a>
            </nav>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <p>© 2026 Global Visa Consultancy. All rights reserved.</p>
            <p>
              Informational eligibility estimates do not constitute formal legal representation
              until a written engagement letter is executed.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
