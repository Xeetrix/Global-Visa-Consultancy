import type { Metadata } from 'next';
import { FileTrackerClient } from '@/components/FileTrackerClient';
import { getPublicBundle } from '@/lib/dataStore';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicBundle();
  const brand = settings.company_name || 'our consultancy';
  return {
    title: 'Track Visa File Status',
    description: `Check real-time visa processing progress across our 10-stage pipeline with ${brand} using your Passport Number, Phone Number, or File ID.`,
  };
}

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const { settings } = await getPublicBundle();

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[1040px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide uppercase text-[#9A6D14] mb-3">
            Live Applicant Status Lookup
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0F1E36] text-balance mb-4">
            Track Your Visa File Status
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Enter your Passport Number, registered Phone Number, or File ID to view your current
            stage across our 10-step processing pipeline.
          </p>
        </div>

        <FileTrackerClient initialQuery={q || ''} settings={settings} />
      </div>
    </div>
  );
}
