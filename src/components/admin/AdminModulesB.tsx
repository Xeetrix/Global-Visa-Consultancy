'use client';

import { FormEvent, useState } from 'react';
import { Bell, CheckCircle2, Plus, Send } from 'lucide-react';
import type { AdminActionFn } from './AdminModulesA';
import type {
  AttendanceLog,
  BlogPost,
  CountryProgram,
  Employee,
  MarketingPost,
  NoticeItem,
  SiteSettings,
} from '@/lib/types';

interface CmsTabProps {
  countries: CountryProgram[];
  notices: NoticeItem[];
  blogs: BlogPost[];
  onAction: AdminActionFn;
}

export function CmsTab({ countries, notices, blogs, onAction }: CmsTabProps) {
  const [subTab, setSubTab] = useState<'countries' | 'notices' | 'blogs'>('countries');

  const [countryForm, setCountryForm] = useState({
    slug: '',
    name_en: '',
    name_bn: '',
    region: 'Europe',
    visa_types: 'Student & Work Visa',
    processing_time: '6–10 weeks',
    tuition_or_fee_range: 'EUR 1,000 – 4,000 / year',
    intake_months: 'March · September',
    short_summary_en: '',
    short_summary_bn: '',
  });

  const [noticeForm, setNoticeForm] = useState({
    title_en: '',
    title_bn: '',
    category: 'Embassy Update',
    summary_en: '',
    summary_bn: '',
    attachment_drive_url: '',
    is_pinned: false,
  });

  const [blogForm, setBlogForm] = useState({
    slug: '',
    title_en: '',
    title_bn: '',
    category: 'Visa Guide',
    country_slug: countries[0]?.slug || 'south-korea',
    excerpt_en: '',
    excerpt_bn: '',
    content_en: '',
    content_bn: '',
    author_name: 'Advisory Desk',
  });

  const handleSaveCountry = async (e: FormEvent) => {
    e.preventDefault();
    const slug = (countryForm.slug || countryForm.name_en)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const existing = countries.find((c) => c.slug === slug);
    const defaultFaqs =
      existing?.faqs && existing.faqs.length > 0
        ? existing.faqs
        : Array.from({ length: 10 }, (_, idx) => ({
            question_en: `Key ${countryForm.name_en} visa question #${idx + 1}`,
            answer_en: `Contact our ${countryForm.name_en} desk for current statutory documentation and processing guidance.`,
            question_bn: `${countryForm.name_bn || countryForm.name_en} ভিসা প্রশ্ন #${idx + 1}`,
            answer_bn: `সর্বশেষ ডকুমেন্টেশন ও অ্যাম্বাসি নিয়ম জানতে আমাদের ডেস্কে যোগাযোগ করুন।`,
          }));

    const ok = await onAction(
      'upsert_country',
      {
        ...countryForm,
        slug,
        requirements: existing?.requirements || [
          'Valid passport with 12+ months remaining validity',
          'Verified academic transcripts and language score',
          'Proof of financial solvency / sponsorship',
        ],
        faqs: defaultFaqs,
        cover_image_url: existing?.cover_image_url || '/images/country-europe-uk.jpg',
        featured: true,
        status: 'Active',
      },
      `Published country page /countries/${slug} and refreshed ISR cache.`
    );
    if (ok) {
      setCountryForm({
        slug: '',
        name_en: '',
        name_bn: '',
        region: 'Europe',
        visa_types: 'Student & Work Visa',
        processing_time: '6–10 weeks',
        tuition_or_fee_range: 'EUR 1,000 – 4,000 / year',
        intake_months: 'March · September',
        short_summary_en: '',
        short_summary_bn: '',
      });
    }
  };

  const handleSaveNotice = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_notice',
      { ...noticeForm, status: 'Published' },
      'Published notice and refreshed public website.'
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
      });
    }
  };

  const handleSaveBlog = async (e: FormEvent) => {
    e.preventDefault();
    const slug = (blogForm.slug || blogForm.title_en).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const ok = await onAction(
      'upsert_blog',
      { ...blogForm, slug, status: 'Published', cover_image_url: '/images/country-korea-asia.jpg' },
      `Published blog article /blog/${slug}.`
    );
    if (ok) {
      setBlogForm({
        slug: '',
        title_en: '',
        title_bn: '',
        category: 'Visa Guide',
        country_slug: countries[0]?.slug || 'south-korea',
        excerpt_en: '',
        excerpt_bn: '',
        content_en: '',
        content_bn: '',
        author_name: 'Advisory Desk',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex p-1 bg-slate-200/70 rounded-md">
        {(['countries', 'notices', 'blogs'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSubTab(t)}
            className={`px-4 py-1.5 text-xs font-medium rounded-sm capitalize cursor-pointer ${
              subTab === t ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600'
            }`}
          >
            {t} ({t === 'countries' ? countries.length : t === 'notices' ? notices.length : blogs.length})
          </button>
        ))}
      </div>

      {subTab === 'countries' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveCountry} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-base font-medium text-[#0B1F3A]">Add or Update Country Destination</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                required
                placeholder="Country Name (EN) *"
                value={countryForm.name_en}
                onChange={(e) => setCountryForm({ ...countryForm, name_en: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Country Name (বাংলা)"
                value={countryForm.name_bn}
                onChange={(e) => setCountryForm({ ...countryForm, name_bn: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="URL Slug (e.g. japan)"
                value={countryForm.slug}
                onChange={(e) => setCountryForm({ ...countryForm, slug: e.target.value })}
                className="h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
              />
              <input
                placeholder="Region (e.g. East Asia)"
                value={countryForm.region}
                onChange={(e) => setCountryForm({ ...countryForm, region: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Visa Types"
                value={countryForm.visa_types}
                onChange={(e) => setCountryForm({ ...countryForm, visa_types: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Processing Time"
                value={countryForm.processing_time}
                onChange={(e) => setCountryForm({ ...countryForm, processing_time: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <textarea
                required
                rows={2}
                placeholder="Short Summary (English) *"
                value={countryForm.short_summary_en}
                onChange={(e) => setCountryForm({ ...countryForm, short_summary_en: e.target.value })}
                className="p-3 text-xs border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                placeholder="Short Summary (বাংলা)"
                value={countryForm.short_summary_bn}
                onChange={(e) => setCountryForm({ ...countryForm, short_summary_bn: e.target.value })}
                className="p-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
            >
              Save Country & Refresh Site
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {countries.map((c) => (
              <div key={c.slug} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">
                    {c.name_en} ({c.name_bn})
                  </p>
                  <p className="text-slate-500">
                    /countries/{c.slug} · {c.faqs.length} FAQs · {c.processing_time}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCountryForm({
                      slug: c.slug,
                      name_en: c.name_en,
                      name_bn: c.name_bn,
                      region: c.region,
                      visa_types: c.visa_types,
                      processing_time: c.processing_time,
                      tuition_or_fee_range: c.tuition_or_fee_range,
                      intake_months: c.intake_months,
                      short_summary_en: c.short_summary_en,
                      short_summary_bn: c.short_summary_bn,
                    })
                  }
                  className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'notices' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveNotice} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-base font-medium text-[#0B1F3A]">Publish Notice / Circular</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                required
                placeholder="Notice Title (EN) *"
                value={noticeForm.title_en}
                onChange={(e) => setNoticeForm({ ...noticeForm, title_en: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Notice Title (বাংলা)"
                value={noticeForm.title_bn}
                onChange={(e) => setNoticeForm({ ...noticeForm, title_bn: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Category (e.g. Embassy Update)"
                value={noticeForm.category}
                onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <textarea
                required
                rows={2}
                placeholder="Summary (EN) *"
                value={noticeForm.summary_en}
                onChange={(e) => setNoticeForm({ ...noticeForm, summary_en: e.target.value })}
                className="p-3 text-xs border border-slate-300 rounded-md"
              />
              <textarea
                rows={2}
                placeholder="Summary (বাংলা)"
                value={noticeForm.summary_bn}
                onChange={(e) => setNoticeForm({ ...noticeForm, summary_bn: e.target.value })}
                className="p-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <input
                placeholder="Google Drive Circular URL (optional)"
                value={noticeForm.attachment_drive_url}
                onChange={(e) =>
                  setNoticeForm({ ...noticeForm, attachment_drive_url: e.target.value })
                }
                className="flex-1 h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={noticeForm.is_pinned}
                  onChange={(e) => setNoticeForm({ ...noticeForm, is_pinned: e.target.checked })}
                />
                Pin Notice
              </label>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md cursor-pointer"
              >
                Publish Notice
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {notices.map((n) => (
              <div key={n.notice_id} className="p-4 text-xs">
                <p className="font-mono text-slate-500">
                  {n.publish_date} · {n.category} {n.is_pinned ? '· Pinned' : ''}
                </p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">{n.title_en}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'blogs' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveBlog} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="text-base font-medium text-[#0B1F3A]">Publish SEO Blog Guide</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                required
                placeholder="Article Title (EN) *"
                value={blogForm.title_en}
                onChange={(e) => setBlogForm({ ...blogForm, title_en: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Article Title (বাংলা)"
                value={blogForm.title_bn}
                onChange={(e) => setBlogForm({ ...blogForm, title_bn: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
              <input
                placeholder="Author Name"
                value={blogForm.author_name}
                onChange={(e) => setBlogForm({ ...blogForm, author_name: e.target.value })}
                className="h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <input
              required
              placeholder="Short Excerpt (EN) *"
              value={blogForm.excerpt_en}
              onChange={(e) => setBlogForm({ ...blogForm, excerpt_en: e.target.value })}
              className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md"
            />
            <textarea
              required
              rows={4}
              placeholder="Full Article Body (EN) *"
              value={blogForm.content_en}
              onChange={(e) => setBlogForm({ ...blogForm, content_en: e.target.value })}
              className="w-full p-3 text-xs border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md cursor-pointer"
            >
              Publish Blog Post
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {blogs.map((b) => (
              <div key={b.slug} className="p-4 text-xs">
                <p className="font-mono text-slate-500">
                  {b.published_at} · /blog/{b.slug}
                </p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">{b.title_en}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface TeamTabProps {
  employees: Employee[];
  attendance: AttendanceLog[];
  onAction: AdminActionFn;
}

export function TeamTab({ employees, attendance, onAction }: TeamTabProps) {
  const [empForm, setEmpForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'Senior Counsellor' as Employee['role'],
    department: 'South Korea Desk',
    new_pin: '',
  });
  const [taskEmployeeId, setTaskEmployeeId] = useState(employees[0]?.employee_id || '');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState(new Date().toISOString().slice(0, 10));

  const handleAddEmployee = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_employee',
      {
        ...empForm,
        assigned_tasks: [],
        doc_folder_url: 'https://drive.google.com',
        status: 'Active',
      },
      `Added staff member ${empForm.full_name} with server-hashed PIN.`
    );
    if (ok) {
      setEmpForm({
        full_name: '',
        email: '',
        phone: '',
        role: 'Senior Counsellor',
        department: 'South Korea Desk',
        new_pin: '',
      });
    }
  };

  const handleAssignTask = async (e: FormEvent) => {
    e.preventDefault();
    const target = employees.find((emp) => emp.employee_id === taskEmployeeId);
    if (!target || !taskTitle.trim()) return;
    const nextTasks = [
      {
        task_id: `TSK-${Date.now().toString().slice(-4)}`,
        title: taskTitle.trim(),
        due_date: taskDue,
        status: 'Open' as const,
      },
      ...target.assigned_tasks,
    ];
    const ok = await onAction(
      'upsert_employee',
      { ...target, assigned_tasks: nextTasks },
      `Assigned task to ${target.full_name}.`
    );
    if (ok) setTaskTitle('');
  };

  const toggleTask = async (emp: Employee, taskId: string) => {
    const nextTasks = emp.assigned_tasks.map((t) =>
      t.task_id === taskId ? { ...t, status: t.status === 'Done' ? 'Open' : 'Done' } : t
    );
    await onAction(
      'upsert_employee',
      { ...emp, assigned_tasks: nextTasks },
      'Updated task status.'
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg p-5">
        <div>
          <p className="text-sm font-semibold text-[#0B1F3A]">Morning Attendance Alert Engine</p>
          <p className="text-xs text-slate-600 mt-0.5">
            Automatically detects active employees missing today’s check-in and triggers the admin
            email & webhook alert.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            void onAction(
              'check_morning_attendance',
              {},
              'Morning attendance audit completed — missing staff alert dispatched if applicable.'
            )
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md whitespace-nowrap cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" aria-hidden="true" />
          Run Morning Alert Check
        </button>
      </div>

      {/* Add Staff + Assign Task */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddEmployee} className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-base font-medium text-[#0B1F3A]">Add Team Member</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Full Name *"
              value={empForm.full_name}
              onChange={(e) => setEmpForm({ ...empForm, full_name: e.target.value })}
              className="h-9 px-3 text-xs border border-slate-300 rounded-md"
            />
            <input
              required
              type="email"
              placeholder="Work Email *"
              value={empForm.email}
              onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
              className="h-9 px-3 text-xs border border-slate-300 rounded-md"
            />
            <input
              placeholder="Phone"
              value={empForm.phone}
              onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
              className="h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
            <select
              value={empForm.role}
              onChange={(e) => setEmpForm({ ...empForm, role: e.target.value as Employee['role'] })}
              className="h-9 px-3 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md"
            >
              <option value="Senior Counsellor">Senior Counsellor</option>
              <option value="File Processor">File Processor</option>
              <option value="Accounts">Accounts</option>
              <option value="Marketing">Marketing</option>
              <option value="Super Admin">Super Admin</option>
            </select>
            <input
              placeholder="Department"
              value={empForm.department}
              onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
              className="h-9 px-3 text-xs border border-slate-300 rounded-md"
            />
            <input
              type="password"
              placeholder="Login PIN (4+ chars, hashed)"
              value={empForm.new_pin}
              onChange={(e) => setEmpForm({ ...empForm, new_pin: e.target.value })}
              className="h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Save Employee
          </button>
        </form>

        <form onSubmit={handleAssignTask} className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <h2 className="text-base font-medium text-[#0B1F3A]">Assign Operational Task</h2>
          <select
            value={taskEmployeeId}
            onChange={(e) => setTaskEmployeeId(e.target.value)}
            className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md"
          >
            {employees.map((e) => (
              <option key={e.employee_id} value={e.employee_id}>
                {e.full_name} ({e.role})
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Task Description (e.g. Audit UK CAS 28-day bank statement)"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <div className="flex gap-3">
            <input
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              className="h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#0B1F3A] rounded-md cursor-pointer"
            >
              Assign Task
            </button>
          </div>
        </form>
      </div>

      {/* Staff Directory + Quick Check-In + Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {employees.map((emp) => (
          <div key={emp.employee_id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">{emp.full_name}</p>
                <p className="text-xs text-slate-500">
                  {emp.role} · {emp.department}
                </p>
                <p className="font-mono text-[11px] text-slate-500 mt-0.5">{emp.email}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void onAction(
                    'log_attendance',
                    {
                      employee_id: emp.employee_id,
                      employee_name: emp.full_name,
                      email: emp.email,
                      status: 'Present',
                    },
                    `Logged attendance for ${emp.full_name}.`
                  )
                }
                className="px-3 py-1.5 text-xs font-medium text-[#16A34A] bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-md whitespace-nowrap cursor-pointer"
              >
                Check In / Out
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-semibold text-slate-500">
                Assigned Tasks ({emp.assigned_tasks.length})
              </p>
              {emp.assigned_tasks.length === 0 ? (
                <p className="text-xs text-slate-400">No tasks assigned yet.</p>
              ) : (
                emp.assigned_tasks.map((task) => (
                  <button
                    key={task.task_id}
                    type="button"
                    onClick={() => void toggleTask(emp, task.task_id)}
                    className="w-full flex items-center justify-between gap-2 text-left text-xs p-2 rounded-sm hover:bg-slate-50 cursor-pointer"
                  >
                    <span
                      className={`flex items-center gap-2 ${
                        task.status === 'Done' ? 'line-through text-slate-400' : 'text-[#0B1F3A]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          task.status === 'Done' ? 'text-[#16A34A]' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                      {task.title}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {task.due_date}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Attendance Log Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#0B1F3A]">Recent Attendance Logs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Date</th>
                <th className="text-left px-4 py-2.5 font-medium">Employee</th>
                <th className="text-left px-4 py-2.5 font-medium">Check In</th>
                <th className="text-left px-4 py-2.5 font-medium">Check Out</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendance.map((a) => (
                <tr key={a.log_id}>
                  <td className="px-4 py-2.5 font-mono">{a.date}</td>
                  <td className="px-4 py-2.5 font-medium text-[#0B1F3A]">{a.employee_name}</td>
                  <td className="px-4 py-2.5 font-mono">{a.check_in_time || '—'}</td>
                  <td className="px-4 py-2.5 font-mono">{a.check_out_time || '—'}</td>
                  <td className="px-4 py-2.5 font-medium text-[#16A34A]">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface MarketingTabProps {
  posts: MarketingPost[];
  onAction: AdminActionFn;
}

export function MarketingTab({ posts, onAction }: MarketingTabProps) {
  const [form, setForm] = useState({
    scheduled_date: new Date().toISOString().slice(0, 10),
    platform: 'Facebook' as MarketingPost['platform'],
    country_focus: 'South Korea',
    title: '',
    caption_brief: '',
    asset_drive_url: '',
    assigned_to: 'Tariqul Islam',
    status: 'Planned' as MarketingPost['status'],
    published_link: '',
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_marketing',
      form,
      'Added entry to Marketing Content Calendar.'
    );
    if (ok) {
      setForm({ ...form, title: '', caption_brief: '', asset_drive_url: '' });
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="text-base font-medium text-[#0B1F3A]">Schedule Campaign / Content Post</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="date"
            required
            value={form.scheduled_date}
            onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })}
            className="h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
          />
          <select
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value as MarketingPost['platform'] })}
            className="h-9 px-3 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md"
          >
            <option value="Facebook">Facebook</option>
            <option value="YouTube">YouTube</option>
            <option value="Instagram">Instagram</option>
            <option value="TikTok">TikTok</option>
            <option value="LinkedIn">LinkedIn</option>
          </select>
          <input
            placeholder="Country Focus"
            value={form.country_focus}
            onChange={(e) => setForm({ ...form, country_focus: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <input
            placeholder="Assigned To"
            value={form.assigned_to}
            onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
        </div>
        <input
          required
          placeholder="Post Headline / Creative Title *"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            placeholder="Caption Brief / Call to Action"
            value={form.caption_brief}
            onChange={(e) => setForm({ ...form, caption_brief: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <input
            placeholder="Google Drive Marketing Asset URL"
            value={form.asset_drive_url}
            onChange={(e) => setForm({ ...form, asset_drive_url: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-md cursor-pointer"
        >
          Add to Content Calendar
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Schedule</th>
                <th className="text-left px-4 py-3 font-medium">Platform & Focus</th>
                <th className="text-left px-4 py-3 font-medium">Campaign Title</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posts.map((post) => (
                <tr key={post.post_id}>
                  <td className="px-4 py-3 font-mono">{post.scheduled_date}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0B1F3A]">{post.platform}</p>
                    <p className="text-slate-500">{post.country_focus}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0B1F3A]">{post.title}</p>
                    <p className="text-slate-500">{post.caption_brief}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={post.status}
                      onChange={(e) =>
                        void onAction(
                          'upsert_marketing',
                          { ...post, status: e.target.value },
                          'Updated content calendar status.'
                        )
                      }
                      className="h-8 px-2 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md"
                    >
                      <option value="Planned">Planned</option>
                      <option value="In Design">In Design</option>
                      <option value="Scheduled">Scheduled</option>
                      <option value="Published">Published</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface SettingsTabProps {
  settings: SiteSettings;
  onAction: AdminActionFn;
}

export function SettingsTab({ settings, onAction }: SettingsTabProps) {
  const [draft, setDraft] = useState<SiteSettings>(settings);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onAction(
      'save_settings',
      draft as unknown as Record<string, unknown>,
      'Saved Settings — public branding, SEO JSON-LD, /llms.txt, and receipts updated immediately.'
    );
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div>
          <h2 className="text-base font-medium text-[#0B1F3A]">
            Dynamic Branding & Contact Settings (Zero-Hardcode)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Changing your company name, logo URL, WhatsApp number, or address here immediately
            updates the public website, `/llms.txt`, `LocalBusiness` JSON-LD, and official receipts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Company Name (EN)</label>
            <input
              value={draft.company_name}
              onChange={(e) => setDraft({ ...draft, company_name: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Company Name (বাংলা)</label>
            <input
              value={draft.company_name_bn}
              onChange={(e) => setDraft({ ...draft, company_name_bn: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tagline (EN)</label>
            <input
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Logo Image URL (Drive / HTTPS)</label>
            <input
              value={draft.logo_url}
              onChange={(e) => setDraft({ ...draft, logo_url: e.target.value })}
              placeholder="Leave blank for typographic wordmark"
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Hotline Phone</label>
            <input
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">WhatsApp Number (digits only)</label>
            <input
              value={draft.whatsapp_number}
              onChange={(e) => setDraft({ ...draft, whatsapp_number: e.target.value })}
              className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Official Email</label>
            <input
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Office Hours</label>
            <input
              value={draft.office_hours}
              onChange={(e) => setDraft({ ...draft, office_hours: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Office Address (EN)</label>
            <input
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline (EN)</label>
            <input
              value={draft.hero_title}
              onChange={(e) => setDraft({ ...draft, hero_title: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Hero Headline (বাংলা)</label>
            <input
              value={draft.hero_title_bn}
              onChange={(e) => setDraft({ ...draft, hero_title_bn: e.target.value })}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() =>
              void onAction(
                'test_webhook',
                {},
                'Dispatched test automation event to Automation Feed & configured Webhook.'
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0B1F3A] bg-[#F8F9FA] border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            Test Automation Webhook
          </button>

          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
          >
            Save Settings & Revalidate Site
          </button>
        </div>
      </form>
    </div>
  );
}
