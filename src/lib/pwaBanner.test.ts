import test from 'node:test';
import assert from 'node:assert/strict';
import { getPromptBannerCopy, resolvePromptBannerMode } from './pwaBanner';

test('resolvePromptBannerMode hides the entire bar when dismissed even if install prompt is active', () => {
  assert.equal(
    resolvePromptBannerMode({
      isDismissed: true,
      showPushBar: true,
      pushEnabled: false,
      hasInstallPrompt: true,
      isInstalled: false,
      hasFeedback: false,
    }),
    'none'
  );

  assert.equal(
    resolvePromptBannerMode({
      isDismissed: true,
      showPushBar: false,
      pushEnabled: true,
      hasInstallPrompt: true,
      isInstalled: false,
      hasFeedback: false,
    }),
    'none'
  );
});

test('resolvePromptBannerMode distinguishes both, push_only, install_only, and already-installed states', () => {
  assert.equal(
    resolvePromptBannerMode({
      isDismissed: false,
      showPushBar: true,
      pushEnabled: false,
      hasInstallPrompt: true,
      isInstalled: false,
      hasFeedback: false,
    }),
    'both'
  );

  assert.equal(
    resolvePromptBannerMode({
      isDismissed: false,
      showPushBar: false,
      pushEnabled: true,
      hasInstallPrompt: true,
      isInstalled: false,
      hasFeedback: false,
    }),
    'install_only'
  );

  assert.equal(
    resolvePromptBannerMode({
      isDismissed: false,
      showPushBar: true,
      pushEnabled: false,
      hasInstallPrompt: true,
      isInstalled: true,
      hasFeedback: false,
    }),
    'push_only'
  );

  assert.equal(
    resolvePromptBannerMode({
      isDismissed: false,
      showPushBar: false,
      pushEnabled: true,
      hasInstallPrompt: true,
      isInstalled: true,
      hasFeedback: false,
    }),
    'none'
  );
});

test('getPromptBannerCopy matches install-only and bilingual brand messaging', () => {
  const enInstall = getPromptBannerCopy('install_only', 'en');
  assert.ok(enInstall.includes('Wasia World'));
  assert.ok(enInstall.toLowerCase().includes('install'));

  const bnBoth = getPromptBannerCopy('both', 'bn');
  assert.ok(bnBoth.includes('ওয়াসিয়া ওয়ার্ল্ড'));
});
