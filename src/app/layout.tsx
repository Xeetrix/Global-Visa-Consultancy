import type { Metadata, Viewport } from 'next';
import { LanguageProvider } from '@/components/LanguageProvider';
import { PwaAndPushExperience } from '@/components/PwaAndPushExperience';
import { getPublicBundle } from '@/lib/dataStore';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import './globals.css';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  themeColor: '#0B1F3A',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicBundle();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const brandName = settings.company_name || 'Visa Advisory Portal';
  const title = settings.tagline ? `${brandName} — ${settings.tagline}` : brandName;
  const description =
    settings.hero_subtitle ||
    settings.tagline ||
    'Visa advisory, eligibility assessment, and live passport file status tracking.';
  const ogImage = normalizeDriveImageUrl(settings.hero_image_url);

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
      icon: '/icons/pwa-192x192.png',
      apple: '/icons/apple-touch-icon.png',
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
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Hind+Siliguri:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F8F9FA] text-[#0B1F3A] antialiased selection:bg-[#1D4ED8]/15 selection:text-[#0B1F3A]">
        <LanguageProvider>
          <PwaAndPushExperience />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
