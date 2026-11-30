import type { Metadata, Viewport } from 'next';
import { LanguageProvider } from '@/components/LanguageProvider';
import { PwaAndPushExperience } from '@/components/PwaAndPushExperience';
import { getPublicBundle } from '@/lib/dataStore';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#0B1F3A',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicBundle();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const title = `${settings.company_name} — ${settings.tagline}`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${settings.company_name}`,
    },
    description: settings.hero_subtitle,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: settings.company_name,
    },
    icons: {
      icon: '/icons/pwa-192x192.png',
      apple: '/icons/apple-touch-icon.png',
    },
    openGraph: {
      type: 'website',
      siteName: settings.company_name,
      title,
      description: settings.hero_subtitle,
      url: siteUrl,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: settings.hero_subtitle,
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
