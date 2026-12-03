'use client';

import { Printer, X } from 'lucide-react';
import { DEFAULT_BRAND_LOGO } from '@/lib/brand';
import { sanitizeExternalUrl } from '@/lib/security';
import { resolveApplicantRole } from '@/lib/visaDomain';
import type { PaymentRecord, SiteSettings, StudentFile } from '@/lib/types';

interface ReceiptModalProps {
  payment: PaymentRecord;
  settings: SiteSettings;
  students?: StudentFile[];
  onClose: () => void;
}

export function ReceiptModal({ payment, settings, students = [], onClose }: ReceiptModalProps) {
  const logoSrc = sanitizeExternalUrl(settings.logo_url) || DEFAULT_BRAND_LOGO;
  const matchedStudent = students.find((s) => s.student_id === payment.student_id);
  const applicantRole = resolveApplicantRole(matchedStudent?.visa_type);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Official Payment Receipt ${payment.receipt_no}`}
      className="fixed inset-0 z-50 bg-[#091324]/60 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="print-only-receipt bg-white border border-slate-200 rounded-lg max-w-2xl w-full overflow-hidden shadow-xl">
        <div className="no-print px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-[#F8FAFC]">
          <p className="text-sm font-semibold text-[#0F1E36]">Official Verified Payment Receipt</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-1.5 text-slate-500 hover:text-[#0F1E36] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {/* Dynamic Company Header from Settings */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#F3E5C2]">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <img
                  src={logoSrc}
                  alt={settings.company_name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-auto object-contain"
                />
                {settings.company_name && (
                  <h2 className="font-serif text-xl font-semibold text-[#0F1E36]">
                    {settings.company_name}
                  </h2>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">{settings.address}</p>
              <p className="font-mono text-xs text-slate-500">
                {settings.phone} · {settings.email}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-slate-500">Receipt No.</p>
              <p className="font-mono text-lg font-semibold text-[#0F1E36]">{payment.receipt_no}</p>
              <p className="font-mono text-xs text-slate-500 mt-1">Date: {payment.payment_date}</p>
            </div>
          </div>

          {/* Applicant & Payment Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Received From ({applicantRole.roleEn} / {applicantRole.fileTitleEn})</p>
              <p className="font-semibold text-[#0F1E36]">{payment.student_name}</p>
              <p className="font-mono text-xs text-slate-600 mt-0.5">
                File ID: {payment.student_id || 'N/A'} · {payment.phone}
                {matchedStudent?.target_country ? ` · ${matchedStudent.target_country}` : ''}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-slate-500">Verified Channel (Cash-Free Policy)</p>
              <p className="font-semibold text-[#16A34A]">{payment.payment_method}</p>
              <p className="font-mono text-xs text-slate-600 mt-0.5">
                Trx / Ref: {payment.transaction_id}
              </p>
            </div>
          </div>

          {/* Line Item Table */}
          <div className="border border-slate-200 rounded-md overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Description / Service</th>
                  <th className="text-left px-4 py-2.5 font-medium">Sender / Bank</th>
                  <th className="text-right px-4 py-2.5 font-medium">Amount (BDT)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-4 py-4 text-[#0F1E36] font-medium">{payment.purpose}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    {payment.sender_account_or_bank}
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums font-semibold text-[#0F1E36]">
                    ৳ {payment.amount_bdt.toLocaleString('en-US')}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-[#F8FAFC] border-t border-slate-200">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-right text-xs font-semibold text-slate-600">
                    Total Paid ({payment.status})
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-base font-semibold text-[#0F1E36]">
                    ৳ {payment.amount_bdt.toLocaleString('en-US')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {payment.notes && (
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-[#0F1E36]">Remarks:</span> {payment.notes}
            </p>
          )}

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs text-slate-500">
            <p className="max-w-md leading-relaxed">{settings.footer_disclaimer}</p>
            <div className="sm:text-right shrink-0">
              <p className="font-semibold text-[#0F1E36]">{payment.verified_by}</p>
              <p>Authorized Accounts Verification</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
