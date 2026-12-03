'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Check,
  MessageCircle,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from './LanguageProvider';
import { resolveTrackerPipeline, getStageDisplayLabel } from '@/lib/visaDomain';
import type { PublicTrackingResult, SiteSettings } from '@/lib/types';

export function FileTrackerClient({
  initialQuery = '',
  settings,
}: {
  initialQuery?: string;
  settings?: SiteSettings;
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PublicTrackingResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const runSearch = async (searchText: string) => {
    const trimmed = searchText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(`/api/track?query=${encodeURIComponent(trimmed)}`, {
        cache: 'no-store',
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: PublicTrackingResult;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.data) {
        setError(
          json.error ||
            t(
              'No application record found for this passport, phone number, or file ID.',
              'এই পাসপোর্ট, ফোন নম্বর বা ফাইল আইডির কোনো রেকর্ড পাওয়া যায়নি।'
            )
        );
      } else {
        setResult(json.data);
      }
    } catch {
      setError(
        t(
          'Unable to connect to tracking desk. Please retry.',
          'ট্র্যাকিং ডেস্কে সংযোগ করা যায়নি। আবার চেষ্টা করুন।'
        )
      );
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

  const handleCopyShareLink = async () => {
    if (!result || typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/track?q=${encodeURIComponent(result.reference_id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const { lang } = useLanguage();
  const waDigits = (settings?.whatsapp_number || settings?.phone || '').replace(/\D+/g, '');
  const pipeline = useMemo(
    () => (result ? resolveTrackerPipeline(result.current_stage, result.visa_type, lang) : null),
    [result, lang]
  );

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="no-print bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-4"
      >
        <label htmlFor="track-input" className="block text-sm font-medium text-[#0F1E36]">
          {t(
            'Enter Passport Number, Registered Phone, or File ID',
            'পাসপোর্ট নম্বর, নিবন্ধিত ফোন নম্বর বা ফাইল আইডি লিখুন'
          )}
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="track-input"
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                'Passport Number, Mobile Number, or STD/LD Reference ID',
                'পাসপোর্ট নম্বর, মোবাইল নম্বর বা ফাইল রেফারেন্স আইডি'
              )}
              className="w-full h-12 pl-10 pr-4 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-12 px-6 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 rounded-md transition-colors shrink-0 cursor-pointer"
          >
            {loading
              ? t('Checking...', 'যাচাই হচ্ছে...')
              : t('Check File Status', 'স্ট্যাটাস যাচাই করুন')}
          </button>
        </div>

        <p className="text-xs text-slate-500">
          {t(
            'Your full name and sensitive documents remain masked for applicant privacy.',
            'আবেদনকারীর গোপনীয়তা রক্ষার্থে নাম আংশিক গোপন রাখা হয় এবং ব্যক্তিগত ডকুমেন্ট দেখানো হয় না।'
          )}
        </p>
      </form>

      {error && (
        <div className="bg-white border border-red-200 rounded-xl p-6 space-y-3">
          <p className="text-sm text-red-700 font-medium">{error}</p>
          <p className="text-xs text-slate-600">
            {t(
              'Double-check your passport number or registered phone number. If your file was recently opened, contact our counselling desk directly.',
              'পাসপোর্ট বা মোবাইল নম্বরটি পুনরায় যাচাই করুন। আপনার ফাইল নতুন হয়ে থাকলে সরাসরি আমাদের ডেস্কে যোগাযোগ করুন।'
            )}
          </p>
          {waDigits && (
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                `Hello, I need help checking my visa file status (${query.trim()}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {t('Message Support on WhatsApp', 'হোয়াটসঅ্যাপে সাপোর্ট নিন')}
            </a>
          )}
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8 shadow-xs">
          {/* Header Metadata */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="font-mono text-xs text-slate-500">
                {t('Reference ID', 'রেফারেন্স আইডি')}: {result.reference_id}
              </p>
              <h2 className="text-2xl font-medium text-[#0F1E36] mt-1">
                {result.applicant_masked}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {result.target_country} · {result.visa_type}
                {result.institution_or_track ? ` · ${result.institution_or_track}` : ''}
              </p>
            </div>

            <div className="flex flex-col sm:items-end gap-2">
              <p className="text-xs text-slate-500">{t('Current Stage', 'বর্তমান ধাপ')}</p>
              <p className="text-lg font-semibold text-[#9A6D14]">{result.current_stage}</p>
              <div className="no-print flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1E36] border border-slate-200 hover:border-[#D49B2A] rounded-md cursor-pointer"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {copiedLink ? t('Copied', 'কপি হয়েছে') : t('Copy Link', 'লিংক কপি')}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1E36] border border-slate-200 hover:border-[#D49B2A] rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('Print', 'প্রিন্ট')}
                </button>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {pipeline && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F1E36]">
                  {t('Overall Pipeline Completion', 'সামগ্রিক প্রক্রিয়ার অগ্রগতি')}
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#9A6D14]">
                  {pipeline.progressPercent}% ({pipeline.completedCount}/{pipeline.totalSteps})
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D49B2A] rounded-full transition-all duration-300"
                  style={{ width: `${pipeline.progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Public Officer Note */}
          <div className="bg-[#F8FAFC] border border-[#F3E5C2] rounded-lg p-5 space-y-1.5">
            <p className="text-xs font-semibold text-[#0F1E36] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              {t('Official Processing Update', 'অফিশিয়াল প্রসেসিং আপডেট')}
            </p>
            <p className="text-sm text-slate-700 leading-relaxed">{result.status_note_public}</p>
            <p className="font-mono text-[11px] text-slate-500 pt-1">
              {t('Last Updated', 'সর্বশেষ আপডেট')}: {result.updated_at.slice(0, 10)}
            </p>
          </div>

          {pipeline?.isRejected && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-5 space-y-2">
              <p className="text-xs font-semibold text-red-800 uppercase tracking-wider flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                {lang === 'bn' ? 'ভিসা রিফিউজাল / রিজেক্টেড নোটিশ' : 'Visa Refused / Rejected Notice'}
              </p>
              <p className="text-sm text-red-900 leading-relaxed">
                {lang === 'bn'
                  ? 'দূতাবাস থেকে এবারের আবেদনটি অনুমোদিত হয়নি। রিফিউজালের কারণ পর্যালোচনা ও আপিল বা পুনঃআবেদনের করণীয় জানতে আপনার কাউন্সেলরের সাথে যোগাযোগ করুন।'
                  : 'The embassy did not approve this application. Please consult your counsellor to review the refusal reason and next options.'}
              </p>
            </div>
          )}

          {/* 9-Stage Horizontal/Grid Timeline */}
          {pipeline && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-[#0F1E36]">
                {t('Application Pipeline Progress', 'আবেদন প্রসেসিং ধাপসমূহ')}
              </h3>
              <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {pipeline.steps.map((st) => {
                  const isDone = st.status === 'completed';
                  const isCurrent = st.status === 'current';
                  return (
                    <li
                      key={st.stage}
                      className={`p-3.5 rounded-xl border text-xs transition-colors ${
                        isCurrent
                          ? 'bg-[#F3E5C2]/30 border-[#D49B2A] text-[#0F1E36]'
                          : isDone
                          ? 'bg-white border-[#16A34A]/40 text-[#0F1E36]'
                          : 'bg-[#F8FAFC] border-slate-200 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-[11px]">
                          {String(st.stepNumber).padStart(2, '0')}
                        </span>
                        {isDone ? (
                          <CheckCircle2
                            className={`w-4 h-4 ${isCurrent ? 'text-[#9A6D14]' : 'text-[#16A34A]'}`}
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
                        )}
                      </div>
                      <p className="font-semibold text-xs leading-snug text-[#0F1E36]">{st.label}</p>
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{st.description}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
