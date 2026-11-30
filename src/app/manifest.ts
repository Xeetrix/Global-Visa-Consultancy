import type { MetadataRoute } from 'next';
import { getPublicBundle } from '@/lib/dataStore';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { settings } = await getPublicBundle();
  return {
    name: settings.company_name || 'Visa Advisory Portal',
    short_name: (settings.company_name || 'Visa Portal').slice(0, 18),
    description: settings.tagline || 'Study, work & residency visa advisory portal',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8F9FA',
    theme_color: '#0B1F3A',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icons/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
