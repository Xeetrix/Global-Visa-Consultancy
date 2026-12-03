import type { Metadata, Viewport } from 'next';
import { LanguageProvider } from '@/components/LanguageProvider';
import { PwaAndPushExperience } from '@/components/PwaAndPushExperience';
import { getPublicBundle } from '@/lib/dataStore';
import { resolveAbsoluteMediaUrl } from '@/lib/visaPrograms';
import { BRAND_NAME_EN, DEFAULT_BRAND_LOGO } from '@/lib/brand';
import './globals.css';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  themeColor: '#0F1E36',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicBundle();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const brandName = settings.company_name || BRAND_NAME_EN;
  const title = settings.tagline ? `${brandName} — ${settings.tagline}` : brandName;
  const description =
    settings.hero_subtitle ||
    settings.tagline ||
    'Wasia World — Transparent study, work, and residency visa advisory with live file status tracking.';
  const ogImage = resolveAbsoluteMediaUrl(settings.hero_image_url, siteUrl);

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${brandName}`,
    },
    description,
    alternates: {
      canonical: siteUrl,
    },
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: brandName,
    },
    icons: {
      icon: [{ url: DEFAULT_BRAND_LOGO, type: 'image/png' }],
      shortcut: DEFAULT_BRAND_LOGO,
      apple: DEFAULT_BRAND_LOGO,
    },
    openGraph: {
      type: 'website',
      siteName: brandName,
      title,
      description,
      url: siteUrl,
      ...(ogImage ? { images: [{ url: ogImage, alt: brandName }] } : {}),
    },
    twitter: {
      card: ogImage ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Hind+Siliguri:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-[#1E293B] antialiased selection:bg-[#F3E5C2] selection:text-[#091324]">
        <LanguageProvider>
          <PwaAndPushExperience />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
