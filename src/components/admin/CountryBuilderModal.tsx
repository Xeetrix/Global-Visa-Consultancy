'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  FileCheck2,
  Globe2,
  HelpCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import MediaUploader from './MediaUploader';
import type { ConfirmDialogOptions } from '../ConfirmDialog';
import {
  VISA_TYPE_PRESETS,
  createCustomVisaProgram,
  createVisaProgramFromPreset,
  resolveCountryVisaPrograms,
  summarizeCountryVisaTypes,
} from '@/lib/visaPrograms';
import { getVisaFieldConfig, mergeChecklistTemplate } from '@/lib/visaDomain';
import type { CountryFaq, CountryProgram, CountryVisaProgram, VisaCategoryKey } from '@/lib/types';

interface CountryBuilderModalProps {
  token: string;
  initialCountry: CountryProgram | null;
  lang: 'en' | 'bn';
  saving?: boolean;
  onRequestConfirm: (opts: ConfirmDialogOptions) => Promise<boolean>;
  onSave: (country: CountryProgram & { auto_post_facebook?: boolean }) => Promise<boolean>;
  onClose: () => void;
}

function slugifyCountry(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createEmptyCountry(): CountryProgram {
  const defaultStudent = createVisaProgramFromPreset('student');
  return {
    slug: '',
    name_en: '',
    name_bn: '',
    region: 'Europe',
    visa_types: defaultStudent.label_en,
    processing_time: defaultStudent.processing_time,
    tuition_or_fee_range: defaultStudent.fee_or_tuition,
    intake_months: defaultStudent.intake_or_validity,
    short_summary_en: '',
    short_summary_bn: '',
    requirements: [],
    faqs: [],
    visa_programs: [defaultStudent],
    cover_image_url: '',
    featured: true,
    status: 'Active',
    updated_at: new Date().toISOString().slice(0, 10),
  };
}

export default function CountryBuilderModal({
  token,
  initialCountry,
  lang,
  saving = false,
  onRequestConfirm,
  onSave,
  onClose,
}: CountryBuilderModalProps) {
  const isNew = !initialCountry?.slug;
  const draftKey = `cms_draft_country_${initialCountry?.slug || 'new'}`;

  const [country, setCountry] = useState<CountryProgram>(() => {
    if (!initialCountry) return createEmptyCountry();
    return {
      ...initialCountry,
      visa_programs: resolveCountryVisaPrograms(initialCountry),
    };
  });

  const [activeVisaId, setActiveVisaId] = useState<string>(() => {
    const programs = initialCountry
      ? resolveCountryVisaPrograms(initialCountry)
      : [createVisaProgramFromPreset('student')];
    return programs[0]?.visa_id || 'student';
  });

  const [customVisaEn, setCustomVisaEn] = useState('');
  const [customVisaBn, setCustomVisaBn] = useState('');
  const [reqDraft, setReqDraft] = useState('');
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [pendingDraft, setPendingDraft] = useState<CountryProgram | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string>('');
  const [autoPostFacebook, setAutoPostFacebook] = useState(false);
  const [inlineNotice, setInlineNotice] = useState<string>('');

  const showInlineNotice = (message: string) => {
    setInlineNotice(message);
    window.setTimeout(() => {
      setInlineNotice((prev) => (prev === message ? '' : prev));
    }, 3800);
  };

  // Check for saved auto-draft on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedAt?: string; data?: CountryProgram };
        if (parsed?.data && (parsed.data.name_en || (parsed.data.visa_programs?.length || 0) > 0)) {
          setPendingDraft(parsed.data);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [draftKey]);

  // Auto-save draft while typing
  useEffect(() => {
    if (!country.name_en && !country.short_summary_en && !country.cover_image_url) return;
    const timer = window.setTimeout(() => {
      try {
        const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        window.localStorage.setItem(draftKey, JSON.stringify({ savedAt: nowLabel, data: country }));
        setDraftSavedAt(nowLabel);
      } catch {
        // Ignore quota errors
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [country, draftKey]);

  const visaPrograms = useMemo(
    () => (Array.isArray(country.visa_programs) ? country.visa_programs : []),
    [country.visa_programs]
  );

  const activeVisa = useMemo(
    () => visaPrograms.find((v) => v.visa_id === activeVisaId) || visaPrograms[0] || null,
    [visaPrograms, activeVisaId]
  );

  const activeFieldConfig = useMemo(
    () => getVisaFieldConfig(activeVisa?.category || 'student'),
    [activeVisa?.category]
  );

  const updateVisaPrograms = (nextPrograms: CountryVisaProgram[]) => {
    setCountry((prev) => ({
      ...prev,
      visa_programs: nextPrograms,
      visa_types: summarizeCountryVisaTypes(nextPrograms),
      processing_time: nextPrograms[0]?.processing_time || prev.processing_time,
      tuition_or_fee_range: nextPrograms[0]?.fee_or_tuition || prev.tuition_or_fee_range,
      intake_months: nextPrograms[0]?.intake_or_validity || prev.intake_months,
      requirements: nextPrograms[0]?.requirements || prev.requirements,
    }));
  };

  const togglePresetVisa = async (category: Exclude<VisaCategoryKey, 'custom'>) => {
    const existing = visaPrograms.find((v) => v.category === category);
    if (existing) {
      if (visaPrograms.length <= 1) return; // Always keep at least 1 visa track
      const hasContent =
        existing.requirements.length > 0 ||
        existing.faqs.length > 0 ||
        Boolean(existing.summary_en || existing.eligibility_en || existing.brochure_pdf_url);
      if (hasContent) {
        const ok = await onRequestConfirm({
          variant: 'danger',
          title: lang === 'bn' ? 'ভিসা টাইপটি সরিয়ে ফেলবেন?' : 'Remove this visa track?',
          description:
            lang === 'bn'
              ? 'এই ভিসা টাইপের অধীনে থাকা রিকোয়ারমেন্টস ও FAQ গুলোও সরে যাবে।'
              : 'Removing this visa track will remove its requirements, checklist, and per-visa FAQs from this country.',
          itemLabel: `${existing.label_en} (${existing.requirements.length} requirements · ${existing.faqs.length} FAQs)`,
          confirmLabel: lang === 'bn' ? 'হ্যাঁ, সরিয়ে ফেলুন' : 'Yes, Remove Visa',
          cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
        });
        if (!ok) return;
      }
      const next = visaPrograms.filter((v) => v.visa_id !== existing.visa_id);
      updateVisaPrograms(next);
      if (activeVisaId === existing.visa_id && next[0]) {
        setActiveVisaId(next[0].visa_id);
      }
    } else {
      const created = createVisaProgramFromPreset(category);
      const next = [...visaPrograms, created];
      updateVisaPrograms(next);
      setActiveVisaId(created.visa_id);
    }
  };

  const handleAddCustomVisa = () => {
    if (!customVisaEn.trim()) return;
    const created = createCustomVisaProgram(customVisaEn, customVisaBn);
    const next = [...visaPrograms, created];
    updateVisaPrograms(next);
    setActiveVisaId(created.visa_id);
    setCustomVisaEn('');
    setCustomVisaBn('');
  };

  const removeCustomVisa = async (vp: CountryVisaProgram) => {
    if (visaPrograms.length <= 1) return;
    const ok = await onRequestConfirm({
      variant: 'danger',
      title: lang === 'bn' ? 'কাস্টম ভিসা মুছে ফেলবেন?' : 'Remove Custom Visa?',
      description:
        lang === 'bn'
          ? 'এই কাস্টম ভিসার সব রিকোয়ারমেন্টস ও FAQ মুছে যাবে।'
          : 'All requirements and FAQs configured under this custom visa will be removed.',
      itemLabel: vp.label_en,
      confirmLabel: lang === 'bn' ? 'মুছে ফেলুন' : 'Remove',
      cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
    });
    if (!ok) return;
    const next = visaPrograms.filter((v) => v.visa_id !== vp.visa_id);
    updateVisaPrograms(next);
    if (activeVisaId === vp.visa_id && next[0]) {
      setActiveVisaId(next[0].visa_id);
    }
  };

  const patchActiveVisa = (patch: Partial<CountryVisaProgram>) => {
    if (!activeVisa) return;
    const next = visaPrograms.map((v) =>
      v.visa_id === activeVisa.visa_id ? { ...v, ...patch } : v
    );
    updateVisaPrograms(next);
  };

  const addActiveVisaRequirement = () => {
    if (!activeVisa || !reqDraft.trim()) return;
    patchActiveVisa({ requirements: [...activeVisa.requirements, reqDraft.trim()] });
    setReqDraft('');
  };

  const addActiveVisaFaq = () => {
    if (!activeVisa) return;
    const empty: CountryFaq = { question_en: '', answer_en: '', question_bn: '', answer_bn: '' };
    patchActiveVisa({ faqs: [...activeVisa.faqs, empty] });
  };

  const removeActiveVisaFaq = async (idx: number) => {
    if (!activeVisa) return;
    const target = activeVisa.faqs[idx];
    if (target?.question_en || target?.question_bn) {
      const ok = await onRequestConfirm({
        variant: 'danger',
        title: lang === 'bn' ? 'ভিসা FAQ মুছবেন?' : 'Delete Visa FAQ?',
        description:
          lang === 'bn'
            ? 'এই প্রশ্ন ও উত্তরটি এই ভিসা টাইপ থেকে মুছে ফেলা হবে।'
            : 'This question and answer will be removed from this visa track.',
        itemLabel: target.question_en || target.question_bn,
        confirmLabel: lang === 'bn' ? 'মুছে ফেলুন' : 'Delete FAQ',
        cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
      });
      if (!ok) return;
    }
    patchActiveVisa({ faqs: activeVisa.faqs.filter((_, i) => i !== idx) });
  };

  const addDefaultFaq = () => {
    const empty: CountryFaq = { question_en: '', answer_en: '', question_bn: '', answer_bn: '' };
    setCountry((prev) => ({ ...prev, faqs: [...prev.faqs, empty] }));
  };

  const updateDefaultFaq = (idx: number, field: keyof CountryFaq, value: string) => {
    setCountry((prev) => ({
      ...prev,
      faqs: prev.faqs.map((f, i) => (i === idx ? { ...f, [field]: value } : f)),
    }));
  };

  const removeDefaultFaq = async (idx: number) => {
    const target = country.faqs[idx];
    if (target?.question_en || target?.question_bn) {
      const ok = await onRequestConfirm({
        variant: 'danger',
        title: lang === 'bn' ? 'ডিফল্ট FAQ মুছবেন?' : 'Delete Default Country FAQ?',
        description:
          lang === 'bn'
            ? 'এই সাধারণ প্রশ্নটি দেশের পেজ থেকে মুছে যাবে।'
            : 'This general country FAQ will be removed.',
        itemLabel: target.question_en || target.question_bn,
        confirmLabel: lang === 'bn' ? 'মুছে ফেলুন' : 'Delete FAQ',
        cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
      });
      if (!ok) return;
    }
    setCountry((prev) => ({ ...prev, faqs: prev.faqs.filter((_, i) => i !== idx) }));
  };

  const totalVisaFaqs = visaPrograms.reduce((acc, vp) => acc + vp.faqs.length, 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const finalSlug = country.slug.trim() || slugifyCountry(country.name_en);
    if (!country.name_en.trim() || !finalSlug) return;

    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title:
        lang === 'bn'
          ? isNew
            ? 'নতুন দেশ ও ভিসা প্রোগ্রাম পাবলিশ করবেন?'
            : 'দেশের তথ্য ও ভিসা আপডেট সেভ করবেন?'
          : isNew
          ? 'Publish New Country Program?'
          : 'Save Country & Visa Updates?',
      description:
        lang === 'bn'
          ? 'সংরক্ষণের সাথে সাথেই ওয়েবসাইটে নতুন ভিসা ট্যাব, রিকোয়ারমেন্টস ও FAQ লাইভ হয়ে যাবে।'
          : 'Saving will immediately publish all selected visa tracks, requirements, cover photo, and FAQs live on the website.',
      itemLabel: `${country.name_en} · ${visaPrograms.length} Visa Types · ${
        totalVisaFaqs + country.faqs.length
      } Total FAQs`,
      confirmLabel: lang === 'bn' ? 'হ্যাঁ, সেভ করুন' : 'Confirm & Publish Live',
      cancelLabel: lang === 'bn' ? 'ফিরে যান' : 'Review Again',
    });

    if (!confirmed) return;

    const payload: CountryProgram = {
      ...country,
      slug: finalSlug,
      visa_programs: visaPrograms,
      visa_types: summarizeCountryVisaTypes(visaPrograms),
      processing_time: visaPrograms[0]?.processing_time || country.processing_time,
      tuition_or_fee_range: visaPrograms[0]?.fee_or_tuition || country.tuition_or_fee_range,
      intake_months: visaPrograms[0]?.intake_or_validity || country.intake_months,
      requirements: visaPrograms[0]?.requirements || country.requirements,
    };

    const ok = await onSave({ ...payload, auto_post_facebook: autoPostFacebook });
    if (ok) {
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
      onClose();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#CBD5E1] bg-white shadow-sm overflow-hidden"
    >
      {/* Top Builder Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F1E36] text-[#D49B2A] border border-[#D49B2A]/40">
            <Globe2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif text-base font-semibold text-[#0F1E36] truncate">
              {country.name_en || (lang === 'bn' ? 'নতুন দেশ যোগ করুন' : 'Add New Destination Country')}
            </h3>
            <p className="text-xs text-[#64748B]">
              {lang === 'bn'
                ? 'মাল্টি-ভিসা সিলেকশন, কভার ফটো, ভিসাভিত্তিক রিকোয়ারমেন্টস ও আলাদা FAQ এডিটর'
                : 'Multi-visa selector, Drive cover photo, per-visa checklists & dedicated FAQs'}
              {draftSavedAt ? ` · ${lang === 'bn' ? 'ড্রাফট সেভ' : 'Draft saved'} ${draftSavedAt}` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] hover:border-[#0F1E36] hover:text-[#0F1E36]"
        >
          <X className="h-4 w-4" />
          <span>{lang === 'bn' ? 'বন্ধ করুন' : 'Close'}</span>
        </button>
      </div>

      {/* Restore Auto-Saved Draft Banner */}
      {pendingDraft ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3E5C2] bg-[#F3E5C2]/30 px-5 py-3 text-xs">
          <p className="font-medium text-[#0F1E36]">
            {lang === 'bn'
              ? `আগের অসংরক্ষিত ড্রাফট পাওয়া গেছে (${pendingDraft.name_en || 'Untitled'})। রিস্টোর করবেন?`
              : `Unsaved local draft found (${pendingDraft.name_en || 'Untitled'}). Restore it?`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCountry(pendingDraft);
                if (pendingDraft.visa_programs?.[0]?.visa_id) {
                  setActiveVisaId(pendingDraft.visa_programs[0].visa_id);
                }
                setPendingDraft(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#D49B2A] hover:bg-[#BC8720] px-3 py-1.5 font-semibold text-[#091324]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'ড্রাফট ফিরিয়ে আনুন' : 'Restore Draft'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem(draftKey);
                } catch {
                  // ignore
                }
                setPendingDraft(null);
              }}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-medium text-[#475569]"
            >
              {lang === 'bn' ? 'বাদ দিন' : 'Discard'}
            </button>
          </div>
        </div>
      ) : null}

      <div className="space-y-7 p-5 sm:p-6">
        {/* SECTION 1: BASIC COUNTRY INFO & COVER PHOTO */}
        <section className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A6D14]">
            {lang === 'bn' ? '১. দেশের সাধারণ তথ্য ও কভার ফটো' : '1. Country Profile & Cover Photo'}
          </h4>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-7">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {lang === 'bn' ? 'দেশের নাম (English) *' : 'Country Name (English) *'}
                </label>
                <input
                  required
                  value={country.name_en}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCountry((prev) => ({
                      ...prev,
                      name_en: val,
                      slug: slugTouched ? prev.slug : slugifyCountry(val),
                    }));
                  }}
                  placeholder="e.g., Germany, South Korea, UK"
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {lang === 'bn' ? 'দেশের নাম (বাংলা)' : 'Country Name (Bangla)'}
                </label>
                <input
                  value={country.name_bn}
                  onChange={(e) => setCountry((prev) => ({ ...prev, name_bn: e.target.value }))}
                  placeholder="যেমন: জার্মানি, দক্ষিণ কোরিয়া"
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {lang === 'bn' ? 'URL স্লাগ (Slug) *' : 'URL Slug *'}
                </label>
                <input
                  required
                  value={country.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setCountry((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="germany"
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 font-mono text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {lang === 'bn' ? 'অঞ্চল (Region)' : 'Region'}
                </label>
                <input
                  value={country.region}
                  onChange={(e) => setCountry((prev) => ({ ...prev, region: e.target.value }))}
                  placeholder="Europe / Asia / North America / Oceania"
                  className="min-h-[42px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {lang === 'bn' ? 'সংক্ষিপ্ত পরিচিতি (English)' : 'Country Overview (English)'}
                </label>
                <textarea
                  rows={2}
                  value={country.short_summary_en}
                  onChange={(e) =>
                    setCountry((prev) => ({ ...prev, short_summary_en: e.target.value }))
                  }
                  placeholder="Key highlights of studying, working, or visiting this destination..."
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {lang === 'bn' ? 'সংক্ষিপ্ত পরিচিতি (বাংলা)' : 'Country Overview (Bangla)'}
                </label>
                <textarea
                  rows={2}
                  value={country.short_summary_bn}
                  onChange={(e) =>
                    setCountry((prev) => ({ ...prev, short_summary_bn: e.target.value }))
                  }
                  placeholder="এই দেশের ভিসা সুযোগ-সুবিধা সম্পর্কে সংক্ষিপ্ত বিবরণ..."
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-5">
              <MediaUploader
                token={token}
                bucket="countries"
                subfolder={country.slug || 'covers'}
                value={country.cover_image_url}
                onChange={(url) => setCountry((prev) => ({ ...prev, cover_image_url: url }))}
                label={lang === 'bn' ? 'দেশের কভার ফটো' : 'Country Cover Photo'}
                hint={
                  lang === 'bn'
                    ? 'প্রস্তাবিত রেশিও 16:10 (অটো-কম্প্রেস হবে)'
                    : 'Recommended 16:10 landscape (auto-compressed)'
                }
                aspect="landscape"
                lang={lang}
              />

              <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F1E36] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={country.featured}
                    onChange={(e) =>
                      setCountry((prev) => ({ ...prev, featured: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#D49B2A]"
                  />
                  <span>{lang === 'bn' ? 'হোমপেজে হাইলাইট করুন' : 'Featured on Home'}</span>
                </label>

                <select
                  aria-label="Country publish status"
                  value={country.status}
                  onChange={(e) =>
                    setCountry((prev) => ({
                      ...prev,
                      status: e.target.value === 'Draft' ? 'Draft' : 'Active',
                    }))
                  }
                  className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#0F1E36]"
                >
                  <option value="Active">{lang === 'bn' ? 'লাইভ (Active)' : 'Active (Live)'}</option>
                  <option value="Draft">{lang === 'bn' ? 'ড্রাফট (Draft)' : 'Draft (Hidden)'}</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: AVAILABLE VISA TYPES SELECTOR */}
        <section className="space-y-4 border-t border-[#E2E8F0] pt-6">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A6D14]">
              {lang === 'bn'
                ? '২. এই দেশে কোন কোন ভিসা এভেইলেবল আছে মার্ক করুন'
                : '2. Mark Available Visa Types for This Country'}
            </h4>
            <p className="mt-1 text-xs text-[#64748B]">
              {lang === 'bn'
                ? 'যে ভিসাগুলো সিলেক্ট করবেন, নিচে প্রতিটির জন্য আলাদা রিকোয়ারমেন্টস, ফি ও FAQ যোগ করার ট্যাব তৈরি হবে।'
                : 'Each selected visa type gets its own dedicated requirements, fee, brochure, and FAQ tab below.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {VISA_TYPE_PRESETS.map((preset) => {
              const selected = visaPrograms.some((v) => v.category === preset.category);
              return (
                <button
                  key={preset.category}
                  type="button"
                  onClick={() => void togglePresetVisa(preset.category)}
                  aria-pressed={selected}
                  className={`flex min-h-[54px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#D49B2A] bg-[#F3E5C2]/30 text-[#0F1E36] shadow-xs'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#D49B2A]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {lang === 'bn' ? preset.label_bn : preset.label_en}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {lang === 'bn' ? preset.label_en : preset.label_bn}
                    </p>
                  </div>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      selected
                        ? 'border-[#D49B2A] bg-[#D49B2A] text-[#091324]'
                        : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {selected ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Add Custom Visa Type */}
          <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center">
            <span className="text-xs font-semibold text-[#334155] shrink-0">
              {lang === 'bn' ? 'কাস্টম ভিসা যোগ করুন:' : 'Add Custom Visa:'}
            </span>
            <input
              value={customVisaEn}
              onChange={(e) => setCustomVisaEn(e.target.value)}
              placeholder={lang === 'bn' ? 'ভিসার নাম (EN), যেমন: Job Seeker Visa' : 'Visa name (EN), e.g., Job Seeker Visa'}
              className="min-h-[40px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
            />
            <input
              value={customVisaBn}
              onChange={(e) => setCustomVisaBn(e.target.value)}
              placeholder={lang === 'bn' ? 'বাংলা নাম (ঐচ্ছিক)' : 'Bangla name (optional)'}
              className="min-h-[40px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomVisa}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0F1E36] px-4 py-2 text-xs font-semibold text-[#F3E5C2] hover:bg-[#193052] shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'যোগ করুন' : 'Add Visa'}</span>
            </button>
          </div>
        </section>

        {/* SECTION 3: PER-VISA CONFIGURATION WORKSPACE */}
        {activeVisa ? (
          <section className="space-y-4 border-t border-[#E2E8F0] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A6D14]">
                {lang === 'bn'
                  ? '৩. প্রতিটি ভিসার রিকোয়ারমেন্টস, খরচ, চেকলিস্ট ও আলাদা FAQ'
                  : '3. Configure Each Selected Visa Track'}
              </h4>
              <span className="font-mono text-xs text-[#64748B]">
                {visaPrograms.length} {lang === 'bn' ? 'টি ভিসা চালু' : 'active tracks'}
              </span>
            </div>

            {/* Visa Tabs Bar */}
            <div
              role="tablist"
              aria-label="Selected visa types"
              className="flex items-center gap-2 overflow-x-auto pb-1"
            >
              {visaPrograms.map((vp) => {
                const isActive = vp.visa_id === activeVisa.visa_id;
                return (
                  <div key={vp.visa_id} className="inline-flex items-center shrink-0">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveVisaId(vp.visa_id)}
                      className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'border-[#0F1E36] bg-[#0F1E36] text-[#F3E5C2]'
                          : 'border-[#CBD5E1] bg-white text-[#1E293B] hover:border-[#0F1E36]'
                      }`}
                    >
                      <span>{lang === 'bn' ? vp.label_bn || vp.label_en : vp.label_en}</span>
                      <span
                        className={`font-mono text-[10px] ${
                          isActive ? 'text-[#D49B2A]' : 'text-[#64748B]'
                        }`}
                      >
                        {vp.requirements.length}R · {vp.faqs.length}Q
                      </span>
                    </button>
                    {vp.category === 'custom' && visaPrograms.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => void removeCustomVisa(vp)}
                        aria-label={`Remove ${vp.label_en}`}
                        className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Active Visa Form Card */}
            <div className="space-y-5 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC]/70 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn' ? 'ভিসা শিরোনাম (EN)' : 'Visa Title (EN)'}
                  </label>
                  <input
                    value={activeVisa.label_en}
                    onChange={(e) => patchActiveVisa({ label_en: e.target.value })}
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn' ? 'ভিসা শিরোনাম (বাংলা)' : 'Visa Title (Bangla)'}
                  </label>
                  <input
                    value={activeVisa.label_bn}
                    onChange={(e) => patchActiveVisa({ label_bn: e.target.value })}
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn' ? activeFieldConfig.processingLabelBn : activeFieldConfig.processingLabelEn}
                  </label>
                  <input
                    value={activeVisa.processing_time}
                    onChange={(e) => patchActiveVisa({ processing_time: e.target.value })}
                    placeholder={
                      lang === 'bn'
                        ? activeFieldConfig.processingPlaceholderBn
                        : activeFieldConfig.processingPlaceholderEn
                    }
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn' ? activeFieldConfig.feeLabelBn : activeFieldConfig.feeLabelEn}
                  </label>
                  <input
                    value={activeVisa.fee_or_tuition}
                    onChange={(e) => patchActiveVisa({ fee_or_tuition: e.target.value })}
                    placeholder={
                      lang === 'bn' ? activeFieldConfig.feePlaceholderBn : activeFieldConfig.feePlaceholderEn
                    }
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn' ? activeFieldConfig.scheduleLabelBn : activeFieldConfig.scheduleLabelEn}
                  </label>
                  <input
                    value={activeVisa.intake_or_validity}
                    onChange={(e) => patchActiveVisa({ intake_or_validity: e.target.value })}
                    placeholder={
                      lang === 'bn'
                        ? activeFieldConfig.schedulePlaceholderBn
                        : activeFieldConfig.schedulePlaceholderEn
                    }
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn'
                      ? `${activeFieldConfig.eligibilityLabelBn} (EN)`
                      : `${activeFieldConfig.eligibilityLabelEn} (EN)`}
                  </label>
                  <input
                    value={activeVisa.eligibility_en}
                    onChange={(e) => patchActiveVisa({ eligibility_en: e.target.value })}
                    placeholder={activeFieldConfig.eligibilityPlaceholderEn}
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    {lang === 'bn'
                      ? `${activeFieldConfig.eligibilityLabelBn} (বাংলা)`
                      : `${activeFieldConfig.eligibilityLabelEn} (Bangla)`}
                  </label>
                  <input
                    value={activeVisa.eligibility_bn}
                    onChange={(e) => patchActiveVisa({ eligibility_bn: e.target.value })}
                    placeholder={activeFieldConfig.eligibilityPlaceholderBn}
                    className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                </div>

                {activeVisa.category === 'work' ? (
                  <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-[#F3E5C2] bg-white p-4">
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold text-[#0F1E36]">
                        {lang === 'bn'
                          ? 'ওয়ার্ক ভিসার বিশেষ প্যাকেজ ও চাকরির শর্তাবলি'
                          : 'Work Visa Package & Employment Terms'}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {lang === 'bn'
                          ? 'এই ৪টি তথ্য পাবলিক ওয়েবসাইটের ওয়ার্ক ভিসা কার্ড ও বিস্তারিত পেজে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।'
                          : 'These 4 work-permit fields appear automatically on public country cards and detail pages.'}
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">
                        {lang === 'bn' ? 'মাসিক বেতন রেঞ্জ (Salary Range)' : 'Monthly Salary Range'}
                      </label>
                      <input
                        value={activeVisa.salary_range || ''}
                        onChange={(e) => patchActiveVisa({ salary_range: e.target.value })}
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: EUR 1,100–1,450 / মাস + ওভারটাইম'
                            : 'e.g., EUR 1,100–1,450 / month + overtime'
                        }
                        className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">
                        {lang === 'bn'
                          ? 'কন্ট্রাক্ট মেয়াদ ও নবায়ন (Contract Duration)'
                          : 'Contract Duration & Renewal'}
                      </label>
                      <input
                        value={activeVisa.contract_duration || ''}
                        onChange={(e) => patchActiveVisa({ contract_duration: e.target.value })}
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: ২ বছর (নবায়নযোগ্য / TRC সুযোগ)'
                            : 'e.g., 2 Years Renewable + TRC Pathway'
                        }
                        className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">
                        {lang === 'bn'
                          ? 'বয়সসীমা ও কাজের ধরন (Age & Job Roles)'
                          : 'Age Limit & Job Roles'}
                      </label>
                      <input
                        value={activeVisa.age_and_job_roles || ''}
                        onChange={(e) => patchActiveVisa({ age_and_job_roles: e.target.value })}
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: বয়স ২১–৪২ · ওয়্যারহাউস, কনস্ট্রাকশন, হোটেল স্টাফ'
                            : 'e.g., Age 21–42 · Warehouse, Construction, Hospitality'
                        }
                        className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#334155]">
                        {lang === 'bn'
                          ? 'থাকা ও খাওয়ার সুবিধা (Accommodation & Food)'
                          : 'Accommodation & Food'}
                      </label>
                      <input
                        value={activeVisa.accommodation_and_food || ''}
                        onChange={(e) => patchActiveVisa({ accommodation_and_food: e.target.value })}
                        placeholder={
                          lang === 'bn'
                            ? 'যেমন: কোম্পানি ফ্রি আবাসন + ডিউটি মিল / ফুড অ্যালাউন্স'
                            : 'e.g., Company-provided housing + duty meals / allowance'
                        }
                        className="min-h-[40px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                ) : null}

                <div className="sm:col-span-1 lg:col-span-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#334155]">
                      {lang === 'bn'
                        ? `${activeFieldConfig.summaryLabelBn} (EN)`
                        : `${activeFieldConfig.summaryLabelEn} (EN)`}
                    </label>
                    <textarea
                      rows={2}
                      value={activeVisa.summary_en}
                      onChange={(e) => patchActiveVisa({ summary_en: e.target.value })}
                      placeholder={activeFieldConfig.summaryPlaceholderEn}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#334155]">
                      {lang === 'bn'
                        ? `${activeFieldConfig.summaryLabelBn} (বাংলা)`
                        : `${activeFieldConfig.summaryLabelEn} (Bangla)`}
                    </label>
                    <textarea
                      rows={2}
                      value={activeVisa.summary_bn}
                      onChange={(e) => patchActiveVisa({ summary_bn: e.target.value })}
                      placeholder={activeFieldConfig.summaryPlaceholderBn}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* PDF Brochure / Checklist Upload */}
              <MediaUploader
                token={token}
                bucket="countries"
                subfolder={`${country.slug || 'visa'}-${activeVisa.visa_id}`}
                value={activeVisa.brochure_pdf_url}
                onChange={(url) => patchActiveVisa({ brochure_pdf_url: url })}
                label={
                  lang === 'bn'
                    ? `${activeVisa.label_bn || activeVisa.label_en} — ডাউনলোডযোগ্য PDF চেকলিস্ট / ব্রোশিউর`
                    : `${activeVisa.label_en} — Downloadable PDF Checklist / Brochure`
                }
                aspect="document"
                pdfOnly
                lang={lang}
              />

              {/* Per-Visa Requirements Checklist */}
              <div className="space-y-2.5 border-t border-[#E2E8F0] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1E36]">
                    <FileCheck2 className="h-4 w-4 text-[#D49B2A]" />
                    <span>
                      {lang === 'bn'
                        ? `${activeVisa.label_bn || activeVisa.label_en} — রিকোয়ারমেন্টস ও ডকুমেন্ট চেকলিস্ট (${activeVisa.requirements.length})`
                        : `${activeVisa.label_en} — Requirements & Document Checklist (${activeVisa.requirements.length})`}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const { merged, addedCount } = mergeChecklistTemplate(
                        activeVisa.requirements,
                        activeVisa.category
                      );
                      patchActiveVisa({ requirements: merged });
                      showInlineNotice(
                        addedCount > 0
                          ? lang === 'bn'
                            ? `সফলভাবে ${addedCount}টি প্রস্তাবিত চেকলিস্ট আইটেম যুক্ত হয়েছে।`
                            : `Added ${addedCount} suggested checklist items.`
                          : lang === 'bn'
                          ? 'এই ভিসার সব প্রস্তাবিত চেকলিস্ট আইটেম ইতিমধ্যে যুক্ত আছে।'
                          : 'All suggested checklist items for this visa are already included.'
                      );
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#D49B2A]/60 bg-[#F3E5C2]/30 px-3 text-xs font-semibold text-[#0F1E36] hover:bg-[#F3E5C2]/60 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#9A6D14]" />
                    <span>
                      {lang === 'bn' ? 'প্রস্তাবিত চেকলিস্ট যোগ করুন' : 'Load Suggested Checklist'}
                    </span>
                  </button>
                </div>
                {inlineNotice ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#16A34A]/30 bg-[#F0FDF4] px-3.5 py-2 text-xs font-medium text-[#166534]"
                  >
                    <span>{inlineNotice}</span>
                    <button
                      type="button"
                      onClick={() => setInlineNotice('')}
                      aria-label="Dismiss notification"
                      className="text-[#166534] hover:text-[#0F1E36] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
                <div className="space-y-2">
                  {activeVisa.requirements.map((req, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#64748B] w-5 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        value={req}
                        onChange={(e) => {
                          const next = [...activeVisa.requirements];
                          next[idx] = e.target.value;
                          patchActiveVisa({ requirements: next });
                        }}
                        className="min-h-[38px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          patchActiveVisa({
                            requirements: activeVisa.requirements.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label={`Remove requirement ${idx + 1}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={reqDraft}
                    onChange={(e) => setReqDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addActiveVisaRequirement();
                      }
                    }}
                    placeholder={
                      lang === 'bn'
                        ? 'নতুন রিকোয়ারমেন্ট লিখুন (যেমন: Valid Passport with 12+ months)'
                        : 'Add requirement item (e.g., Valid Passport with 12+ months)...'
                    }
                    className="min-h-[40px] flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addActiveVisaRequirement}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#0F1E36] bg-white px-4 text-xs font-semibold text-[#0F1E36] hover:bg-[#0F1E36] hover:text-[#F3E5C2] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{lang === 'bn' ? 'চেকলিস্টে যোগ করুন' : 'Add Item'}</span>
                  </button>
                </div>
              </div>

              {/* Per-Visa Dedicated FAQs */}
              <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1E36]">
                    <HelpCircle className="h-4 w-4 text-[#D49B2A]" />
                    <span>
                      {lang === 'bn'
                        ? `${activeVisa.label_bn || activeVisa.label_en} — আলাদা FAQ (${activeVisa.faqs.length})`
                        : `${activeVisa.label_en} — Visa-Specific FAQs (${activeVisa.faqs.length})`}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={addActiveVisaFaq}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D49B2A]/60 bg-[#F3E5C2]/25 px-3 text-xs font-semibold text-[#0F1E36] hover:bg-[#F3E5C2]/50 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#9A6D14]" />
                    <span>{lang === 'bn' ? 'ভিসা FAQ যোগ করুন' : 'Add Visa FAQ'}</span>
                  </button>
                </div>

                {activeVisa.faqs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-4 text-center text-xs text-[#64748B]">
                    {lang === 'bn'
                      ? 'এই ভিসার জন্য এখনো আলাদা FAQ যোগ করা হয়নি।'
                      : 'No visa-specific FAQs added yet for this track.'}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activeVisa.faqs.map((faq, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#CBD5E1] bg-white p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold text-[#9A6D14]">
                            {activeVisa.label_en} · FAQ #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => void removeActiveVisaFaq(idx)}
                            aria-label={`Delete visa FAQ ${idx + 1}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            value={faq.question_en}
                            onChange={(e) => {
                              const next = activeVisa.faqs.map((f, i) =>
                                i === idx ? { ...f, question_en: e.target.value } : f
                              );
                              patchActiveVisa({ faqs: next });
                            }}
                            placeholder="Question (English)"
                            className="min-h-[38px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                          />
                          <input
                            value={faq.question_bn}
                            onChange={(e) => {
                              const next = activeVisa.faqs.map((f, i) =>
                                i === idx ? { ...f, question_bn: e.target.value } : f
                              );
                              patchActiveVisa({ faqs: next });
                            }}
                            placeholder="প্রশ্ন (বাংলা)"
                            className="min-h-[38px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                          />
                          <textarea
                            rows={2}
                            value={faq.answer_en}
                            onChange={(e) => {
                              const next = activeVisa.faqs.map((f, i) =>
                                i === idx ? { ...f, answer_en: e.target.value } : f
                              );
                              patchActiveVisa({ faqs: next });
                            }}
                            placeholder="Answer (English)"
                            className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                          />
                          <textarea
                            rows={2}
                            value={faq.answer_bn}
                            onChange={(e) => {
                              const next = activeVisa.faqs.map((f, i) =>
                                i === idx ? { ...f, answer_bn: e.target.value } : f
                              );
                              patchActiveVisa({ faqs: next });
                            }}
                            placeholder="উত্তর (বাংলা)"
                            className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        ) : null}

        {/* SECTION 4: DEFAULT COUNTRY FAQS (GENERAL FOR ALL VISAS) */}
        <section className="space-y-3 border-t border-[#E2E8F0] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F1E36]">
                {lang === 'bn'
                  ? `৪. দেশের ডিফল্ট / সাধারণ FAQ (${country.faqs.length})`
                  : `4. Default Country-Wide FAQs (${country.faqs.length})`}
              </h4>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {lang === 'bn'
                  ? 'ভিসার ধরন নির্বিশেষে এই দেশ সম্পর্কে সাধারণ প্রশ্নোত্তর (যেমন: জীবনযাত্রার খরচ, এয়ারপোর্ট, অ্যাম্বাসি প্রক্রিয়া)।'
                  : 'General questions about this country displayed below every visa tab and included in SEO FAQ schema.'}
              </p>
            </div>
            <button
              type="button"
              onClick={addDefaultFaq}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0F1E36] bg-white px-3.5 text-xs font-semibold text-[#0F1E36] hover:bg-[#0F1E36] hover:text-[#F3E5C2] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'ডিফল্ট FAQ যোগ করুন' : 'Add Default FAQ'}</span>
            </button>
          </div>

          {country.faqs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-5 text-center text-xs text-[#64748B]">
              {lang === 'bn'
                ? 'এখনো কোনো ডিফল্ট FAQ যোগ করা হয়নি।'
                : 'No default country FAQs added yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {country.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-[#475569]">
                      Default FAQ #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeDefaultFaq(idx)}
                      aria-label={`Delete default FAQ ${idx + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      value={faq.question_en}
                      onChange={(e) => updateDefaultFaq(idx, 'question_en', e.target.value)}
                      placeholder="Question (English)"
                      className="min-h-[38px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                    />
                    <input
                      value={faq.question_bn}
                      onChange={(e) => updateDefaultFaq(idx, 'question_bn', e.target.value)}
                      placeholder="প্রশ্ন (বাংলা)"
                      className="min-h-[38px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer_en}
                      onChange={(e) => updateDefaultFaq(idx, 'answer_en', e.target.value)}
                      placeholder="Answer (English)"
                      className="rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer_bn}
                      onChange={(e) => updateDefaultFaq(idx, 'answer_bn', e.target.value)}
                      placeholder="উত্তর (বাংলা)"
                      className="rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Sticky Footer Action Bar */}
      <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white/95 px-5 py-3.5 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
          <span>
            <span className="font-mono font-semibold text-[#0F1E36]">{visaPrograms.length}</span>{' '}
            {lang === 'bn' ? 'টি ভিসা' : 'visas'} ·{' '}
            <span className="font-mono font-semibold text-[#0F1E36]">
              {totalVisaFaqs + country.faqs.length}
            </span>{' '}
            {lang === 'bn' ? 'টি মোট FAQ' : 'total FAQs'}
          </span>
          <label className="inline-flex items-center gap-1.5 font-medium text-[#9A6D14] cursor-pointer">
            <input
              type="checkbox"
              checked={autoPostFacebook}
              onChange={(e) => setAutoPostFacebook(e.target.checked)}
              className="accent-[#0F1E36]"
            />
            <span>
              {lang === 'bn' ? 'ফেসবুক পেজেও অটো-পোস্ট করুন' : 'Auto-Post to Facebook Page'}
            </span>
          </label>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFC] cursor-pointer"
          >
            {lang === 'bn' ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D49B2A] px-5 text-xs font-semibold text-[#091324] transition-colors hover:bg-[#BC8720] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>
              {saving
                ? lang === 'bn'
                  ? 'সেভ হচ্ছে...'
                  : 'Saving...'
                : lang === 'bn'
                ? 'দেশ ও ভিসা সেভ করুন'
                : 'Save Country & Visas Live'}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
