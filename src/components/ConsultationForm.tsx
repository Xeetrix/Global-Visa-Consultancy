import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { JURISDICTION_TRACKS, JurisdictionId } from '../data/visaData';

export interface ConsultationPrefill {
  jurisdictionId: JurisdictionId;
  visaTrack: string;
  notes: string;
}

interface ConsultationFormProps {
  prefill: ConsultationPrefill | null;
}

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  jurisdictionId: JurisdictionId;
  visaTrack: string;
  relocationWindow: string;
  clientType: 'individual' | 'corporate';
  notes: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  notes?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+]?[\d\s()-]{7,20}$/;

export function ConsultationForm({ prefill }: ConsultationFormProps) {
  const [form, setForm] = useState<FormState>({
    fullName: '',
    email: '',
    phone: '',
    jurisdictionId: 'uk',
    visaTrack: 'Skilled Worker & Sponsor Licensing',
    relocationWindow: 'Within 3–6 months',
    clientType: 'individual',
    notes: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (prefill) {
      setSubmittedRef(null);
      setForm((prev) => ({
        ...prev,
        jurisdictionId: prefill.jurisdictionId,
        visaTrack: prefill.visaTrack,
        notes: prefill.notes,
      }));
    }
  }, [prefill]);

  const validate = (state: FormState): FormErrors => {
    const next: FormErrors = {};
    if (state.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!EMAIL_PATTERN.test(state.email.trim())) {
      next.email = 'Please enter a valid work or personal email address.';
    }
    if (!PHONE_PATTERN.test(state.phone.trim())) {
      next.phone = 'Please enter a valid telephone number including country code.';
    }
    if (state.notes.trim().length < 15) {
      next.notes = 'Please provide at least a brief summary of your relocation timeline or corporate need.';
    }
    return next;
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    const numericSuffix = String(Math.floor(1000 + Math.random() * 9000));
    setSubmittedRef(`GVC-2026-${numericSuffix}`);
  };

  const handleReset = () => {
    setSubmittedRef(null);
    setErrors({});
    setForm({
      fullName: '',
      email: '',
      phone: '',
      jurisdictionId: 'uk',
      visaTrack: 'Skilled Worker & Sponsor Licensing',
      relocationWindow: 'Within 3–6 months',
      clientType: 'individual',
      notes: '',
    });
  };

  const selectedJurisdictionName =
    JURISDICTION_TRACKS.find((j) => j.jurisdictionId === form.jurisdictionId)?.jurisdictionName ??
    'United Kingdom';

  return (
    <section
      id="consultation"
      aria-labelledby="consultation-heading"
      className="py-20 lg:py-24 border-t border-slate-200 bg-white"
    >
      <div className="max-w-[1280px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left editorial brief */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-slate-500 mb-3">
              05. Schedule Case Review
            </p>
            <h2
              id="consultation-heading"
              className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-5"
            >
              Request a confidential legal intake.
            </h2>
            <p className="text-base text-slate-600 leading-relaxed mb-8">
              Every inquiry is reviewed directly by an accredited immigration practitioner in our
              London, Singapore, or Toronto office—never routed to an automated sales script.
            </p>

            <div className="space-y-6 pt-6 border-t border-slate-200 text-sm">
              <div>
                <p className="font-semibold text-[#0B1F3A] mb-1">Response Commitment</p>
                <p className="text-slate-600">
                  Written statutory review and proposed consultation slots delivered within 1 business day.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0B1F3A] mb-1">Practice Desks</p>
                <p className="text-slate-600">
                  London (UK & EU) · Singapore (APAC) · Toronto (North America)
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#0B1F3A] mb-1">Direct Inquiries</p>
                <p className="font-mono text-xs text-slate-600">
                  intake@globalvisaconsultancy.example
                </p>
              </div>
            </div>
          </div>

          {/* Right form surface */}
          <div className="lg:col-span-7 bg-[#F8F9FA] border border-slate-200 rounded-lg p-6 sm:p-8 lg:p-10">
            {submittedRef ? (
              <div className="py-6 space-y-6" role="status" aria-live="polite">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-6 h-6 text-[#1D4ED8] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-2xl font-medium text-[#0B1F3A]">
                      Consultation dossier logged
                    </h3>
                    <p className="text-sm text-slate-600 mt-1">
                      Assigned reference:{' '}
                      <span className="font-mono font-medium text-[#0B1F3A]">{submittedRef}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-md p-5 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Applicant / Contact</span>
                    <span className="font-medium text-[#0B1F3A] text-right">{form.fullName}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Jurisdiction</span>
                    <span className="font-medium text-[#0B1F3A] text-right">
                      {selectedJurisdictionName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Target Track</span>
                    <span className="font-medium text-[#0B1F3A] text-right">{form.visaTrack}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Target Window</span>
                    <span className="font-medium text-[#0B1F3A] text-right">
                      {form.relocationWindow}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  A senior counsel assigned to the {selectedJurisdictionName} desk will reply to{' '}
                  <span className="font-medium text-[#0B1F3A]">{form.email}</span> with proposed
                  calendar times and a tailored document request list.
                </p>

                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 text-sm font-medium text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                >
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                  <span className="block text-sm font-medium text-[#0B1F3A] mb-2">
                    Engagement Type
                  </span>
                  <div className="inline-flex p-1 bg-slate-200/70 rounded-md">
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, clientType: 'individual' }))}
                      className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                        form.clientType === 'individual'
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      Private Individual / Family
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, clientType: 'corporate' }))}
                      className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                        form.clientType === 'corporate'
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      Corporate Employer / HR
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="consult-name"
                      className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="consult-name"
                      type="text"
                      value={form.fullName}
                      onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="e.g. Nadia Al-Mansoor"
                      aria-invalid={Boolean(errors.fullName)}
                      className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                    {errors.fullName && (
                      <p className="mt-1.5 text-xs text-red-700" role="alert">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="consult-email"
                      className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="consult-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="name@company.com"
                      aria-invalid={Boolean(errors.email)}
                      className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-red-700" role="alert">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="consult-phone"
                      className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                    >
                      Telephone (with country code)
                    </label>
                    <input
                      id="consult-phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+44 20 7946 0192"
                      aria-invalid={Boolean(errors.phone)}
                      className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                    {errors.phone && (
                      <p className="mt-1.5 text-xs text-red-700" role="alert">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="consult-jurisdiction"
                      className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                    >
                      Destination Jurisdiction
                    </label>
                    <select
                      id="consult-jurisdiction"
                      value={form.jurisdictionId}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, jurisdictionId: e.target.value as JurisdictionId }))
                      }
                      className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    >
                      {JURISDICTION_TRACKS.map((j) => (
                        <option key={j.jurisdictionId} value={j.jurisdictionId}>
                          {j.jurisdictionName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="consult-track"
                      className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                    >
                      Primary Visa Pathway
                    </label>
                    <input
                      id="consult-track"
                      type="text"
                      value={form.visaTrack}
                      onChange={(e) => setForm((p) => ({ ...p, visaTrack: e.target.value }))}
                      className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="consult-window"
                      className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                    >
                      Target Relocation Window
                    </label>
                    <select
                      id="consult-window"
                      value={form.relocationWindow}
                      onChange={(e) => setForm((p) => ({ ...p, relocationWindow: e.target.value }))}
                      className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    >
                      <option value="Immediate (< 90 days)">Immediate (under 90 days)</option>
                      <option value="Within 3–6 months">Within 3–6 months</option>
                      <option value="6–12 months planning">6–12 months planning</option>
                      <option value="Multi-jurisdiction corporate mobility">
                        Multi-jurisdiction corporate mobility
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="consult-notes"
                    className="block text-sm font-medium text-[#0B1F3A] mb-1.5"
                  >
                    Case Overview & Objectives
                  </label>
                  <textarea
                    id="consult-notes"
                    rows={4}
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Share current nationality/residency, accompanying family members, employer sponsorship status, or corporate hiring timeline."
                    aria-invalid={Boolean(errors.notes)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                  {errors.notes && (
                    <p className="mt-1.5 text-xs text-red-700" role="alert">
                      {errors.notes}
                    </p>
                  )}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-slate-500">
                    Protected under strict legal intake confidentiality.
                  </p>
                  <button
                    type="submit"
                    className="px-6 py-3 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] transition-colors duration-150 rounded-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
                  >
                    Schedule Discovery Call
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
