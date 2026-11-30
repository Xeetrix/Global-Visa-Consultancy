'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { hasPermission } from '@/lib/permissions';
import { sanitizeExternalUrl } from '@/lib/security';
import type { SyncDiagnostics } from '@/lib/dataStore';
import type {
  AttendanceLog,
  AuditLogEntry,
  BlogPost,
  CountryFaq,
  CountryProgram,
  Employee,
  EmployeeRole,
  MarketingPost,
  NoticeItem,
  PermissionKey,
  SiteSettings,
  SuccessStory,
} from '@/lib/types';

type ActionHandler = (
  action: string,
  payload: Record<string, unknown>,
  successMsg: string
) => Promise<boolean>;

export interface AdminMetaInfo {
  socialStatus: {
    facebookConfigured: boolean;
    instagramConfigured: boolean;
    webhookConfigured: boolean;
  };
  vapidConfigured: boolean;
  subscriberCount: number;
  syncDiagnostics?: SyncDiagnostics;
}

const EMPLOYEE_ROLES: EmployeeRole[] = [
  'Super Admin',
  'Senior Counsellor',
  'Junior Counsellor',
  'Document & File Officer',
  'Partner Manager',
  'Accounts Officer',
  'Marketing & Social',
];

// ============================================================
// 5. FULL CRUD WEBSITE CMS TAB (COUNTRIES+FAQS, NOTICES, BLOGS, STORIES)
// ============================================================
export function CmsTab({
  countries,
  notices,
  blogs,
  successStories,
  companyName,
  permissions,
  onAction,
}: {
  countries: CountryProgram[];
  notices: NoticeItem[];
  blogs: BlogPost[];
  successStories: SuccessStory[];
  companyName: string;
  permissions: PermissionKey[];
  onAction: ActionHandler;
}) {
  const canCountries = hasPermission(permissions, 'cms.countries_manage');
  const canNotices = hasPermission(permissions, 'cms.notices_manage');
  const canBlogs = hasPermission(permissions, 'cms.blogs_manage');
  const canStories = hasPermission(permissions, 'cms.stories_manage');

  const defaultTab = canCountries
    ? 'countries'
    : canNotices
    ? 'notices'
    : canBlogs
    ? 'blogs'
    : 'stories';
  const [sub, setSub] = useState<'countries' | 'notices' | 'blogs' | 'stories'>(defaultTab);

  const defaultCountry = countries[0];
  const currentMonthYear = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Country Editor State (with Requirements + 10-FAQ Editor)
  const [editingCountry, setEditingCountry] = useState<CountryProgram | null>(null);
  const [reqDraft, setReqDraft] = useState('');

  // Notice Editor State
  const [noticeForm, setNoticeForm] = useState<Partial<NoticeItem> & { send_push: boolean }>({
    title_en: '',
    title_bn: '',
    category: 'Embassy Update',
    summary_en: '',
    summary_bn: '',
    attachment_drive_url: '',
    is_pinned: false,
    status: 'Published',
    send_push: true,
  });

  // Blog Editor State
  const [blogForm, setBlogForm] = useState<Partial<BlogPost> & { send_push: boolean }>({
    slug: '',
    title_en: '',
    title_bn: '',
    category: 'Study Abroad',
    country_slug: defaultCountry?.slug || '',
    excerpt_en: '',
    excerpt_bn: '',
    content_en: '',
    content_bn: '',
    cover_image_url: defaultCountry?.cover_image_url || '/images/hero-consultancy.jpg',
    author_name: companyName || 'Editorial Team',
    status: 'Published',
    send_push: true,
  });

  // Success Story Editor State
  const [storyForm, setStoryForm] = useState<Partial<SuccessStory>>({
    applicant_name: '',
    country_name_en: defaultCountry?.name_en || '',
    country_name_bn: defaultCountry?.name_bn || '',
    visa_type: '',
    approval_days: '',
    institution: '',
    quote_en: '',
    quote_bn: '',
    grant_month: currentMonthYear,
    status: 'Published',
  });

  const startNewCountry = () => {
    setEditingCountry({
      slug: '',
      name_en: '',
      name_bn: '',
      region: 'Europe',
      visa_types: 'Study / Work Visa',
      processing_time: '6–10 Weeks',
      tuition_or_fee_range: 'EUR 3,000–8,000 / year',
      intake_months: 'September, February',
      short_summary_en: '',
      short_summary_bn: '',
      requirements: ['Valid Passport', 'Academic Transcripts', 'IELTS / Language Proof'],
      faqs: [
        {
          question_en: 'What are the core entry requirements?',
          answer_en: 'Valid passport, attested academic certificates, and financial proof.',
          question_bn: 'আবেদনের মূল যোগ্যতা কী?',
          answer_bn: 'বৈধ পাসপোর্ট, সত্যায়িত একাডেমিক সার্টিফিকেট এবং ফিন্যান্সিয়াল প্রুফ।',
        },
      ],
      cover_image_url: '/images/country-europe-study.jpg',
      featured: true,
      status: 'Active',
      updated_at: new Date().toISOString().slice(0, 10),
    });
  };

  const handleSaveCountry = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCountry) return;
    const ok = await onAction(
      'upsert_country',
      editingCountry as unknown as Record<string, unknown>,
      `Saved ${editingCountry.name_en} (${editingCountry.faqs.length} FAQs live on site).`
    );
    if (ok) setEditingCountry(null);
  };

  const addFaqRow = () => {
    if (!editingCountry) return;
    const emptyFaq: CountryFaq = {
      question_en: '',
      answer_en: '',
      question_bn: '',
      answer_bn: '',
    };
    setEditingCountry({ ...editingCountry, faqs: [...editingCountry.faqs, emptyFaq] });
  };

  const updateFaqRow = (idx: number, field: keyof CountryFaq, value: string) => {
    if (!editingCountry) return;
    const next = editingCountry.faqs.map((f, i) => (i === idx ? { ...f, [field]: value } : f));
    setEditingCountry({ ...editingCountry, faqs: next });
  };

  const removeFaqRow = (idx: number) => {
    if (!editingCountry) return;
    setEditingCountry({
      ...editingCountry,
      faqs: editingCountry.faqs.filter((_, i) => i !== idx),
    });
  };

  const handleSaveNotice = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_notice',
      noticeForm as unknown as Record<string, unknown>,
      noticeForm.notice_id
        ? 'Notice updated live.'
        : 'Notice published live (Push notification triggered if enabled).'
    );
    if (ok) {
      setNoticeForm({
        title_en: '',
        title_bn: '',
        category: 'Embassy Update',
        summary_en: '',
        summary_bn: '',
        attachment_drive_url: '',
        is_pinned: false,
        status: 'Published',
        send_push: true,
      });
    }
  };

  const handleSaveBlog = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_blog',
      blogForm as unknown as Record<string, unknown>,
      'Blog article saved live.'
    );
    if (ok) {
      setBlogForm({
        slug: '',
        title_en: '',
        title_bn: '',
        category: 'Study Abroad',
        country_slug: defaultCountry?.slug || '',
        excerpt_en: '',
        excerpt_bn: '',
        content_en: '',
        content_bn: '',
        cover_image_url: defaultCountry?.cover_image_url || '/images/hero-consultancy.jpg',
        author_name: companyName || 'Editorial Team',
        status: 'Published',
        send_push: true,
      });
    }
  };

  const handleSaveStory = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_story',
      storyForm as unknown as Record<string, unknown>,
      'Visa Success Story published live.'
    );
    if (ok) {
      setStoryForm({
        applicant_name: '',
        country_name_en: defaultCountry?.name_en || '',
        country_name_bn: defaultCountry?.name_bn || '',
        visa_type: '',
        approval_days: '',
        institution: '',
        quote_en: '',
        quote_bn: '',
        grant_month: currentMonthYear,
        status: 'Published',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {canCountries && (
          <button
            type="button"
            onClick={() => setSub('countries')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
              sub === 'countries'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Countries &amp; 10-FAQs ({countries.length})
          </button>
        )}
        {canNotices && (
          <button
            type="button"
            onClick={() => setSub('notices')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
              sub === 'notices'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Notices &amp; Circulars ({notices.length})
          </button>
        )}
        {canBlogs && (
          <button
            type="button"
            onClick={() => setSub('blogs')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
              sub === 'blogs'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Blog Guides ({blogs.length})
          </button>
        )}
        {canStories && (
          <button
            type="button"
            onClick={() => setSub('stories')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
              sub === 'stories'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Success Stories ({successStories.length})
          </button>
        )}
      </div>

      {/* COUNTRIES + 10-FAQ LIVE EDITOR */}
      {sub === 'countries' && canCountries && (
        <div className="space-y-5">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-600">
              Edit country tracks, requirements, and bilingual FAQs — changes publish immediately to
              public pages &amp; SEO Schema.
            </p>
            <button
              type="button"
              onClick={startNewCountry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Country
            </button>
          </div>

          {editingCountry && (
            <form
              onSubmit={handleSaveCountry}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-sm font-semibold text-[#0B1F3A]">
                  {editingCountry.name_en || 'New Destination'} — Full Program &amp; FAQ Editor
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCountry(null)}
                  className="text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  value={editingCountry.name_en}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, name_en: e.target.value })
                  }
                  placeholder="Country Name (EN) *"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.name_bn}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, name_bn: e.target.value })
                  }
                  placeholder="দেশের নাম (বাংলা)"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  required
                  value={editingCountry.slug}
                  onChange={(e) => setEditingCountry({ ...editingCountry, slug: e.target.value })}
                  placeholder="URL slug (e.g., south-korea)"
                  className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.region}
                  onChange={(e) => setEditingCountry({ ...editingCountry, region: e.target.value })}
                  placeholder="Region (Asia / Europe / UK)"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.visa_types}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, visa_types: e.target.value })
                  }
                  placeholder="Visa Types"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.processing_time}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, processing_time: e.target.value })
                  }
                  placeholder="Processing Time"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.tuition_or_fee_range}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, tuition_or_fee_range: e.target.value })
                  }
                  placeholder="Tuition / Fee Range"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.intake_months}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, intake_months: e.target.value })
                  }
                  placeholder="Intake Months"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <input
                  value={editingCountry.cover_image_url}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, cover_image_url: e.target.value })
                  }
                  placeholder="Cover Image URL"
                  className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <textarea
                  rows={2}
                  value={editingCountry.short_summary_en}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, short_summary_en: e.target.value })
                  }
                  placeholder="Short Summary (EN)"
                  className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
                <textarea
                  rows={2}
                  value={editingCountry.short_summary_bn}
                  onChange={(e) =>
                    setEditingCountry({ ...editingCountry, short_summary_bn: e.target.value })
                  }
                  placeholder="সংক্ষিপ্ত বিবরণ (বাংলা)"
                  className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                />
              </div>

              {/* Requirements List Editor */}
              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <p className="font-semibold text-[#0B1F3A]">
                  Eligibility Requirements ({editingCountry.requirements.length})
                </p>
                <div className="space-y-1.5">
                  {editingCountry.requirements.map((req, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        value={req}
                        onChange={(e) => {
                          const next = [...editingCountry.requirements];
                          next[i] = e.target.value;
                          setEditingCountry({ ...editingCountry, requirements: next });
                        }}
                        className="flex-1 h-8 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCountry({
                            ...editingCountry,
                            requirements: editingCountry.requirements.filter((_, idx) => idx !== i),
                          })
                        }
                        aria-label={`Remove requirement ${i + 1}`}
                        className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={reqDraft}
                    onChange={(e) => setReqDraft(e.target.value)}
                    placeholder="Add new requirement..."
                    className="flex-1 h-8 px-2.5 bg-white border border-slate-300 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!reqDraft.trim()) return;
                      setEditingCountry({
                        ...editingCountry,
                        requirements: [...editingCountry.requirements, reqDraft.trim()],
                      });
                      setReqDraft('');
                    }}
                    className="px-3 h-8 border border-slate-300 rounded hover:border-[#0B1F3A] cursor-pointer"
                  >
                    Add Requirement
                  </button>
                </div>
              </div>

              {/* Bilingual 10-FAQ Live Editor */}
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-[#0B1F3A]">
                    Bilingual SEO FAQs ({editingCountry.faqs.length})
                  </p>
                  <button
                    type="button"
                    onClick={addFaqRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[#1D4ED8] border border-[#1D4ED8]/30 rounded hover:bg-blue-50 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    Add FAQ
                  </button>
                </div>
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {editingCountry.faqs.map((faq, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-[#F8F9FA] border border-slate-200 rounded-md space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                          FAQ #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFaqRow(idx)}
                          aria-label={`Remove FAQ ${idx + 1}`}
                          className="text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={faq.question_en}
                          onChange={(e) => updateFaqRow(idx, 'question_en', e.target.value)}
                          placeholder="Question (EN)"
                          className="h-8 px-2.5 bg-white border border-slate-300 rounded"
                        />
                        <input
                          value={faq.question_bn}
                          onChange={(e) => updateFaqRow(idx, 'question_bn', e.target.value)}
                          placeholder="প্রশ্ন (বাংলা)"
                          className="h-8 px-2.5 bg-white border border-slate-300 rounded"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer_en}
                          onChange={(e) => updateFaqRow(idx, 'answer_en', e.target.value)}
                          placeholder="Answer (EN)"
                          className="p-2 bg-white border border-slate-300 rounded"
                        />
                        <textarea
                          rows={2}
                          value={faq.answer_bn}
                          onChange={(e) => updateFaqRow(idx, 'answer_bn', e.target.value)}
                          placeholder="উত্তর (বাংলা)"
                          className="p-2 bg-white border border-slate-300 rounded"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={editingCountry.featured}
                    onChange={(e) =>
                      setEditingCountry({ ...editingCountry, featured: e.target.checked })
                    }
                  />
                  Featured on Home Page
                </label>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md cursor-pointer"
                >
                  Save Country &amp; FAQs Live
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
            {countries.map((c) => (
              <div key={c.slug} className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">
                    {c.name_en} ({c.name_bn})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    /{c.slug} · {c.visa_types} · {c.faqs.length} FAQs · {c.requirements.length}{' '}
                    requirements
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingCountry(c)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded hover:border-[#0B1F3A] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    Edit + FAQs
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction('delete_country', { slug: c.slug }, `Deleted country ${c.name_en}.`)
                    }
                    aria-label={`Delete country ${c.name_en}`}
                    className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NOTICES CRUD + AUTO-PUSH */}
      {sub === 'notices' && canNotices && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={handleSaveNotice}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-[#0B1F3A]">
              {noticeForm.notice_id ? `Edit Notice (${noticeForm.notice_id})` : 'Publish New Notice'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={noticeForm.title_en || ''}
                onChange={(e) => setNoticeForm((f) => ({ ...f, title_en: e.target.value }))}
                placeholder="Notice Title (EN) *"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={noticeForm.title_bn || ''}
                onChange={(e) => setNoticeForm((f) => ({ ...f, title_bn: e.target.value }))}
                placeholder="নোটিশ শিরোনাম (বাংলা)"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={noticeForm.category || ''}
                onChange={(e) => setNoticeForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="Category (Embassy Update / Intake Deadline)"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={noticeForm.attachment_drive_url || ''}
                onChange={(e) =>
                  setNoticeForm((f) => ({ ...f, attachment_drive_url: e.target.value }))
                }
                placeholder="PDF / Google Drive Attachment URL"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                required
                value={noticeForm.summary_en || ''}
                onChange={(e) => setNoticeForm((f) => ({ ...f, summary_en: e.target.value }))}
                placeholder="Summary (EN) *"
                className="p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                value={noticeForm.summary_bn || ''}
                onChange={(e) => setNoticeForm((f) => ({ ...f, summary_bn: e.target.value }))}
                placeholder="বিস্তারিত (বাংলা)"
                className="p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(noticeForm.is_pinned)}
                    onChange={(e) =>
                      setNoticeForm((f) => ({ ...f, is_pinned: e.target.checked }))
                    }
                  />
                  Pin on Homepage
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#1D4ED8] font-medium">
                  <input
                    type="checkbox"
                    checked={noticeForm.send_push}
                    onChange={(e) =>
                      setNoticeForm((f) => ({ ...f, send_push: e.target.checked }))
                    }
                  />
                  Auto-Send Push Notification to All Subscribers
                </label>
              </div>
              <div className="flex items-center gap-2">
                {noticeForm.notice_id && (
                  <button
                    type="button"
                    onClick={() =>
                      setNoticeForm({
                        title_en: '',
                        title_bn: '',
                        category: 'Embassy Update',
                        summary_en: '',
                        summary_bn: '',
                        attachment_drive_url: '',
                        is_pinned: false,
                        status: 'Published',
                        send_push: true,
                      })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-md cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 font-medium text-white bg-[#0B1F3A] rounded-md cursor-pointer"
                >
                  Save &amp; Publish Notice
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {notices.map((n) => (
              <div key={n.notice_id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">
                    {n.title_en}{' '}
                    {n.is_pinned && <span className="text-[#1D4ED8] font-normal">(Pinned)</span>}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {n.notice_id} · {n.category} · {n.publish_date}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setNoticeForm({ ...n, send_push: false })}
                    aria-label={`Edit notice ${n.title_en}`}
                    className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction('delete_notice', { notice_id: n.notice_id }, 'Notice deleted.')
                    }
                    aria-label={`Delete notice ${n.title_en}`}
                    className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BLOGS CRUD + AUTO-PUSH */}
      {sub === 'blogs' && canBlogs && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={handleSaveBlog}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-[#0B1F3A]">
              {blogForm.slug ? `Edit Blog Article (${blogForm.slug})` : 'Publish New Blog Guide'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={blogForm.title_en || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, title_en: e.target.value }))}
                placeholder="Article Title (EN) *"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={blogForm.title_bn || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, title_bn: e.target.value }))}
                placeholder="আর্টিকেল শিরোনাম (বাংলা)"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={blogForm.slug || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="Slug (auto if blank)"
                className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={blogForm.category || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="Category"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={blogForm.author_name || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, author_name: e.target.value }))}
                placeholder="Author Name"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={blogForm.cover_image_url || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, cover_image_url: e.target.value }))}
                placeholder="Cover Image URL"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                value={blogForm.excerpt_en || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, excerpt_en: e.target.value }))}
                placeholder="Excerpt (EN)"
                className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={4}
                required
                value={blogForm.content_en || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, content_en: e.target.value }))}
                placeholder="Markdown Content (EN) *"
                className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={3}
                value={blogForm.content_bn || ''}
                onChange={(e) => setBlogForm((f) => ({ ...f, content_bn: e.target.value }))}
                placeholder="আর্টিকেল কনটেন্ট (বাংলা)"
                className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-1.5 text-[#1D4ED8] font-medium">
                <input
                  type="checkbox"
                  checked={blogForm.send_push}
                  onChange={(e) => setBlogForm((f) => ({ ...f, send_push: e.target.checked }))}
                />
                Auto-Send Push Notification to All Subscribers
              </label>
              <button
                type="submit"
                className="px-4 py-2 font-medium text-white bg-[#0B1F3A] rounded-md cursor-pointer"
              >
                Publish Blog Guide
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {blogs.map((b) => (
              <div key={b.slug} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">{b.title_en}</p>
                  <p className="text-[11px] text-slate-500">
                    /blog/{b.slug} · {b.category} · {b.published_at}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBlogForm({ ...b, send_push: false })}
                    aria-label={`Edit blog ${b.title_en}`}
                    className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction('delete_blog', { slug: b.slug }, 'Blog deleted.')}
                    aria-label={`Delete blog ${b.title_en}`}
                    className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUCCESS STORIES CRUD */}
      {sub === 'stories' && canStories && (
        <div className="space-y-5 text-xs">
          <form
            onSubmit={handleSaveStory}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
              {storyForm.id ? 'Edit Visa Success Story' : 'Add Approved Visa Success Story'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={storyForm.applicant_name || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, applicant_name: e.target.value }))}
                placeholder="Applicant Name (e.g., Farhana T.) *"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                required
                value={storyForm.country_name_en || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, country_name_en: e.target.value }))}
                placeholder="Country (EN) *"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={storyForm.country_name_bn || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, country_name_bn: e.target.value }))}
                placeholder="দেশ (বাংলা)"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                required
                value={storyForm.visa_type || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, visa_type: e.target.value }))}
                placeholder="Visa Type *"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={storyForm.institution || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, institution: e.target.value }))}
                placeholder="University / Employer"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <input
                value={storyForm.approval_days || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, approval_days: e.target.value }))}
                placeholder="Approval Time (e.g., 16 Working Days)"
                className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                value={storyForm.quote_en || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, quote_en: e.target.value }))}
                placeholder="Client Testimonial Quote (EN)"
                className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                value={storyForm.quote_bn || ''}
                onChange={(e) => setStoryForm((f) => ({ ...f, quote_bn: e.target.value }))}
                placeholder="ক্লায়েন্ট রিভিউ (বাংলা)"
                className="sm:col-span-3 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 font-medium text-white bg-[#0B1F3A] rounded-md cursor-pointer"
              >
                Save Success Story
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {successStories.map((s) => (
              <div key={s.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">
                    {s.applicant_name} — {s.country_name_en} ({s.visa_type})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {s.institution} · {s.approval_days}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStoryForm(s)}
                    aria-label={`Edit story ${s.applicant_name}`}
                    className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction('delete_story', { id: s.id }, 'Success story deleted.')
                    }
                    aria-label={`Delete story ${s.applicant_name}`}
                    className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 6. MARKETING, DIRECT META PUBLISHER & PUSH BROADCAST TAB
// ============================================================
export function MarketingTab({
  posts,
  countries,
  meta,
  permissions,
  onAction,
}: {
  posts: MarketingPost[];
  countries: CountryProgram[];
  meta?: AdminMetaInfo;
  permissions: PermissionKey[];
  onAction: ActionHandler;
}) {
  const defaultFocus = countries[0]?.name_en || '';
  const [form, setForm] = useState<Partial<MarketingPost>>({
    scheduled_date: new Date().toISOString().slice(0, 10),
    platform: 'Facebook',
    country_focus: defaultFocus,
    title: '',
    caption_brief: '',
    asset_drive_url: '',
    assigned_to: 'Marketing Desk',
    status: 'Scheduled',
    published_link: '',
  });

  // Push Notification Broadcast State
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushUrl, setPushUrl] = useState('/notices');

  const canDraft = hasPermission(permissions, 'marketing.draft');
  const canPublishMeta = hasPermission(permissions, 'marketing.publish_meta');
  const canTriggerWebhook = hasPermission(permissions, 'marketing.trigger_webhook');
  const canBroadcastPush = hasPermission(permissions, 'marketing.push_broadcast');

  const handleSavePost = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_marketing',
      form as Record<string, unknown>,
      'Marketing post saved.'
    );
    if (ok) {
      setForm({
        scheduled_date: new Date().toISOString().slice(0, 10),
        platform: 'Facebook',
        country_focus: defaultFocus,
        title: '',
        caption_brief: '',
        asset_drive_url: '',
        assigned_to: 'Marketing Desk',
        status: 'Scheduled',
        published_link: '',
      });
    }
  };

  const handleBroadcastPush = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'broadcast_push',
      { title: pushTitle, body: pushBody, url: pushUrl },
      'Push notification broadcast dispatched.'
    );
    if (ok) {
      setPushTitle('');
      setPushBody('');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Live Channel Integration Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">Meta Direct API (FB &amp; IG)</p>
          <p className="font-semibold text-[#0B1F3A] mt-1">
            {meta?.socialStatus.facebookConfigured ? 'Facebook Connected' : 'FB Keys Pending'} ·{' '}
            {meta?.socialStatus.instagramConfigured ? 'Instagram Connected' : 'IG Keys Pending'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">LinkedIn / YouTube Webhook</p>
          <p className="font-semibold text-[#0B1F3A] mt-1">
            {meta?.socialStatus.webhookConfigured ? 'Webhook Active' : 'SOCIAL_WEBHOOK_URL Pending'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-slate-500">Web Push Subscribers</p>
          <p className="font-semibold text-[#0B1F3A] mt-1">
            <span className="font-mono">{meta?.subscriberCount ?? 0}</span> active devices (
            {meta?.vapidConfigured ? 'VAPID Ready' : 'VAPID Keys Pending'})
          </p>
        </div>
      </div>

      {/* Instant Push Notification Broadcast */}
      {canBroadcastPush && (
        <form
          onSubmit={handleBroadcastPush}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              Instant Push Notification Broadcast (All Subscribed Visitors)
            </h3>
            <span className="text-[11px] text-slate-500">
              Also fires automatically on new Notice / Blog publish
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={pushTitle}
              onChange={(e) => setPushTitle(e.target.value)}
              placeholder="Alert Headline (e.g., Germany Intake Open!)"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              value={pushBody}
              onChange={(e) => setPushBody(e.target.value)}
              placeholder="Short notification message..."
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              value={pushUrl}
              onChange={(e) => setPushUrl(e.target.value)}
              placeholder="Target link (e.g., /notices or /countries/germany)"
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              Send Push Broadcast Now
            </button>
          </div>
        </form>
      )}

      {/* Create / Edit Social Post */}
      {canDraft && (
        <form
          onSubmit={handleSavePost}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-[#0B1F3A]">
            {form.post_id ? `Edit Social Post (${form.post_id})` : 'Draft Social Media Post'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              aria-label="Social platform"
              value={form.platform || 'Facebook'}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  platform: e.target.value as MarketingPost['platform'],
                }))
              }
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            >
              <option value="Facebook">Facebook (Direct Meta API)</option>
              <option value="Instagram">Instagram (Direct Meta API)</option>
              <option value="LinkedIn">LinkedIn (Webhook)</option>
              <option value="YouTube">YouTube (Webhook)</option>
              <option value="TikTok">TikTok (Webhook)</option>
            </select>
            <input
              type="date"
              value={form.scheduled_date || ''}
              onChange={(e) => setForm((f) => ({ ...f, scheduled_date: e.target.value }))}
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              value={form.title || ''}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Campaign Title *"
              className="sm:col-span-2 h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <textarea
              rows={2}
              required
              value={form.caption_brief || ''}
              onChange={(e) => setForm((f) => ({ ...f, caption_brief: e.target.value }))}
              placeholder="Full post caption text (used directly by Meta Graph API) *"
              className="sm:col-span-4 p-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              value={form.asset_drive_url || ''}
              onChange={(e) => setForm((f) => ({ ...f, asset_drive_url: e.target.value }))}
              placeholder="Public Image URL (required for Instagram; optional for Facebook)"
              className="sm:col-span-3 h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="h-9 px-4 font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md cursor-pointer"
            >
              Save to Calendar
            </button>
          </div>
        </form>
      )}

      {/* Social Posts List with Direct Publish Actions */}
      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
        {posts.map((post) => {
          const isMeta = post.platform === 'Facebook' || post.platform === 'Instagram';
          const canPublishThis = isMeta ? canPublishMeta : canTriggerWebhook;
          const pubHref = sanitizeExternalUrl(post.published_link);
          return (
            <div key={post.post_id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#1D4ED8]">
                    {post.platform}
                  </span>
                  <span className="font-semibold text-[#0B1F3A]">{post.title}</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    ({post.scheduled_date} · {post.status})
                  </span>
                </div>
                <p className="text-slate-600 line-clamp-2">{post.caption_brief}</p>
                {post.publish_log && (
                  <p className="text-[11px] text-slate-500 font-mono">{post.publish_log}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {pubHref && (
                  <a
                    href={pubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#16A34A] hover:underline font-medium"
                  >
                    Live <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                {canPublishThis && (
                  <button
                    type="button"
                    onClick={() =>
                      onAction(
                        'publish_social_post',
                        post as unknown as Record<string, unknown>,
                        `Published to ${post.platform}.`
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded cursor-pointer"
                  >
                    <Send className="w-3 h-3" aria-hidden="true" />
                    {isMeta ? `Publish to ${post.platform}` : 'Send Webhook'}
                  </button>
                )}
                {canDraft && (
                  <>
                    <button
                      type="button"
                      onClick={() => setForm(post)}
                      aria-label={`Edit post ${post.title}`}
                      className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('delete_marketing', { post_id: post.post_id }, 'Post deleted.')
                      }
                      aria-label={`Delete post ${post.title}`}
                      className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================
// 7. TEAM, ULTRA-GRANULAR RBAC & ATTENDANCE TAB
// ============================================================
export function TeamTab({
  employees,
  attendance,
  currentUserEmail,
  permissions,
  onAction,
  onOpenPermissions,
}: {
  employees: Employee[];
  attendance: AttendanceLog[];
  currentUserEmail: string;
  permissions: PermissionKey[];
  onAction: ActionHandler;
  onOpenPermissions: (emp: Employee) => void;
}) {
  const [empForm, setEmpForm] = useState<Partial<Employee> & { new_pin?: string }>({
    full_name: '',
    email: '',
    phone: '',
    role: 'Junior Counsellor',
    department: 'Counselling',
    status: 'Active',
    new_pin: '',
  });

  const canManageStaff = hasPermission(permissions, 'team.manage_staff');
  const canManagePerms = hasPermission(permissions, 'team.manage_permissions');
  const canSelfCheckin = hasPermission(permissions, 'attendance.self_checkin');
  const canViewAllAttendance = hasPermission(permissions, 'attendance.view_all');

  const handleSaveEmployee = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_employee',
      empForm as Record<string, unknown>,
      'Staff account saved.'
    );
    if (ok) {
      setEmpForm({
        full_name: '',
        email: '',
        phone: '',
        role: 'Junior Counsellor',
        department: 'Counselling',
        status: 'Active',
        new_pin: '',
      });
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Attendance Action Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            Daily Staff Attendance &amp; 10:30 AM Alert Desk
          </h3>
          <p className="text-slate-500 mt-0.5">
            Signed in as <span className="font-mono text-[#0B1F3A]">{currentUserEmail}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canSelfCheckin && (
            <button
              type="button"
              onClick={() =>
                onAction(
                  'log_attendance',
                  { email: currentUserEmail, status: 'Present', note: 'Checked in via portal' },
                  'Attendance recorded for today.'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Check In Today
            </button>
          )}
          {canViewAllAttendance && (
            <button
              type="button"
              onClick={() =>
                onAction(
                  'check_morning_attendance',
                  {},
                  'Morning attendance audit completed & alerts dispatched.'
                )
              }
              className="px-3.5 py-2 font-medium text-[#0B1F3A] bg-white border border-slate-300 hover:border-[#0B1F3A] rounded-md cursor-pointer"
            >
              Run 10:30 AM Missing Alert
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Staff Form */}
      {canManageStaff && (
        <form
          onSubmit={handleSaveEmployee}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-[#0B1F3A]">
            {empForm.employee_id ? `Edit Staff (${empForm.employee_id})` : 'Add New Staff Account'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={empForm.full_name || ''}
              onChange={(e) => setEmpForm((f) => ({ ...f, full_name: e.target.value }))}
              placeholder="Staff Full Name *"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              type="email"
              value={empForm.email || ''}
              onChange={(e) => setEmpForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="Staff Login Email *"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              value={empForm.phone || ''}
              onChange={(e) => setEmpForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="Phone"
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <select
              aria-label="Staff role"
              value={empForm.role || 'Junior Counsellor'}
              onChange={(e) =>
                setEmpForm((f) => ({ ...f, role: e.target.value as EmployeeRole }))
              }
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            >
              {EMPLOYEE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              value={empForm.department || ''}
              onChange={(e) => setEmpForm((f) => ({ ...f, department: e.target.value }))}
              placeholder="Department"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              type="password"
              value={empForm.new_pin || ''}
              onChange={(e) => setEmpForm((f) => ({ ...f, new_pin: e.target.value }))}
              placeholder={
                empForm.employee_id ? 'New PIN (leave blank to keep)' : 'Set 4–16 char PIN *'
              }
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex justify-end gap-2">
            {empForm.employee_id && (
              <button
                type="button"
                onClick={() =>
                  setEmpForm({
                    full_name: '',
                    email: '',
                    phone: '',
                    role: 'Junior Counsellor',
                    department: 'Counselling',
                    status: 'Active',
                    new_pin: '',
                  })
                }
                className="px-3 py-1.5 border border-slate-300 rounded-md cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="px-4 py-2 font-medium text-white bg-[#0B1F3A] rounded-md cursor-pointer"
            >
              Save Staff Account
            </button>
          </div>
        </form>
      )}

      {/* Staff Directory with Ultra-Granular Permissions Trigger */}
      {employees.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Staff Member</th>
                  <th className="px-4 py-3 font-medium">Role &amp; Department</th>
                  <th className="px-4 py-3 font-medium">PIN &amp; Status</th>
                  <th className="px-4 py-3 font-medium text-right">Granular Access &amp; Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp.employee_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B1F3A]">{emp.full_name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{emp.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B1F3A]">{emp.role}</p>
                      <p className="text-[11px] text-slate-500">{emp.department}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className={emp.status === 'Active' ? 'text-[#16A34A] font-medium' : 'text-slate-400'}>
                        {emp.status}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {emp.pin_hash ? 'PIN Set' : 'No PIN'} ·{' '}
                        {emp.permissions?.length || 0} custom perms
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {canManagePerms && (
                          <button
                            type="button"
                            onClick={() => onOpenPermissions(emp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-[#1D4ED8] bg-blue-50 border border-[#1D4ED8]/30 hover:bg-blue-100 rounded cursor-pointer"
                          >
                            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                            Permissions (51)
                          </button>
                        )}
                        {canManageStaff && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEmpForm({ ...emp, new_pin: '' })}
                              aria-label={`Edit staff ${emp.full_name}`}
                              className="p-1.5 text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {emp.role !== 'Super Admin' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onAction(
                                    'delete_employee',
                                    { employee_id: emp.employee_id },
                                    `Removed staff ${emp.full_name}.`
                                  )
                                }
                                aria-label={`Delete staff ${emp.full_name}`}
                                className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attendance Log */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 bg-[#F8F9FA] border-b border-slate-200 font-semibold text-[#0B1F3A]">
          Recent Attendance Logs ({attendance.length})
        </div>
        <div className="divide-y divide-slate-100">
          {attendance.slice(0, 12).map((a) => (
            <div key={a.log_id} className="px-4 py-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-medium text-[#0B1F3A]">{a.employee_name}</span>{' '}
                <span className="text-slate-500">({a.date})</span>
              </div>
              <div className="font-mono text-[11px] text-slate-600">
                In: {a.check_in_time} · {a.status}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 8. COMPLETE BILINGUAL SETTINGS, AUDIT LOGS & CLEAR DEMO DATA
// ============================================================
export function SettingsTab({
  settings,
  syncDiagnostics,
  auditLogs,
  permissions,
  onAction,
}: {
  settings: SiteSettings;
  syncDiagnostics?: SyncDiagnostics;
  auditLogs: AuditLogEntry[];
  permissions: PermissionKey[];
  onAction: ActionHandler;
}) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [clearConfirm, setClearConfirm] = useState('');
  const [clearCountries, setClearCountries] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const canEditSettings = hasPermission(permissions, 'settings.view_edit');
  const canClearDemo = hasPermission(permissions, 'settings.clear_demo');
  const canViewAudit = hasPermission(permissions, 'audit.view');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await onAction(
      'save_settings',
      form as unknown as Record<string, unknown>,
      'Live site branding, contact & metrics saved! Refresh public site to see immediately.'
    );
  };

  const handleClearDemo = async () => {
    if (clearConfirm.trim().toUpperCase() !== 'CLEAR') return;
    const ok = await onAction(
      'clear_demo_data',
      { includeCountries: clearCountries },
      clearCountries
        ? 'All operational data & Countries cleared cleanly.'
        : 'All operational data cleared. Ready for live operations.'
    );
    if (ok) {
      setClearConfirm('');
      setClearCountries(false);
    }
  };

  const field = (
    id: string,
    label: string,
    key: keyof SiteSettings,
    mono = false
  ) => (
    <div key={key}>
      <label htmlFor={id} className="block font-medium text-[#0B1F3A] mb-1">
        {label}
      </label>
      <input
        id={id}
        disabled={!canEditSettings}
        value={form[key] || ''}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className={`w-full h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md focus:bg-white focus:border-[#1D4ED8] focus:outline-none disabled:opacity-60 ${
          mono ? 'font-mono' : ''
        }`}
      />
    </div>
  );

  return (
    <div className="space-y-6 text-xs">
      {/* Live Sync Diagnostics Card */}
      {syncDiagnostics && (
        <div
          className={`bg-white border rounded-lg p-5 space-y-3 ${
            syncDiagnostics.status === 'connected'
              ? 'border-[#16A34A]/40'
              : syncDiagnostics.status === 'local'
              ? 'border-slate-200'
              : 'border-amber-300 bg-amber-50/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#0B1F3A]">
                Google Sheets Backend Status:{' '}
                <span
                  className={
                    syncDiagnostics.status === 'connected'
                      ? 'text-[#16A34A]'
                      : syncDiagnostics.status === 'local'
                      ? 'text-[#1D4ED8]'
                      : 'text-amber-700'
                  }
                >
                  {syncDiagnostics.status.toUpperCase()}
                </span>
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                {syncDiagnostics.message}
              </p>
              {syncDiagnostics.details?.spreadsheetName && (
                <p className="font-mono text-[11px] text-slate-500 mt-1">
                  Sheet: {syncDiagnostics.details.spreadsheetName} · Code.gs v
                  {syncDiagnostics.details.scriptVersion || '2.2'}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                onAction(
                  'test_sheets_connection',
                  {},
                  'Live Google Sheets connection verified!'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white hover:border-[#0B1F3A] rounded-md font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Test Live Sync
            </button>
          </div>

          {(syncDiagnostics.status === 'unauthorized' || syncDiagnostics.status === 'error') && (
            <div className="bg-white border border-amber-200 rounded-md p-3.5 text-[11px] text-slate-700 space-y-1.5">
              <p className="font-semibold text-[#0B1F3A]">
                Quick Fix Checklist (Google Apps Script &rarr; VisaConsultancy_MasterDB):
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>
                  Paste the latest <span className="font-mono">google-apps-script/Code.gs (v2.2)</span>{' '}
                  into Extensions &rarr; Apps Script and Save.
                </li>
                <li>
                  Open Apps Script &rarr; <span className="font-medium">Project Settings &rarr; Script Properties</span>{' '}
                  and ensure <span className="font-mono">API_SECRET</span> (or{' '}
                  <span className="font-mono">APPS_SCRIPT_SECRET</span>) matches your Vercel{' '}
                  <span className="font-mono">APPS_SCRIPT_SECRET</span> exactly.
                </li>
                <li>
                  Click <span className="font-medium">Deploy &rarr; Manage deployments &rarr; Edit</span>{' '}
                  &rarr; Version: <span className="font-medium">New version</span> (Execute as: Me,
                  Access: Anyone) &rarr; Deploy, and confirm your URL ends with{' '}
                  <span className="font-mono">/exec</span>.
                </li>
              </ol>
            </div>
          )}
        </div>
      )}

      {canEditSettings && (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0B1F3A]">
                100% Dynamic Branding, Contact, Social &amp; Hero Metrics
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Every edit saves atomically to Google Sheet Settings (with Plain Text phone lock) &amp;
                instantly updates the live site.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAction('test_webhook', {}, 'Test webhook dispatched.')}
                className="px-3 py-2 border border-slate-300 rounded-md hover:border-[#0B1F3A] cursor-pointer"
              >
                Test Webhook
              </button>
              <button
                type="submit"
                className="px-5 py-2 font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
              >
                Save All Live Settings
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {field('set-cname', 'Company Name (English)', 'company_name')}
            {field('set-cname-bn', 'প্রতিষ্ঠানের নাম (বাংলা)', 'company_name_bn')}
            {field('set-tag', 'Tagline (English)', 'tagline')}
            {field('set-tag-bn', 'ট্যাগলাইন (বাংলা)', 'tagline_bn')}
            {field('set-phone', 'Phone Number (English)', 'phone', true)}
            {field('set-phone-bn', 'ফোন নম্বর (বাংলা)', 'phone_bn', true)}
            {field('set-wa', 'WhatsApp Number (digits with country code)', 'whatsapp_number', true)}
            {field('set-email', 'Official Email', 'email', true)}
            {field('set-addr', 'Office Address (English)', 'address')}
            {field('set-addr-bn', 'অফিসের ঠিকানা (বাংলা)', 'address_bn')}
            {field('set-hrs', 'Office Hours (English)', 'office_hours')}
            {field('set-hrs-bn', 'অফিস সময় (বাংলা)', 'office_hours_bn')}
            {field('set-logo', 'Logo Image URL (leave blank for serif wordmark)', 'logo_url')}
            {field('set-heroimg', 'Hero Banner Image URL', 'hero_image_url')}
            {field('set-fb', 'Facebook Page URL', 'facebook_url')}
            {field('set-ig', 'Instagram Profile URL', 'instagram_url')}
            {field('set-yt', 'YouTube Channel URL', 'youtube_url')}
            {field('set-li', 'LinkedIn Page URL', 'linkedin_url')}
            {field('set-htitle', 'Hero Headline (English)', 'hero_title')}
            {field('set-htitle-bn', 'হিরো শিরোনাম (বাংলা)', 'hero_title_bn')}
            {field('set-hsub', 'Hero Subtitle (English)', 'hero_subtitle')}
            {field('set-hsub-bn', 'হিরো সাবটাইটেল (বাংলা)', 'hero_subtitle_bn')}
            {field('set-waintro', 'WhatsApp Menu Intro (English)', 'whatsapp_menu_intro')}
            {field('set-waintro-bn', 'WhatsApp মেনু ইন্ট্রো (বাংলা)', 'whatsapp_menu_intro_bn')}
            {field('set-disc', 'Footer Legal Disclaimer (English)', 'footer_disclaimer')}
            {field('set-disc-bn', 'ফুটার ডিসক্লেইমার (বাংলা)', 'footer_disclaimer_bn')}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h4 className="font-semibold text-[#0B1F3A]">
              Homepage 4 Dynamic Metrics (Leave blank to hide)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {field('set-s1v', 'Metric 1 Value', 'stat_1_value', true)}
              {field('set-s1e', 'Metric 1 Label (EN)', 'stat_1_label_en')}
              {field('set-s1b', 'Metric 1 Label (BN)', 'stat_1_label_bn')}

              {field('set-s2v', 'Metric 2 Value', 'stat_2_value', true)}
              {field('set-s2e', 'Metric 2 Label (EN)', 'stat_2_label_en')}
              {field('set-s2b', 'Metric 2 Label (BN)', 'stat_2_label_bn')}

              {field('set-s3v', 'Metric 3 Value', 'stat_3_value', true)}
              {field('set-s3e', 'Metric 3 Label (EN)', 'stat_3_label_en')}
              {field('set-s3b', 'Metric 3 Label (BN)', 'stat_3_label_bn')}

              {field('set-s4v', 'Metric 4 Value', 'stat_4_value', true)}
              {field('set-s4e', 'Metric 4 Label (EN)', 'stat_4_label_en')}
              {field('set-s4b', 'Metric 4 Label (BN)', 'stat_4_label_bn')}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md cursor-pointer"
            >
              Save Settings to Live Site
            </button>
          </div>
        </form>
      )}

      {/* System Audit Logs */}
      {canViewAudit && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3 bg-[#F8F9FA] border-b border-slate-200 font-semibold text-[#0B1F3A]">
            Security &amp; Action Audit Trail ({auditLogs.length})
          </div>
          {auditLogs.length === 0 ? (
            <p className="p-5 text-center text-slate-500">No audit entries recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {auditLogs.slice(0, 30).map((log) => (
                <div key={log.audit_id} className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#0B1F3A]">{log.actor_name}</span>{' '}
                    <span className="font-mono text-[11px] text-[#1D4ED8]">{log.action}</span>{' '}
                    <span className="text-slate-600">— {log.summary}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clear All Data (Go-Live Fresh Start) */}
      {canClearDemo && (
        <div className="bg-white border border-red-200 rounded-lg p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-red-800">
                Reset Operational Data (Go-Live Fresh Start)
              </h3>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                Removes all Leads, Student Files, Payments, Partners, Partner Ledger, Notices,
                Blogs, Success Stories, Marketing drafts, Attendance, and Audit rows from Google
                Sheets &amp; local cache. Keeps your Settings and Admin login intact.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={clearCountries}
              onChange={(e) => setClearCountries(e.target.checked)}
              className="rounded border-slate-300"
            />
            Also clear all rows in the Countries tab
          </label>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              aria-label="Type CLEAR to confirm data reset"
              value={clearConfirm}
              onChange={(e) => setClearConfirm(e.target.value)}
              placeholder='Type "CLEAR" to confirm'
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-red-300 rounded-md w-56"
            />
            <button
              type="button"
              disabled={clearConfirm.trim().toUpperCase() !== 'CLEAR'}
              onClick={handleClearDemo}
              className="px-4 py-2 font-medium text-white bg-red-700 hover:bg-red-800 disabled:opacity-40 rounded-md cursor-pointer"
            >
              Clear Selected Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
