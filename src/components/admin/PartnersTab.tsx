'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  Building2,
  Download,
  ExternalLink,
  Handshake,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import { hasPermission } from '@/lib/permissions';
import { sanitizeExternalUrl } from '@/lib/security';
import type { ConfirmDialogOptions } from '../ConfirmDialog';
import type {
  Lead,
  Partner,
  PartnerBusinessModel,
  PartnerCategory,
  PermissionKey,
  StudentFile,
} from '@/lib/types';

type ActionHandler = (
  action: string,
  payload: Record<string, unknown>,
  successMsg: string
) => Promise<boolean>;

interface PartnersTabProps {
  partners: Partner[];
  leads: Lead[];
  students: StudentFile[];
  permissions: PermissionKey[];
  lang?: 'en' | 'bn';
  onAction: ActionHandler;
  onRequestConfirm: (opts: ConfirmDialogOptions) => Promise<boolean>;
  onExportCsv: (dataset: 'partners') => void;
  onOpenPartnerLedger: () => void;
}

const PARTNER_CATEGORIES: PartnerCategory[] = ['B2B Agent', 'Service Partner', 'University'];

const BUSINESS_MODELS: PartnerBusinessModel[] = [
  'Commission Payable',
  'B2B Fixed Charge',
  'Service Fee',
  'University Commission',
];

const EMPTY_FORM: Partial<Partner> = {
  partner_type: 'B2B Agent',
  organization_name: '',
  contact_person: '',
  phone: '',
  email: '',
  country_focus: '',
  service_scope: '',
  business_model: 'Commission Payable',
  rate_or_commission: '',
  payout_account: '',
  portal_or_doc_url: '',
  status: 'Active',
  notes: '',
};

export function PartnersTab({
  partners,
  leads,
  students,
  permissions,
  lang = 'en',
  onAction,
  onRequestConfirm,
  onExportCsv,
  onOpenPartnerLedger,
}: PartnersTabProps) {
  const [filterCat, setFilterCat] = useState<'All' | PartnerCategory>('All');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<Partner>>(EMPTY_FORM);

  const canCreate = hasPermission(permissions, 'partners.create');
  const canEdit = hasPermission(permissions, 'partners.edit');
  const canEditRates = hasPermission(permissions, 'partners.edit_rates');
  const canDelete = hasPermission(permissions, 'partners.delete');
  const canExport = hasPermission(permissions, 'reports.export_csv');
  const canViewLedger = hasPermission(permissions, 'finance.partner_ledger_view');

  const counts = useMemo(() => {
    const map: Record<PartnerCategory, number> = {
      'B2B Agent': 0,
      'Service Partner': 0,
      University: 0,
    };
    for (const p of partners) {
      map[p.partner_type] = (map[p.partner_type] || 0) + 1;
    }
    return map;
  }, [partners]);

  const filtered = useMemo(
    () => (filterCat === 'All' ? partners : partners.filter((p) => p.partner_type === filterCat)),
    [partners, filterCat]
  );

  const linkedClientCount = (partnerId: string) => {
    const lCount = leads.filter((l) => l.partner_id === partnerId).length;
    const sCount = students.filter(
      (s) =>
        s.partner_id === partnerId ||
        s.service_partner_id === partnerId ||
        s.university_partner_id === partnerId
    ).length;
    return { leads: lCount, students: sCount };
  };

  const openNew = () => {
    setForm({
      ...EMPTY_FORM,
      partner_type: filterCat === 'All' ? 'B2B Agent' : filterCat,
      business_model:
        filterCat === 'Service Partner'
          ? 'Service Fee'
          : filterCat === 'University'
          ? 'University Commission'
          : 'Commission Payable',
    });
    setShowForm(true);
  };

  const openEdit = (p: Partner) => {
    setForm({ ...p });
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title: lang === 'bn' ? 'পার্টনার তথ্য সেভ করবেন?' : 'Save Partner Profile?',
      description:
        lang === 'bn'
          ? 'পার্টনারের যোগাযোগ ও কমিশন শর্ত ডিরেক্টরিতে সংরক্ষণ করা হবে।'
          : 'This partner profile and commission terms will be saved to your directory.',
      itemLabel: `${form.organization_name || ''} (${form.partner_type || 'B2B Agent'})`,
      confirmLabel: lang === 'bn' ? 'হ্যাঁ, সেভ করুন' : 'Confirm & Save',
      cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    const ok = await onAction(
      'upsert_partner',
      form as Record<string, unknown>,
      form.partner_id ? 'Partner profile updated.' : 'New partner added to directory.'
    );
    if (ok) {
      setShowForm(false);
      setForm(EMPTY_FORM);
    }
  };

  const handleDelete = async (p: Partner) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: lang === 'bn' ? 'পার্টনার মুছে ফেলবেন?' : 'Delete Partner Profile?',
      description:
        lang === 'bn'
          ? 'এই পার্টনারকে ডিরেক্টরি থেকে স্থায়ীভাবে মুছে ফেলা হবে।'
          : 'This partner will be permanently removed from the directory.',
      itemLabel: `${p.organization_name} (${p.partner_id})`,
      confirmLabel: lang === 'bn' ? 'হ্যাঁ, মুছে ফেলুন' : 'Yes, Delete',
      cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    await onAction(
      'delete_partner',
      { partner_id: p.partner_id },
      `Removed partner ${p.organization_name}.`
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>B2B Agents</span>
            <Handshake className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {counts['B2B Agent']}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Commission Payable &amp; B2B Fixed Charge channels
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Service Partners</span>
            <Wrench className="w-4 h-4 text-[#0F1E36]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {counts['Service Partner']}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Notary, Apostille, Translation, Ticketing &amp; Insurance
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Universities</span>
            <Building2 className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {counts.University}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Direct admissions &amp; institutional commission tiers
          </p>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Partner categories">
          {(['All', ...PARTNER_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filterCat === cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                filterCat === cat
                  ? 'bg-[#0F1E36] text-[#F3E5C2] border-[#0F1E36]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#D49B2A]/60 hover:text-[#0F1E36]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canViewLedger && (
            <button
              type="button"
              onClick={onOpenPartnerLedger}
              className="px-3 py-2 text-xs font-medium text-[#0F1E36] bg-white border border-slate-300 hover:border-[#D49B2A] rounded-md cursor-pointer"
            >
              Open Partner Finance Ledger
            </button>
          )}
          {canExport && (
            <button
              type="button"
              onClick={() => onExportCsv('partners')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-[#0F1E36] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Partner
            </button>
          )}
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-semibold text-[#0F1E36]">
              {form.partner_id ? `Edit Partner (${form.partner_id})` : 'Add New Partner'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-[#0F1E36] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label htmlFor="pt-cat" className="block font-medium text-[#0F1E36] mb-1">
                Partner Category *
              </label>
              <select
                id="pt-cat"
                value={form.partner_type || 'B2B Agent'}
                onChange={(e) =>
                  setForm((f) => ({ ...f, partner_type: e.target.value as PartnerCategory }))
                }
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              >
                {PARTNER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pt-org" className="block font-medium text-[#0F1E36] mb-1">
                Organization / Institution Name *
              </label>
              <input
                id="pt-org"
                required
                value={form.organization_name || ''}
                onChange={(e) => setForm((f) => ({ ...f, organization_name: e.target.value }))}
                placeholder="e.g., Sylhet Global Study Hub"
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pt-contact" className="block font-medium text-[#0F1E36] mb-1">
                Contact Person *
              </label>
              <input
                id="pt-contact"
                required
                value={form.contact_person || ''}
                onChange={(e) => setForm((f) => ({ ...f, contact_person: e.target.value }))}
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pt-phone" className="block font-medium text-[#0F1E36] mb-1">
                Phone / WhatsApp
              </label>
              <input
                id="pt-phone"
                value={form.phone || ''}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+880 17XX-XXXXXX"
                className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pt-email" className="block font-medium text-[#0F1E36] mb-1">
                Email Address
              </label>
              <input
                id="pt-email"
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pt-country" className="block font-medium text-[#0F1E36] mb-1">
                Country Focus
              </label>
              <input
                id="pt-country"
                value={form.country_focus || ''}
                onChange={(e) => setForm((f) => ({ ...f, country_focus: e.target.value }))}
                placeholder="Target destination countries or regions"
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pt-model" className="block font-medium text-[#0F1E36] mb-1">
                Business Model
              </label>
              <select
                id="pt-model"
                disabled={Boolean(form.partner_id) && !canEditRates}
                value={form.business_model || 'Commission Payable'}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    business_model: e.target.value as PartnerBusinessModel,
                  }))
                }
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
              >
                {BUSINESS_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pt-rate" className="block font-medium text-[#0F1E36] mb-1">
                Rate / Commission Terms
              </label>
              <input
                id="pt-rate"
                disabled={Boolean(form.partner_id) && !canEditRates}
                value={form.rate_or_commission || ''}
                onChange={(e) => setForm((f) => ({ ...f, rate_or_commission: e.target.value }))}
                placeholder="e.g., BDT 20,000 / visa or 12% tuition"
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="pt-payout" className="block font-medium text-[#0F1E36] mb-1">
                Bank / bKash Payout Account
              </label>
              <input
                id="pt-payout"
                value={form.payout_account || ''}
                onChange={(e) => setForm((f) => ({ ...f, payout_account: e.target.value }))}
                placeholder="City Bank A/C ... or bKash ..."
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="pt-scope" className="block font-medium text-[#0F1E36] mb-1">
                Service Scope / Intake Notes
              </label>
              <input
                id="pt-scope"
                value={form.service_scope || ''}
                onChange={(e) => setForm((f) => ({ ...f, service_scope: e.target.value }))}
                placeholder="e.g., Ministry Apostille, Certified Translation, March & Sept Intakes"
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pt-portal" className="block font-medium text-[#0F1E36] mb-1">
                Partner Portal / MOU Link (URL)
              </label>
              <input
                id="pt-portal"
                type="url"
                value={form.portal_or_doc_url || ''}
                onChange={(e) => setForm((f) => ({ ...f, portal_or_doc_url: e.target.value }))}
                placeholder="https://..."
                className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <select
              aria-label="Partner status"
              value={form.status || 'Active'}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as 'Active' | 'Paused' }))
              }
              className="h-9 px-3 text-xs bg-[#F8FAFC] border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
            >
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
            </select>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors cursor-pointer"
            >
              Save Partner
            </button>
          </div>
        </form>
      )}

      {/* Mobile Responsive Card Directory */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            No partners recorded in this category yet.
          </div>
        ) : (
          filtered.map((p) => {
            const countsRow = linkedClientCount(p.partner_id);
            const portalHref = sanitizeExternalUrl(p.portal_or_doc_url);
            return (
              <div
                key={p.partner_id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F1E36] text-sm truncate">
                      {p.organization_name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {p.partner_type} · {p.country_focus || 'Multi-Country'}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      p.status === 'Active' ? 'text-[#16A34A]' : 'text-slate-500'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <p>{p.contact_person} · {p.phone}</p>
                  <p>{p.business_model}: {p.rate_or_commission || '—'}</p>
                  <p className="font-mono text-slate-500">
                    {countsRow.leads} leads · {countsRow.students} files
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                  {portalHref && (
                    <a
                      href={portalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 text-slate-700"
                    >
                      Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {(canEdit || canEditRates) && (
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 px-3 font-medium text-[#0F1E36] hover:border-[#D49B2A]"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(p)}
                      aria-label={`Delete ${p.organization_name}`}
                      className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-red-200 px-3 text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Directory Table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Partner &amp; Category</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Model &amp; Rate</th>
                <th className="px-4 py-3 font-medium">Linked Files</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No partners recorded in this category yet.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const countsRow = linkedClientCount(p.partner_id);
                  const portalHref = sanitizeExternalUrl(p.portal_or_doc_url);
                  return (
                    <tr key={p.partner_id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-[#0F1E36]">{p.organization_name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          <span className="font-mono">{p.partner_id}</span> ·{' '}
                          <span className="font-semibold text-[#9A6D14]">{p.partner_type}</span> ·{' '}
                          {p.country_focus || 'Multi-Country'}
                        </p>
                        {p.service_scope && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{p.service_scope}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#0F1E36]">{p.contact_person}</p>
                        <p className="font-mono text-[11px] text-slate-600">{p.phone}</p>
                        <p className="text-[11px] text-slate-500">{p.email}</p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#0F1E36]">{p.business_model}</p>
                        <p className="text-[11px] text-slate-600 mt-0.5">{p.rate_or_commission}</p>
                        {p.payout_account && (
                          <p className="font-mono text-[10px] text-slate-500 mt-0.5">
                            {p.payout_account}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono tabular-nums text-slate-700">
                        <div>{countsRow.leads} leads</div>
                        <div>{countsRow.students} files</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`font-medium ${
                            p.status === 'Active' ? 'text-[#16A34A]' : 'text-slate-500'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {portalHref && (
                            <a
                              href={portalHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open portal for ${p.organization_name}`}
                              className="p-1.5 text-slate-500 hover:text-[#9A6D14]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {(canEdit || canEditRates) && (
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              aria-label={`Edit ${p.organization_name}`}
                              className="p-1.5 text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              aria-label={`Delete ${p.organization_name}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
