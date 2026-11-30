import { HomeClient } from '@/components/HomeClient';
import { getPublicBundle } from '@/lib/dataStore';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { settings, countries, notices, blogs, successStories } = await getPublicBundle();

  return (
    <HomeClient
      settings={settings}
      countries={countries}
      notices={notices}
      blogs={blogs}
      successStories={successStories}
    />
  );
}
