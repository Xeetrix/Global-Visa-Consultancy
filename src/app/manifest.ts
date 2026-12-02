import type { MetadataRoute } from 'next';
import { getPublicBundle } from '@/lib/dataStore';
import { DEFAULT_BRAND_LOGO } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { settings } = await getPublicBundle();
  return {
    name: settings.company_name || 'Visa Advisory Portal',
    short_name: (settings.company_name || 'Visa Portal').slice(0, 18),
    description: settings.tagline || 'Study, work & residency visa advisory portal',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#0F1E36',
    orientation: 'portrait-primary',
    icons: [
      {
        src: DEFAULT_BRAND_LOGO,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: DEFAULT_BRAND_LOGO,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
