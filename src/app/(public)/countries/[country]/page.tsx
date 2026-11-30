import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CountryDetailClient } from '@/components/CountryDetailClient';
import { getPublicBundle } from '@/lib/dataStore';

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

  return {
    title: `${match.name_en} Study & Work Visa Guide (${match.faqs.length} FAQs)`,
    description: `${match.short_summary_en} Processing: ${match.processing_time}. Guided by ${settings.company_name}.`,
    openGraph: {
      title: `${match.name_en} Visa Guide — ${settings.company_name}`,
      description: match.short_summary_en,
    },
  };
}

export default async function CountryPage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country: slug } = await params;
  const { countries } = await getPublicBundle();
  const match = countries.find((c) => c.slug === slug);

  if (!match) {
    notFound();
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: match.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question_en,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer_en,
      },
    })),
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c'),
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
        otherCountries={countries.filter((c) => c.slug !== match.slug).slice(0, 3)}
      />
    </>
  );
}
