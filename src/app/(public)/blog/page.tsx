import type { Metadata } from 'next';
import { getPublicBundle } from '@/lib/dataStore';
import { BlogListClient } from '@/components/BlogListClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Immigration Guides & Visa Blog',
  description:
    'Practical guides on South Korea D-2 admissions, Germany Opportunity Card, EU Blue Card, and UK visa compliance.',
};

export default async function BlogPage() {
  const { blogs } = await getPublicBundle();
  return <BlogListClient blogs={blogs} />;
}
