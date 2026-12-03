import type { MetadataRoute } from 'next';
import { getPublicBundle } from '@/lib/dataStore';
import { BRAND_NAME_EN, BRAND_SHORT_NAME, DEFAULT_BRAND_LOGO } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { settings } = await getPublicBundle();
  return {
    name: settings.company_name || BRAND_NAME_EN,
    short_name: (settings.company_name || BRAND_SHORT_NAME).slice(0, 18),
    description: settings.tagline || 'Wasia World — Study, work & residency visa advisory portal',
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
