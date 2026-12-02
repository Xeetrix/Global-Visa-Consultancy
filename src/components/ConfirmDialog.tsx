'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';

export interface ConfirmDialogOptions {
  variant: 'danger' | 'confirm';
  title: string;
  description: string;
  itemLabel?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface ConfirmDialogProps {
  open: boolean;
  options: ConfirmDialogOptions | null;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  options,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  const isDanger = options?.variant === 'danger';

  return (
    <AnimatePresence>
      {open && options ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => !loading && onCancel()}
            className="fixed inset-0 bg-[#091324]/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    isDanger
                      ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                      : 'bg-[#F3E5C2]/45 text-[#0F1E36] border border-[#D49B2A]/40'
                  }`}
                >
                  {isDanger ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5 text-[#9A6D14]" />}
                </div>
                <div className="min-w-0">
                  <h3
                    id="confirm-dialog-title"
                    className="font-serif text-lg font-semibold leading-snug text-[#0F1E36]"
                  >
                    {options.title}
                  </h3>
                  <p id="confirm-dialog-desc" className="mt-1.5 text-sm leading-relaxed text-[#1E293B]/80">
                    {options.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                aria-label="Close confirmation dialog"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F8FAFC] hover:text-[#0F1E36] disabled:opacity-40 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {options.itemLabel ? (
              <div
                className={`mt-4 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                  isDanger
                    ? 'border-[#FECACA] bg-[#FEF2F2]/60 text-[#991B1B]'
                    : 'border-[#F3E5C2] bg-[#F3E5C2]/25 text-[#0F1E36]'
                }`}
              >
                {options.itemLabel}
              </div>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#1E293B] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer"
              >
                {options.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer ${
                  isDanger
                    ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                    : 'bg-[#D49B2A] text-[#091324] hover:bg-[#BC8720]'
                }`}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>
                  {options.confirmLabel || (isDanger ? 'Yes, Delete' : 'Confirm & Save')}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
