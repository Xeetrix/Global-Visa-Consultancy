import { isAllowedPaymentMethod } from './security';
import type { PartnerLedgerEntry, PaymentRecord, StudentFile } from './types';

export interface StudentBalanceSummary {
  contractFeeBdt: number;
  paidBdt: number;
  dueBdt: number;
  paymentCount: number;
}

export function calculateStudentBalance(
  student: Pick<StudentFile, 'student_id' | 'contract_fee_bdt'>,
  payments: readonly PaymentRecord[]
): StudentBalanceSummary {
  const contractFeeBdt = Math.max(0, Number(student.contract_fee_bdt || 0));
  const studentPayments = payments.filter((p) => p.student_id === student.student_id);
  const paidBdt = studentPayments.reduce((sum, p) => sum + Math.max(0, Number(p.amount_bdt || 0)), 0);
  const dueBdt = Math.max(0, contractFeeBdt - paidBdt);
  return {
    contractFeeBdt,
    paidBdt,
    dueBdt,
    paymentCount: studentPayments.length,
  };
}

export interface PartnerLedgerSummary {
  totalReceivableBdt: number;
  settledReceivableBdt: number;
  pendingReceivableBdt: number;
  totalPayableBdt: number;
  settledPayableBdt: number;
  pendingPayableBdt: number;
  netSettledPositionBdt: number;
}

export function calculatePartnerLedgerSummary(
  entries: readonly PartnerLedgerEntry[]
): PartnerLedgerSummary {
  let totalReceivableBdt = 0;
  let settledReceivableBdt = 0;
  let totalPayableBdt = 0;
  let settledPayableBdt = 0;

  for (const entry of entries) {
    const amount = Math.max(0, Number(entry.amount_bdt || 0));
    if (entry.direction === 'Receivable from B2B') {
      totalReceivableBdt += amount;
      if (entry.status === 'Settled') settledReceivableBdt += amount;
    } else {
      totalPayableBdt += amount;
      if (entry.status === 'Settled') settledPayableBdt += amount;
    }
  }

  return {
    totalReceivableBdt,
    settledReceivableBdt,
    pendingReceivableBdt: Math.max(0, totalReceivableBdt - settledReceivableBdt),
    totalPayableBdt,
    settledPayableBdt,
    pendingPayableBdt: Math.max(0, totalPayableBdt - settledPayableBdt),
    netSettledPositionBdt: settledReceivableBdt - settledPayableBdt,
  };
}

export function validatePartnerSettlementPayment(
  status: 'Settled' | 'Pending',
  paymentMethod: unknown,
  transactionId: string
): { valid: boolean; error?: string } {
  if (status === 'Pending') {
    if (paymentMethod && paymentMethod !== 'Pending' && !isAllowedPaymentMethod(paymentMethod)) {
      return {
        valid: false,
        error: 'Cash settlements are strictly blocked. Use bKash, Bank Transfer, or Pending.',
      };
    }
    return { valid: true };
  }
  if (!isAllowedPaymentMethod(paymentMethod)) {
    return {
      valid: false,
      error: 'Cash settlements are strictly disabled. Settled entries must use bKash or Bank Transfer.',
    };
  }
  if (!transactionId || transactionId.trim().length < 4) {
    return {
      valid: false,
      error: 'A verified bKash TrxID or Bank Reference Number (4+ chars) is required for settled entries.',
    };
  }
  return { valid: true };
}

/**
 * Escapes CSV cell values and neutralizes spreadsheet formula injection (=, +, -, @).
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDocument(headers: string[], rows: Array<Array<unknown>>): string {
  const headLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headLine, ...bodyLines].join('\r\n');
}
