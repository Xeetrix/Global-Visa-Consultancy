import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvDocument,
  calculatePartnerLedgerSummary,
  calculateStudentBalance,
  escapeCsvCell,
  validatePartnerSettlementPayment,
} from './finance';
import type { PartnerLedgerEntry, PaymentRecord } from './types';

test('student balance math calculates paid and due accurately', () => {
  const payments: PaymentRecord[] = [
    {
      receipt_no: 'REC-1',
      payment_date: '2026-11-01',
      student_id: 'STD-1',
      student_name: 'Nusrat',
      phone: '017',
      purpose: 'Opening',
      amount_bdt: 20000,
      payment_method: 'bKash',
      transaction_id: 'TRX1111',
      sender_account_or_bank: 'bKash',
      slip_drive_url: '',
      verified_by: 'Admin',
      status: 'Verified',
      notes: '',
      created_at: '',
    },
    {
      receipt_no: 'REC-2',
      payment_date: '2026-11-10',
      student_id: 'STD-1',
      student_name: 'Nusrat',
      phone: '017',
      purpose: 'Filing',
      amount_bdt: 15000,
      payment_method: 'Bank Transfer',
      transaction_id: 'BRAC2222',
      sender_account_or_bank: 'BRAC',
      slip_drive_url: '',
      verified_by: 'Admin',
      status: 'Verified',
      notes: '',
      created_at: '',
    },
  ];
  const summary = calculateStudentBalance({ student_id: 'STD-1', contract_fee_bdt: 55000 }, payments);
  assert.equal(summary.paidBdt, 35000);
  assert.equal(summary.dueBdt, 20000);
  assert.equal(summary.paymentCount, 2);
});

test('partner ledger summary separates B2B receivables and payable commissions', () => {
  const entries: PartnerLedgerEntry[] = [
    {
      entry_id: 'PLG-1',
      entry_date: '2026-11-20',
      partner_id: 'PRT-B2B-02',
      partner_name: 'B2B Partner A',
      partner_type: 'B2B Agent',
      linked_client_id: 'STD-1',
      linked_client_name: 'Client 1',
      direction: 'Receivable from B2B',
      amount_bdt: 18000,
      payment_method: 'Bank Transfer',
      transaction_id: 'NPSB111',
      status: 'Settled',
      verified_by: 'Accounts',
      notes: '',
      created_at: '',
    },
    {
      entry_id: 'PLG-2',
      entry_date: '2026-11-21',
      partner_id: 'PRT-B2B-01',
      partner_name: 'B2B Partner B',
      partner_type: 'B2B Agent',
      linked_client_id: 'STD-2',
      linked_client_name: 'Client 2',
      direction: 'Payable Commission',
      amount_bdt: 12000,
      payment_method: 'Pending',
      transaction_id: '',
      status: 'Pending',
      verified_by: 'Accounts',
      notes: '',
      created_at: '',
    },
  ];

  const sum = calculatePartnerLedgerSummary(entries);
  assert.equal(sum.totalReceivableBdt, 18000);
  assert.equal(sum.settledReceivableBdt, 18000);
  assert.equal(sum.pendingReceivableBdt, 0);
  assert.equal(sum.totalPayableBdt, 12000);
  assert.equal(sum.pendingPayableBdt, 12000);
  assert.equal(sum.netSettledPositionBdt, 18000);
});

test('partner settlement strictly blocks Cash payments', () => {
  assert.equal(validatePartnerSettlementPayment('Settled', 'Cash', 'CASH123').valid, false);
  assert.equal(validatePartnerSettlementPayment('Pending', 'Cash', '').valid, false);
  assert.equal(validatePartnerSettlementPayment('Settled', 'bKash', 'BKS998877').valid, true);
  assert.equal(validatePartnerSettlementPayment('Settled', 'Bank Transfer', 'AB').valid, false);
});

test('CSV serializer neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+8801711'), "'+8801711");
  const csv = buildCsvDocument(['Name', 'Formula'], [['Rahim, MD', '=1+1']]);
  assert.equal(csv, 'Name,Formula\r\n"Rahim, MD",\'=1+1');
});
