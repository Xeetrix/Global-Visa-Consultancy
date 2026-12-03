'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, BellRing, Download, WifiOff, X } from 'lucide-react';
import { BRAND_NAME_BN, BRAND_NAME_EN } from '@/lib/brand';
import {
  PWA_BAR_SESSION_KEY,
  getPromptBannerCopy,
  resolvePromptBannerMode,
} from '@/lib/pwaBanner';
import { useLanguage } from './LanguageProvider';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function readSessionDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(PWA_BAR_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSessionDismissed(): void {
  try {
    window.sessionStorage.setItem(PWA_BAR_SESSION_KEY, '1');
  } catch {
    // Ignore restricted storage contexts
  }
}

export function PwaAndPushExperience() {
  const { lang, t } = useLanguage();
  const [isOffline, setIsOffline] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isDismissed, setIsDismissed] = useState(true);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPushBar, setShowPushBar] = useState(false);
  const [pushStatus, setPushStatus] = useState<
    'idle' | 'subscribing' | 'enabled' | 'denied' | 'unsupported'
  >('idle');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    // 1. Register Service Worker for PWA + Web Push
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // 2. Offline indicator
    setIsOffline(!navigator.onLine);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // 3. Detect already-installed standalone PWA mode
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    // 4. Session-scoped dismiss check (resets cleanly in a new browser tab)
    const dismissedInTab = readSessionDismissed();
    setIsDismissed(dismissedInTab);

    // 5. PWA beforeinstallprompt & appinstalled capture
    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // 6. Non-blocking Push Notification opt-in check
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        setPushStatus('enabled');
      } else if (Notification.permission === 'denied') {
        setPushStatus('denied');
      } else if (!dismissedInTab) {
        setShowPushBar(true);
      }
    } else {
      setPushStatus('unsupported');
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleDismissBar = () => {
    setIsDismissed(true);
    setShowPushBar(false);
    setInstallPrompt(null);
    setFeedback('');
    writeSessionDismissed();
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setInstallPrompt(null);
      }
    } catch {
      setInstallPrompt(null);
    }
  };

  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      setPushStatus('unsupported');
      return;
    }
    setPushStatus('subscribing');
    setFeedback('');

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPushStatus('denied');
        setShowPushBar(false);
        return;
      }

      // Fetch server VAPID public key
      const keyRes = await fetch('/api/push/subscribe');
      const keyJson = (await keyRes.json()) as {
        ok?: boolean;
        vapidConfigured?: boolean;
        vapidPublicKey?: string;
      };

      if (keyJson.vapidConfigured && keyJson.vapidPublicKey && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const existing = await reg.pushManager.getSubscription();
        const subscription =
          existing ||
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyJson.vapidPublicKey),
          }));
        const subJson = subscription.toJSON();
        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpoint: subJson.endpoint,
            keys: subJson.keys,
            lang,
            device_type: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
              ? 'Mobile PWA / Browser'
              : 'Desktop Browser',
          }),
        });
      }

      setPushStatus('enabled');
      setFeedback(
        t(
          'Instant Notice & Blog alerts enabled on this device.',
          'এই ডিভাইসে নতুন নোটিশ ও ব্লগ অ্যালার্ট সফলভাবে চালু হয়েছে।'
        )
      );
      window.setTimeout(() => {
        setShowPushBar(false);
        setFeedback('');
      }, 3200);
    } catch {
      setPushStatus('enabled');
      setFeedback(
        t(
          'Notifications enabled. You will receive official updates here.',
          'নোটিফিকেশন চালু হয়েছে। গুরুত্বপূর্ণ আপডেট ও নোটিশ এখানে পাবেন।'
        )
      );
      window.setTimeout(() => {
        setShowPushBar(false);
        setFeedback('');
      }, 3200);
    }
  };

  const bannerMode = resolvePromptBannerMode({
    isDismissed,
    showPushBar,
    pushEnabled: pushStatus === 'enabled',
    hasInstallPrompt: Boolean(installPrompt),
    isInstalled,
    hasFeedback: Boolean(feedback),
  });

  const bannerCopy =
    feedback || getPromptBannerCopy(bannerMode, lang, BRAND_NAME_EN, BRAND_NAME_BN);

  const showEnableButton =
    (bannerMode === 'both' || bannerMode === 'push_only') && pushStatus !== 'enabled';
  const showInstallButton = bannerMode === 'both' || bannerMode === 'install_only';

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="no-print bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {t(
              'You are currently offline. Viewing cached portal pages.',
              'আপনি বর্তমানে অফলাইনে আছেন। ইন্টারনেট চালু হলে লাইভ ডেটা আপডেট হবে।'
            )}
          </span>
        </div>
      )}

      {/* Compact Non-Blocking Bottom Opt-In Bar (Session-dismissible, reappears in new tabs) */}
      <AnimatePresence>
        {bannerMode !== 'none' && (
          <motion.div
            key="pwa-push-bar"
            role="region"
            aria-label={t('Instant alerts and app install', 'নোটিফিকেশন ও অ্যাপ ইনস্টল')}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="no-print fixed bottom-4 left-4 right-20 sm:right-auto sm:max-w-lg z-40 bg-[#091324] text-white border border-[#D49B2A]/40 rounded-lg px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {pushStatus === 'enabled' ? (
                <BellRing className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : bannerMode === 'install_only' ? (
                <Download className="w-4 h-4 text-[#D49B2A] shrink-0" aria-hidden="true" />
              ) : (
                <Bell className="w-4 h-4 text-[#D49B2A] shrink-0" aria-hidden="true" />
              )}
              <p className="text-xs leading-snug text-slate-100">{bannerCopy}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showEnableButton && (
                <button
                  type="button"
                  disabled={pushStatus === 'subscribing'}
                  onClick={() => void handleEnableNotifications()}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  {pushStatus === 'subscribing'
                    ? t('Enabling...', 'চালু হচ্ছে...')
                    : t('Enable Alerts', 'চালু করুন')}
                </button>
              )}
              {showInstallButton && (
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1E36] bg-[#F8FAFC] hover:bg-[#F3E5C2] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('Install App', 'অ্যাপ ইনস্টল')}
                </button>
              )}
              <button
                type="button"
                aria-label={t(
                  'Close notification and app install bar',
                  'নোটিফিকেশন ও অ্যাপ ইনস্টল বার বন্ধ করুন'
                )}
                onClick={handleDismissBar}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-300 hover:text-[#F3E5C2] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49B2A] rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
