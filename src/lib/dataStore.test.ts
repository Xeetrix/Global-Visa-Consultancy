import assert from 'node:assert/strict';
import test from 'node:test';
import { buildEmptyDb, mergeRemoteCollection, parseSettingsRows } from './dataStore';
import { sanitizeUserFacingError } from './security';

test('buildEmptyDb contains zero dummy/seed records and zero fake company/contact strings', () => {
  const db = buildEmptyDb();
  assert.equal(db.settings.company_name, '');
  assert.equal(db.settings.phone, '');
  assert.equal(db.settings.address, '');
  assert.equal(db.settings.email, '');
  assert.equal(db.settings.stat_1_value, '');
  assert.equal(db.countries.length, 0);
  assert.equal(db.leads.length, 0);
  assert.equal(db.students.length, 0);
  assert.equal(db.partners.length, 0);
  assert.equal(db.partnerLedger.length, 0);
  assert.equal(db.payments.length, 0);
  assert.equal(db.notices.length, 0);
  assert.equal(db.blogs.length, 0);
  assert.equal(db.successStories.length, 0);
  assert.equal(db.employees.length, 0);
  assert.equal(db.marketing.length, 0);
  assert.equal(db.auditLogs.length, 0);
});

test('parseSettingsRows maps bilingual & flat keys and honors explicit empty strings', () => {
  const rows = [
    { key: 'company_name', value: 'Horizon Mobility', value_bn: 'হরাইজন মোবিলিটি' },
    { key: 'phone', value: '+880 1800-112233', value_bn: '+৮৮০ ১৮০০-১১২২৩৩' },
    { key: 'facebook_url', value: '', value_bn: '' },
    { key: 'stat_1_value', value: '120+', value_bn: '120+' },
    { key: 'stat_1_label_en', value: 'Visas Processed', value_bn: 'ভিসা প্রসেসড' },
    { key: 'stat_1_label_bn', value: 'ভিসা প্রসেসড', value_bn: 'ভিসা প্রসেসড' },
  ];
  const parsed = parseSettingsRows(rows);
  assert.equal(parsed.company_name, 'Horizon Mobility');
  assert.equal(parsed.company_name_bn, 'হরাইজন মোবিলিটি');
  assert.equal(parsed.phone, '+880 1800-112233');
  assert.equal(parsed.phone_bn, '+৮৮০ ১৮০০-১১২২৩৩');
  assert.equal(parsed.facebook_url, '');
  assert.equal(parsed.address, '');
  assert.equal(parsed.stat_1_value, '120+');
  assert.equal(parsed.stat_1_label_en, 'Visas Processed');
  assert.equal(parsed.stat_1_label_bn, 'ভিসা প্রসেসড');
});

test('mergeRemoteCollection trusts explicit empty remote arrays (never resurrects local rows)', () => {
  const fallback = [{ id: 'LOCAL-1', name: 'Old Row' }];
  const merged = mergeRemoteCollection([], fallback);
  assert.deepEqual(merged, []);
});

test('mergeRemoteCollection falls back only when remote property is undefined/null', () => {
  const fallback = [{ id: 'LOCAL-1', name: 'Local Store Row' }];
  assert.deepEqual(mergeRemoteCollection(undefined, fallback), fallback);
  assert.deepEqual(mergeRemoteCollection(null, fallback), fallback);
});

test('mergeRemoteCollection maps remote rows cleanly when mapper is provided', () => {
  const remoteRows = [{ slug: 'germany', name_en: 'Germany' }];
  const merged = mergeRemoteCollection(remoteRows, [], (r) => ({
    slug: String(r.slug),
    label: String(r.name_en).toUpperCase(),
  }));
  assert.deepEqual(merged, [{ slug: 'germany', label: 'GERMANY' }]);
});

test('sanitizeUserFacingError hides technical backend diagnostics and preserves business validation messages', () => {
  const fallback = 'Unable to save changes right now. Please try again in a moment.';
  assert.equal(
    sanitizeUserFacingError(
      new Error('Unauthorized: API_SECRET is not set in Apps Script -> Script Properties (Code.gs v2.2)'),
      fallback
    ),
    fallback
  );
  assert.equal(
    sanitizeUserFacingError(
      new Error('Google Apps Script returned HTTP 500 for "save_settings".'),
      fallback
    ),
    fallback
  );
  assert.equal(
    sanitizeUserFacingError(
      new Error('META_PAGE_ID is missing in Vercel'),
      fallback
    ),
    fallback
  );
  assert.equal(
    sanitizeUserFacingError(
      new Error('Cash payments are not permitted. Only bKash or Bank Transfer is accepted.'),
      fallback
    ),
    'Cash payments are not permitted. Only bKash or Bank Transfer is accepted.'
  );
});
