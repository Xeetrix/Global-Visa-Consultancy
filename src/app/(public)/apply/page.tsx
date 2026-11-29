import type { Metadata } from 'next';
import { AssessmentForm } from '@/components/AssessmentForm';
import { getPublicBundle } from '@/lib/dataStore';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Free Visa Assessment & Application',
  description:
    'Submit your academic or career profile for a free visa eligibility assessment across South Korea, Europe, United Kingdom, and Canada.',
};

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string }>;
}) {
  const { country } = await searchParams;
  const { countries, settings } = await getPublicBundle();

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[960px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Free Visa Eligibility & Admission Intake
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0B1F3A] mb-4">
            Apply for a Free Eligibility Assessment
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Submit your credentials below. Your dossier is routed directly to our{' '}
            {settings.company_name} specialist desk with an instant tracking reference.
          </p>
        </div>

        <AssessmentForm countries={countries} defaultCountry={country || ''} />
      </div>
    </div>
  );
}
