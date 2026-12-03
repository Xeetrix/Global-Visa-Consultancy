import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CountryDetailClient } from '@/components/CountryDetailClient';
import { getPublicBundle } from '@/lib/dataStore';
import {
  getAllCountryFaqs,
  resolveAbsoluteMediaUrl,
  resolveCountryVisaPrograms,
  summarizeCountryVisaTypes,
} from '@/lib/visaPrograms';
import { BRAND_NAME_EN } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country: slug } = await params;
  const { settings, countries } = await getPublicBundle();
  const match = countries.find((c) => c.slug === slug);
  if (!match) {
    return { title: 'Destination Not Found' };
  }

  const visas = resolveCountryVisaPrograms(match);
  const visaSummary = summarizeCountryVisaTypes(visas);
  const totalFaqs = getAllCountryFaqs(match).length;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const coverUrl = resolveAbsoluteMediaUrl(match.cover_image_url, siteUrl);
  const brandName = settings.company_name || BRAND_NAME_EN;
  const title = `${match.name_en} Visa Guide (${visaSummary})`;
  const description = `${match.short_summary_en || `Requirements, processing time, and ${totalFaqs} FAQs for ${match.name_en} (${visaSummary}).`} Guided by ${brandName}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/countries/${match.slug}`,
    },
    openGraph: {
      type: 'article',
      url: `${siteUrl}/countries/${match.slug}`,
      title: `${match.name_en} Visa Guide — ${brandName}`,
      description,
      ...(coverUrl ? { images: [{ url: coverUrl, alt: `${match.name_en} Visa Guide` }] } : {}),
    },
    twitter: {
      card: coverUrl ? 'summary_large_image' : 'summary',
      title: `${match.name_en} Visa Guide — ${brandName}`,
      description,
      ...(coverUrl ? { images: [coverUrl] } : {}),
    },
  };
}

export default async function CountryPage({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<{ visa?: string }>;
}) {
  const { country: slug } = await params;
  const { visa } = await searchParams;
  const { settings, countries } = await getPublicBundle();
  const match = countries.find((c) => c.slug === slug);

  if (!match) {
    notFound();
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const brandName = settings.company_name || BRAND_NAME_EN;
  const visas = resolveCountryVisaPrograms(match);
  const allFaqs = getAllCountryFaqs(match);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: allFaqs.map((f) => ({
      '@type': 'Question',
      name: f.question_en,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer_en,
      },
    })),
  };

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `${match.name_en} Visa Advisory`,
    serviceType: 'Visa Consultancy',
    areaServed: match.name_en,
    provider: {
      '@type': 'Organization',
      name: brandName,
      url: siteUrl,
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${match.name_en} Available Visa Categories`,
      itemListElement: visas.map((v, idx) => ({
        '@type': 'Offer',
        position: idx + 1,
        itemOffered: {
          '@type': 'Service',
          name: `${match.name_en} — ${v.label_en}`,
          description: v.summary_en || v.eligibility_en || match.short_summary_en,
        },
      })),
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Countries', item: `${siteUrl}/#countries` },
      {
        '@type': 'ListItem',
        position: 3,
        name: match.name_en,
        item: `${siteUrl}/countries/${match.slug}`,
      },
    ],
  };

  return (
    <>
      {allFaqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(serviceSchema).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c'),
        }}
      />
      <CountryDetailClient
        country={match}
        initialVisaParam={visa || ''}
        otherCountries={countries.filter((c) => c.slug !== match.slug).slice(0, 3)}
      />
    </>
  );
}
