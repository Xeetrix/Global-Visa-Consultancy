import type { Metadata } from 'next';
import { AssessmentForm } from '@/components/AssessmentForm';
import { getPublicBundle } from '@/lib/dataStore';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { settings, countries } = await getPublicBundle();
  const destList =
    countries.length > 0
      ? countries
          .slice(0, 4)
          .map((c) => c.name_en)
          .join(', ')
      : 'international study and skilled work destinations';

  return {
    title: 'Free Visa Assessment',
    description: `Submit your academic or career profile for a free visa eligibility assessment across ${destList} with ${settings.company_name}.`,
  };
}

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; visa?: string }>;
}) {
  const { country, visa } = await searchParams;
  const { countries, settings } = await getPublicBundle();

  return (
    <div className="py-14 lg:py-20">
      <div className="max-w-[960px] mx-auto px-5 sm:px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wide uppercase text-[#9A6D14] mb-3">
            Free Visa Eligibility &amp; Admission Intake
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#0F1E36] text-balance mb-4">
            Apply for a Free Eligibility Assessment
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Submit your credentials below. Your dossier is routed directly to our{' '}
            {settings.company_name ? `${settings.company_name} ` : ''}specialist desk with an instant
            tracking reference.
          </p>
        </div>

        <AssessmentForm
          countries={countries}
          defaultCountry={country || ''}
          defaultVisa={visa || ''}
          settings={settings}
        />
      </div>
    </div>
  );
}
