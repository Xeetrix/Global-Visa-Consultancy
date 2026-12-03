import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { WhatsAppWidget } from '@/components/WhatsAppWidget';
import { getPublicBundle } from '@/lib/dataStore';
import { BRAND_NAME_EN } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { settings, countries } = await getPublicBundle();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: settings.company_name || BRAND_NAME_EN,
    alternateName: settings.company_name_bn || undefined,
    description: settings.tagline || undefined,
    url: siteUrl,
    telephone: settings.phone || undefined,
    email: settings.email || undefined,
    address: settings.address
      ? {
          '@type': 'PostalAddress',
          streetAddress: settings.address,
        }
      : undefined,
    openingHours: settings.office_hours || undefined,
    sameAs: [
      settings.facebook_url,
      settings.instagram_url,
      settings.youtube_url,
      settings.linkedin_url,
    ].filter(Boolean),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusinessSchema).replace(/</g, '\\u003c'),
        }}
      />
      <SiteHeader settings={settings} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
      <WhatsAppWidget settings={settings} countries={countries} />
    </div>
  );
}
