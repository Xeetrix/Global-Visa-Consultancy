import { getPublicBundle } from '@/lib/dataStore';

export const revalidate = 300;

export async function GET() {
  const { settings, countries, blogs, notices } = await getPublicBundle();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

  const lines: string[] = [
    `# ${settings.company_name}`,
    '',
    `> ${settings.tagline}`,
    '',
    '## Organization Profile',
    `- Official Name: ${settings.company_name} (${settings.company_name_bn})`,
    `- Phone / Hotline: ${settings.phone}`,
    `- Email: ${settings.email}`,
    `- Office Address: ${settings.address}`,
    `- Office Hours: ${settings.office_hours}`,
    `- Payment Policy: ${settings.footer_disclaimer}`,
    '',
    '## Core Public Endpoints',
    `- Home: ${siteUrl}/`,
    `- Free Visa Assessment: ${siteUrl}/apply`,
    `- Live Passport / Phone File Status Tracker: ${siteUrl}/track`,
    `- Notices & Embassy Circulars: ${siteUrl}/notices`,
    `- Immigration Guides & Blog: ${siteUrl}/blog`,
    '',
    '## Active Destination Visa Guides (Each with 10 Structured FAQs)',
    ...countries.map(
      (c) =>
        `- [${c.name_en} (${c.name_bn})](${siteUrl}/countries/${c.slug}): ${c.visa_types} | Processing: ${c.processing_time} | Fees/Tuition: ${c.tuition_or_fee_range} | Intakes: ${c.intake_months}`
    ),
    '',
    '## Published Immigration Guides',
    ...blogs.map((b) => `- [${b.title_en}](${siteUrl}/blog/${b.slug}): ${b.excerpt_en}`),
    '',
    '## Recent Embassy & Policy Notices',
    ...notices.slice(0, 5).map((n) => `- ${n.publish_date} — ${n.title_en}: ${n.summary_en}`),
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
