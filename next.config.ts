import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    compress: true,
    images: {
      unoptimized: true,
    },
    poweredByHeader: false,
    async headers() {
      return [
        {
          source: '/(admin|api/admin|api/auth|api/track|api/push|api/v1)/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'no-store, must-revalidate',
            },
          ],
        },
        {
          source: '/admin',
          headers: [
            {
              key: 'Cache-Control',
              value: 'no-store, must-revalidate',
            },
          ],
        },
      ];
    },
  };
}
