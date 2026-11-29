import type { Metadata } from 'next';
import { FileTrackerClient } from '@/components/FileTrackerClient';

export const metadata: Metadata = {
  title: 'Track Visa File Status by Passport or Phone',
  description:
    'Check real-time visa processing progress from counselling and document collection to embassy submission and approval using your passport or phone number.',
};

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[1040px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Live Applicant Status Lookup
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-4">
            Track Your Visa File Status
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Enter your Passport Number, registered Phone Number, or File ID to view your current
            stage across our 10-step processing pipeline.
          </p>
        </div>

        <FileTrackerClient initialQuery={q || ''} />
      </div>
    </div>
  );
}
