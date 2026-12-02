import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  assertMetaGraphId,
  buildCmsAutoPostCaption,
  mapMetaLeadFieldsToCrmLead,
  validateScheduleTimestamp,
  verifyMetaWebhookSignature,
} from './metaHub';

test('assertMetaGraphId allows valid Graph IDs and blocks path traversal / injection', () => {
  assert.equal(assertMetaGraphId('102938475610293'), '102938475610293');
  assert.equal(assertMetaGraphId('act_123456789'), 'act_123456789');
  assert.equal(assertMetaGraphId('12345_67890'), '12345_67890');

  assert.throws(() => assertMetaGraphId('../me/accounts'), /Invalid/);
  assert.throws(() => assertMetaGraphId('123?access_token=evil'), /Invalid/);
  assert.throws(() => assertMetaGraphId(''), /Invalid/);
});

test('validateScheduleTimestamp enforces Meta 10-minute to 75-day scheduling window', () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const validFuture = nowSec + 3600; // +1 hour
  assert.equal(validateScheduleTimestamp(validFuture), validFuture);

  const tooSoon = nowSec + 60; // +1 minute
  assert.throws(() => validateScheduleTimestamp(tooSoon), /at least 10 minutes/);

  const tooFar = nowSec + 80 * 24 * 60 * 60; // +80 days
  assert.throws(() => validateScheduleTimestamp(tooFar), /75 days/);

  assert.throws(() => validateScheduleTimestamp('not-a-date'), /valid schedule date/);
});

test('verifyMetaWebhookSignature validates HMAC-SHA256 signatures in constant time', () => {
  const secret = 'test_app_secret_987654321';
  const payload = JSON.stringify({ object: 'page', entry: [{ id: '12345' }] });
  const digest = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');

  assert.equal(verifyMetaWebhookSignature(payload, `sha256=${digest}`, secret), true);
  assert.equal(verifyMetaWebhookSignature(payload, `sha256=${'0'.repeat(64)}`, secret), false);
  assert.equal(verifyMetaWebhookSignature(payload, 'invalid-header', secret), false);
  assert.equal(verifyMetaWebhookSignature(payload, null, secret), false);
});

test('mapMetaLeadFieldsToCrmLead maps Meta Leadgen field_data into CRM lead with dedupe tag', () => {
  const mapped = mapMetaLeadFieldsToCrmLead(
    {
      id: '987654321001',
      created_time: '2026-12-02T10:00:00+0000',
      campaign_name: 'Germany Winter Intake',
      ad_name: 'Student Visa Carousel',
      field_data: [
        { name: 'full_name', values: ['Tanvir Ahmed'] },
        { name: 'phone_number', values: ['+8801711000111'] },
        { name: 'email', values: ['tanvir@example.com'] },
        { name: 'preferred_country', values: ['Germany'] },
        { name: 'visa_type', values: ['Student Visa'] },
        { name: 'ielts_score', values: ['7.0'] },
      ],
    },
    'Germany Study Form'
  );

  assert.equal(mapped.full_name, 'Tanvir Ahmed');
  assert.equal(mapped.phone, '+8801711000111');
  assert.equal(mapped.email, 'tanvir@example.com');
  assert.equal(mapped.target_country, 'Germany');
  assert.equal(mapped.visa_category, 'Student Visa');
  assert.equal(mapped.source, 'Facebook Lead Ad');
  assert.ok(mapped.notes.includes('[MetaLead:987654321001]'));
  assert.ok(mapped.notes.includes('Germany Winter Intake'));
});

test('buildCmsAutoPostCaption formats Country, Notice, and Blog posts with canonical URL', () => {
  const caption = buildCmsAutoPostCaption('country', {
    title: 'Germany',
    titleBn: 'জার্মানি',
    visaTypes: 'Student Visa, Opportunity Card',
    summary: 'Zero tuition public universities and work pathways.',
    url: 'https://wasiaworld.com/countries/germany',
    companyName: 'Wasia World',
  });

  assert.ok(caption.includes('Germany (জার্মানি)'));
  assert.ok(caption.includes('Student Visa, Opportunity Card'));
  assert.ok(caption.includes('https://wasiaworld.com/countries/germany'));
  assert.ok(caption.includes('Wasia World'));
});
