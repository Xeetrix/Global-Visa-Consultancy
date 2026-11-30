import type { Metadata } from 'next';
import { getPublicBundle } from '@/lib/dataStore';
import { BlogListClient } from '@/components/BlogListClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { settings, countries } = await getPublicBundle();
  const destList =
    countries.length > 0
      ? countries
          .slice(0, 4)
          .map((c) => c.name_en)
          .join(', ')
      : 'international study and work visa programs';
  return {
    title: 'Immigration Guides & Visa Blog',
    description: `Practical visa checklists, embassy updates, and compliance guides for ${destList} by ${settings.company_name}.`,
  };
}

export default async function BlogPage() {
  const { blogs } = await getPublicBundle();
  return <BlogListClient blogs={blogs} />;
}
