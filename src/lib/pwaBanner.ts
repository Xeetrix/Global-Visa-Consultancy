export const PWA_BAR_SESSION_KEY = 'wasia_prompt_bar_dismissed';

export type PromptBannerMode = 'none' | 'both' | 'push_only' | 'install_only';

export interface PromptBannerState {
  isDismissed: boolean;
  showPushBar: boolean;
  pushEnabled: boolean;
  hasInstallPrompt: boolean;
  isInstalled: boolean;
  hasFeedback: boolean;
}

/**
 * Pure visibility & mode resolver for the floating PWA / Push prompt bar.
 * Guarantees that dismissing the bar hides BOTH push and install prompts
 * simultaneously, and hides the install CTA when already installed.
 */
export function resolvePromptBannerMode(state: PromptBannerState): PromptBannerMode {
  if (state.isDismissed) {
    return 'none';
  }

  const pushVisible = state.showPushBar && (!state.pushEnabled || state.hasFeedback);
  const installVisible = state.hasInstallPrompt && !state.isInstalled;

  if (pushVisible && installVisible) return 'both';
  if (pushVisible) return 'push_only';
  if (installVisible) return 'install_only';
  return 'none';
}

export function getPromptBannerCopy(
  mode: PromptBannerMode,
  lang: 'en' | 'bn',
  brandNameEn = 'Wasia World',
  brandNameBn = 'ওয়াসিয়া ওয়ার্ল্ড'
): string {
  const bn = lang === 'bn';
  switch (mode) {
    case 'both':
      return bn
        ? `নতুন ভিসা নোটিশ অ্যালার্ট পান অথবা ${brandNameBn} অ্যাপ ইনস্টল করুন।`
        : `Get instant Visa Notice alerts or install the ${brandNameEn} app.`;
    case 'install_only':
      return bn
        ? `দ্রুত অ্যাক্সেস ও লাইভ ফাইল ট্র্যাকিংয়ের জন্য ${brandNameBn} অ্যাপ ইনস্টল করুন।`
        : `Install the ${brandNameEn} app for faster access and live file tracking.`;
    case 'push_only':
      return bn
        ? 'নতুন ভিসা নোটিশ ও ব্লগ প্রকাশ হলেই সাথে সাথে নোটিফিকেশন পান।'
        : 'Get instant notifications when new Visa Notices & Blog guides are published.';
    default:
      return '';
  }
}
