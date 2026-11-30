import type { Metadata } from 'next';
import { getPublicBundle } from '@/lib/dataStore';
import { NoticesClient } from '@/components/NoticesClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Notices & Embassy Circulars',
  description:
    'Official intake deadlines, embassy updates, blocked account changes, and consultancy circulars.',
};

export default async function NoticesPage() {
  const { notices } = await getPublicBundle();
  return <NoticesClient notices={notices} />;
}
