import { useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import {
  JURISDICTION_TRACKS,
  JurisdictionId,
  VisaCategory,
} from '../data/visaData';

type CategoryOption = Exclude<VisaCategory, 'all'>;
type EducationLevel = 'bachelors' | 'masters-phd' | 'professional';
type ExperienceBand = '0-2' | '3-5' | '6-plus';
type SponsorStatus = 'confirmed' | 'in-progress' | 'independent';

export interface AssessmentSelection {
  jurisdictionId: JurisdictionId;
  jurisdictionName: string;
  category: CategoryOption;
  primaryVisa: string;
  readinessSummary: string;
}

interface EligibilityEstimatorProps {
  selectedJurisdiction: JurisdictionId;
  selectedCategory: CategoryOption;
  onChangeJurisdiction: (id: JurisdictionId) => void;
  onChangeCategory: (category: CategoryOption) => void;
  onApplyToConsultation: (selection: AssessmentSelection) => void;
}

const CATEGORY_OPTIONS: { id: CategoryOption; label: string }[] = [
  { id: 'skilled-work', label: 'Skilled Work' },
  { id: 'investor-founder', label: 'Investor & Founder' },
  { id: 'global-talent', label: 'Global Talent' },
  { id: 'residency', label: 'Family & Residency' },
];

export function EligibilityEstimator({
  selectedJurisdiction,
  selectedCategory,
  onChangeJurisdiction,
  onChangeCategory,
  onApplyToConsultation,
}: EligibilityEstimatorProps) {
  const [education, setEducation] = useState<EducationLevel>('masters-phd');
  const [experience, setExperience] = useState<ExperienceBand>('6-plus');
  const [sponsorStatus, setSponsorStatus] = useState<SponsorStatus>('confirmed');
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});

  const jurisdictionData = useMemo(() => {
    return (
      JURISDICTION_TRACKS.find((j) => j.jurisdictionId === selectedJurisdiction) ??
      JURISDICTION_TRACKS[0]
    );
  }, [selectedJurisdiction]);

  const activeTrack = jurisdictionData.tracks[selectedCategory];

  const docKeyPrefix = `${selectedJurisdiction}:${selectedCategory}:`;

  const completedDocCount = activeTrack.documents.filter(
    (_, idx) => checkedDocs[`${docKeyPrefix}${idx}`]
  ).length;

  const readinessAssessment = useMemo(() => {
    let criteriaMet = 0;
    const totalCriteria = 4;

    if (education === 'masters-phd' || education === 'bachelors') {
      criteriaMet += 1;
    }
    if (experience === '6-plus' || experience === '3-5') {
      criteriaMet += 1;
    }
    if (
      sponsorStatus === 'confirmed' ||
      (sponsorStatus === 'independent' &&
        (selectedCategory === 'global-talent' || selectedCategory === 'residency'))
    ) {
      criteriaMet += 1;
    }
    if (completedDocCount >= Math.ceil(activeTrack.documents.length / 2)) {
      criteriaMet += 1;
    }

    if (criteriaMet >= 4) {
      return {
        label: 'Strong Primary Track Alignment',
        guidance:
          'Profile satisfies core statutory benchmarks and core evidentiary readiness. Eligible for immediate dossier assembly.',
      };
    }
    if (criteriaMet >= 2) {
      return {
        label: 'Viable With Targeted Preparation',
        guidance:
          'Core eligibility is achievable. Counsel review should verify credential equivalency, sponsorship timing, or secondary track sequencing.',
      };
    }
    return {
      label: 'Exploratory — Alternative Track Recommended',
      guidance:
        'Primary track requires additional qualifying criteria (such as confirmed sponsor or verified credentials). We recommend evaluating the alternative pathway below.',
    };
  }, [education, experience, sponsorStatus, selectedCategory, completedDocCount, activeTrack.documents.length]);

  const toggleDocument = (idx: number) => {
    const key = `${docKeyPrefix}${idx}`;
    setCheckedDocs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetChecklist = () => {
    setCheckedDocs((prev) => {
      const next = { ...prev };
      activeTrack.documents.forEach((_, idx) => {
        delete next[`${docKeyPrefix}${idx}`];
      });
      return next;
    });
  };

  const handleTransferToForm = () => {
    const summary = `Selected ${jurisdictionData.jurisdictionName} — ${activeTrack.primaryVisa}. Profile: ${
      education === 'masters-phd'
        ? 'Graduate degree'
        : education === 'bachelors'
        ? 'Bachelor’s degree'
        : 'Vocational / executive credentials'
    }, ${experience === '6-plus' ? '6+ years' : experience === '3-5' ? '3–5 years' : '0–2 years'} experience, sponsorship/capital status: ${sponsorStatus}. Documents ready: ${completedDocCount}/${activeTrack.documents.length}.`;

    onApplyToConsultation({
      jurisdictionId: jurisdictionData.jurisdictionId,
      jurisdictionName: jurisdictionData.jurisdictionName,
      category: selectedCategory,
      primaryVisa: activeTrack.primaryVisa,
      readinessSummary: summary,
    });
  };

  return (
    <section
      id="assessment"
      aria-labelledby="assessment-heading"
      className="py-20 lg:py-24 border-t border-slate-200 bg-white"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-slate-500 mb-3">
            02. Preliminary Eligibility & Document Audit
          </p>
          <h2
            id="assessment-heading"
            className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-4"
          >
            Evaluate pathway fit and statutory document readiness.
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Configure your destination jurisdiction and applicant profile to inspect the primary
            visa classification, typical ministry fees, and mandatory filing documents.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left column: Interactive profile configuration */}
          <div className="lg:col-span-5 bg-[#F8F9FA] border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
            <div>
              <label
                htmlFor="estimator-jurisdiction"
                className="block text-sm font-medium text-[#0B1F3A] mb-2"
              >
                Target Jurisdiction
              </label>
              <select
                id="estimator-jurisdiction"
                value={selectedJurisdiction}
                onChange={(e) => onChangeJurisdiction(e.target.value as JurisdictionId)}
                className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              >
                {JURISDICTION_TRACKS.map((j) => (
                  <option key={j.jurisdictionId} value={j.jurisdictionId}>
                    {j.jurisdictionName} ({j.officeLead})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#0B1F3A] mb-2">
                Migration Category
              </span>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORY_OPTIONS.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onChangeCategory(cat.id)}
                      className={`px-3 py-2.5 text-xs sm:text-sm font-medium rounded-md border text-left transition-colors duration-150 whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                        active
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-[#0B1F3A]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-5">
              <div>
                <label
                  htmlFor="estimator-education"
                  className="block text-sm font-medium text-[#0B1F3A] mb-2"
                >
                  Highest Recognized Qualification
                </label>
                <select
                  id="estimator-education"
                  value={education}
                  onChange={(e) => setEducation(e.target.value as EducationLevel)}
                  className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  <option value="masters-phd">Master’s Degree or Doctorate</option>
                  <option value="bachelors">Bachelor’s Degree (3–4 Year)</option>
                  <option value="professional">Executive Track Record / Non-Degree</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="estimator-experience"
                  className="block text-sm font-medium text-[#0B1F3A] mb-2"
                >
                  Relevant Senior or Sector Experience
                </label>
                <select
                  id="estimator-experience"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value as ExperienceBand)}
                  className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  <option value="6-plus">6+ years</option>
                  <option value="3-5">3–5 years</option>
                  <option value="0-2">Under 3 years</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="estimator-sponsor"
                  className="block text-sm font-medium text-[#0B1F3A] mb-2"
                >
                  Employer Offer, Endorsement, or Capital Backing
                </label>
                <select
                  id="estimator-sponsor"
                  value={sponsorStatus}
                  onChange={(e) => setSponsorStatus(e.target.value as SponsorStatus)}
                  className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                >
                  <option value="confirmed">Signed offer, endorsement, or committed capital</option>
                  <option value="in-progress">In active interview or entity setup stage</option>
                  <option value="independent">Self-sponsored / family / independent filing</option>
                </select>
              </div>
            </div>
          </div>

          {/* Right column: Live structured output + interactive statutory checklist */}
          <div className="lg:col-span-7 border border-slate-200 rounded-lg bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <span>{jurisdictionData.jurisdictionName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{jurisdictionData.officeLead}</span>
                </div>
                <h3 className="text-2xl font-medium tracking-tight text-[#0B1F3A]">
                  {activeTrack.primaryVisa}
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Alternative track: <span className="text-[#0B1F3A] font-medium">{activeTrack.alternativeVisa}</span>
                </p>
              </div>
            </div>

            {/* Key tabular metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500 mb-1">Typical Adjudication</p>
                <p className="font-mono tabular-nums text-sm font-medium text-[#0B1F3A]">
                  {activeTrack.processingDays}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Statutory Government Fees</p>
                <p className="font-mono tabular-nums text-sm font-medium text-[#0B1F3A]">
                  {activeTrack.governmentFeeEstimate}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Settlement Horizon</p>
                <p className="text-sm font-medium text-[#0B1F3A]">
                  {activeTrack.settlementHorizon}
                </p>
              </div>
            </div>

            {/* Alignment note */}
            <div className="py-6 border-b border-slate-200">
              <p className="text-sm font-semibold text-[#1D4ED8] mb-1">
                {readinessAssessment.label}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed mb-3">
                {readinessAssessment.guidance}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Statutory note: {activeTrack.eligibilityNote}
              </p>
            </div>

            {/* Interactive Document Readiness Checklist */}
            <div className="pt-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h4 className="text-sm font-semibold text-[#0B1F3A]">
                    Mandatory Filing Dossier Checklist
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Mark documents you currently hold to track pre-filing readiness.
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono tabular-nums text-xs font-medium text-[#0B1F3A]">
                    {completedDocCount}/{activeTrack.documents.length} ready
                  </span>
                  {completedDocCount > 0 && (
                    <button
                      type="button"
                      onClick={resetChecklist}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0B1F3A] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-5">
                <div
                  className="h-full bg-[#1D4ED8] transition-all duration-200"
                  style={{
                    width: `${(completedDocCount / activeTrack.documents.length) * 100}%`,
                  }}
                />
              </div>

              <ul className="space-y-2.5 mb-8">
                {activeTrack.documents.map((doc, idx) => {
                  const checked = Boolean(checkedDocs[`${docKeyPrefix}${idx}`]);
                  return (
                    <li key={doc}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleDocument(idx)}
                        className={`w-full flex items-start gap-3 p-3 rounded-md border text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                          checked
                            ? 'bg-slate-50 border-slate-300 text-slate-500'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-[#0B1F3A]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex items-center justify-center w-4 h-4 rounded-sm border shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />}
                        </span>
                        <span className={`text-sm leading-snug ${checked ? 'line-through' : ''}`}>
                          {doc}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-200">
                <p className="text-xs text-slate-500">
                  Carry these selections directly into your consultation brief for senior counsel review.
                </p>
                <button
                  type="button"
                  onClick={handleTransferToForm}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] transition-colors duration-150 rounded-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                >
                  Use Assessment in Consultation
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
