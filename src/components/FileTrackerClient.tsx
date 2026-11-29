'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { CRM_STAGES, type PublicTrackingResult } from '@/lib/types';

interface FileTrackerClientProps {
  initialQuery?: string;
}

export function FileTrackerClient({ initialQuery = '' }: FileTrackerClientProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PublicTrackingResult | null>(null);

  const runSearch = async (searchText: string) => {
    const trimmed = searchText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/track?q=${encodeURIComponent(trimmed)}`);
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: PublicTrackingResult;
      };
      if (!json.ok || !json.data) {
        setError(json.error || t('No file found for this query.', 'এই নম্বরে কোনো ফাইল পাওয়া যায়নি।'));
      } else {
        setResult(json.data);
      }
    } catch {
      setError(t('Unable to check status right now.', 'এই মুহূর্তে স্ট্যাটাস যাচাই করা যাচ্ছে না।'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      void runSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const stageIndex = result ? CRM_STAGES.indexOf(result.current_stage) : -1;

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-4"
      >
        <label htmlFor="track-input" className="block text-sm font-medium text-[#0B1F3A]">
          {t('Passport Number, Phone Number, or File ID', 'পাসপোর্ট নম্বর, ফোন নম্বর অথবা ফাইল আইডি লিখুন')}
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="track-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('e.g. A09481221 or +8801711223344', 'যেমন: A09481221 বা 01711223344')}
            className="flex-1 h-12 px-4 text-sm font-mono bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 h-12 px-6 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {loading ? t('Checking...', 'খোঁজা হচ্ছে...') : t('Track File Status', 'স্ট্যাটাস দেখুন')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
          <span>{t('Sample files to preview:', 'ডেমো টেস্ট করতে ক্লিক করুন:')}</span>
          <button
            type="button"
            onClick={() => {
              setQuery('A09481221');
              void runSearch('A09481221');
            }}
            className="font-mono text-[#1D4ED8] hover:underline cursor-pointer"
          >
            A09481221
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              setQuery('A11209874');
              void runSearch('A11209874');
            }}
            className="font-mono text-[#1D4ED8] hover:underline cursor-pointer"
          >
            A11209874
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="bg-white border border-red-200 rounded-lg p-5 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mb-1.5">
                <span>{result.reference_id}</span>
                <span aria-hidden="true">·</span>
                <span>{result.target_country}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-medium text-[#0B1F3A]">
                {result.applicant_masked}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {result.visa_type} — {result.institution_or_track}
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-slate-500 mb-1">{t('Current Stage', 'বর্তমান ধাপ')}</p>
              <p
                className={`text-base font-semibold ${
                  result.current_stage === 'Visa Approved' || result.current_stage === 'Flown'
                    ? 'text-[#16A34A]'
                    : result.current_stage === 'Visa Rejected'
                    ? 'text-[#DC2626]'
                    : 'text-[#1D4ED8]'
                }`}
              >
                {result.current_stage}
              </p>
              <p className="font-mono text-xs text-slate-500 mt-1">
                {t('Updated:', 'আপডেট:')} {result.updated_at.slice(0, 10)}
              </p>
            </div>
          </div>

          <div className="bg-[#F8F9FA] border border-slate-200 rounded-md p-5">
            <p className="text-xs font-semibold text-[#0B1F3A] mb-1">
              {t('Counsellor Public Update', 'কাউন্সিলরের সর্বশেষ বার্তা')}
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{result.status_note_public}</p>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#0B1F3A] mb-4">
              {t('10-Stage Visa Processing Pipeline', '১০-ধাপের ভিসা প্রসেসিং অগ্রগতি')}
            </p>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {CRM_STAGES.map((stage, idx) => {
                const isRejectedBranch = stage === 'Visa Rejected';
                const isCurrent = stage === result.current_stage;
                const isCompleted =
                  stageIndex > idx && !(result.current_stage === 'Flown' && isRejectedBranch);

                return (
                  <li
                    key={stage}
                    className={`p-3.5 rounded-md border text-xs transition-colors ${
                      isCurrent
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                        : isCompleted
                        ? 'bg-slate-50 text-[#0B1F3A] border-slate-300'
                        : 'bg-white text-slate-400 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5 font-mono tabular-nums">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      {isCompleted && <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />}
                    </div>
                    <p className="font-medium leading-snug">{stage}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
