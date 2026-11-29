import type { Metadata } from 'next';
import { AdminWorkspace } from '@/components/admin/AdminWorkspace';
import { getPublicBundle } from '@/lib/dataStore';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Operations & CRM Portal',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const { settings } = await getPublicBundle();
  return <AdminWorkspace initialCompanyName={settings.company_name} />;
}
