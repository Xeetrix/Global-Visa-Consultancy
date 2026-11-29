export type VisaCategory = 'all' | 'skilled-work' | 'investor-founder' | 'global-talent' | 'residency';

export type JurisdictionId = 'uk' | 'canada' | 'germany' | 'singapore' | 'australia' | 'portugal';

export interface VisaPathway {
  id: string;
  title: string;
  jurisdictionId: JurisdictionId;
  jurisdictionName: string;
  category: Exclude<VisaCategory, 'all'>;
  categoryLabel: string;
  processingWindow: string;
  initialValidity: string;
  settlementPath: string;
  statutoryRequirement: string;
  summary: string;
  featuredImage?: string;
  featuredAlt?: string;
  colSpan?: 'wide' | 'standard';
}

export interface JurisdictionTrack {
  jurisdictionId: JurisdictionId;
  jurisdictionName: string;
  officeLead: string;
  tracks: Record<
    Exclude<VisaCategory, 'all'>,
    {
      primaryVisa: string;
      alternativeVisa: string;
      processingDays: string;
      governmentFeeEstimate: string;
      settlementHorizon: string;
      eligibilityNote: string;
      documents: string[];
    }
  >;
}

export interface CaseOutcome {
  id: string;
  indexLabel: string;
  clientType: string;
  jurisdiction: string;
  visaProgram: string;
  headlineMetric: string;
  metricContext: string;
  challenge: string;
  intervention: string;
  outcome: string;
  quote: string;
  authorName: string;
  authorRole: string;
  authorOrg: string;
}

export interface AdvisoryStage {
  number: string;
  title: string;
  duration: string;
  deliverable: string;
  description: string;
}

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_consultancy_office_1795940922068.jpg',
  alt: 'Private immigration advisory office in London overlooking the Thames with walnut conference table and organized case dossiers',
};

export const PROOF_METRICS = [
  {
    value: '98.4%',
    label: 'First-filing approval rate across 1,420 petitions (2023–2026)',
  },
  {
    value: '18 Days',
    label: 'Median complete dossier assembly from engagement',
  },
  {
    value: '34',
    label: 'Active consular and ministry jurisdictions covered',
  },
  {
    value: '48 Hours',
    label: 'Maximum response SLA from assigned senior case counsel',
  },
];

export const CATEGORY_FILTERS: { id: VisaCategory; label: string }[] = [
  { id: 'all', label: 'All Pathways' },
  { id: 'skilled-work', label: 'Skilled Work' },
  { id: 'investor-founder', label: 'Investor & Founder' },
  { id: 'global-talent', label: 'Global Talent' },
  { id: 'residency', label: 'Family & Residency' },
];

export const VISA_PATHWAYS: VisaPathway[] = [
  {
    id: 'uk-skilled-worker',
    title: 'UK Skilled Worker & Sponsor Licensing',
    jurisdictionId: 'uk',
    jurisdictionName: 'United Kingdom',
    category: 'skilled-work',
    categoryLabel: 'Skilled Work',
    processingWindow: '3–5 weeks',
    initialValidity: 'Up to 5 years',
    settlementPath: 'ILR at 5 years',
    statutoryRequirement: 'Licensed UK sponsor & SOC-aligned salary threshold',
    summary:
      'End-to-end sponsor licence registration for expanding employers alongside priority entry clearance for executive hires and technical specialists.',
    featuredImage: '/src/assets/images/pathway_work_mobility_1795940922165.jpg',
    featuredAlt: 'Modern international financial district plaza with glass towers and professionals walking in daylight',
    colSpan: 'wide',
  },
  {
    id: 'germany-eu-blue-card',
    title: 'Germany EU Blue Card',
    jurisdictionId: 'germany',
    jurisdictionName: 'Germany',
    category: 'skilled-work',
    categoryLabel: 'Skilled Work',
    processingWindow: '4–8 weeks',
    initialValidity: '4 years',
    settlementPath: 'PR at 21–27 months',
    statutoryRequirement: 'Recognized degree (Anabin H+) & qualifying contract',
    summary:
      'Accelerated residence and labor authorization for senior engineers, clinicians, and commercial leaders relocating to Munich, Berlin, or Frankfurt.',
    colSpan: 'standard',
  },
  {
    id: 'singapore-one-pass',
    title: 'Singapore ONE Pass & Employment Pass',
    jurisdictionId: 'singapore',
    jurisdictionName: 'Singapore',
    category: 'global-talent',
    categoryLabel: 'Global Talent',
    processingWindow: '4–6 weeks',
    initialValidity: '5 years (ONE Pass)',
    settlementPath: 'PR eligible after 2 years',
    statutoryRequirement: 'COMPASS 40-point clearance or SGD 30,000 monthly benchmark',
    summary:
      'Employer-independent regional leadership permits and COMPASS-audited Employment Pass filings for APAC headquarters transfers.',
    colSpan: 'standard',
  },
  {
    id: 'portugal-d7-ari',
    title: 'Portugal Passive Income (D7) & Cultural Fund Residency',
    jurisdictionId: 'portugal',
    jurisdictionName: 'Portugal',
    category: 'residency',
    categoryLabel: 'Family & Residency',
    processingWindow: '4–7 months',
    initialValidity: '2 years renewable',
    settlementPath: 'Citizenship eligible at 5 years',
    statutoryRequirement: 'Documented passive income or qualifying non-real-estate fund',
    summary:
      'Structured Schengen residency planning for financially independent families and retirees with full NIF, bank account, and AIMA appointment management.',
    featuredImage: '/src/assets/images/pathway_residency_coast_1795940923757.jpg',
    featuredAlt: 'Limestone residential terrace overlooking a calm Mediterranean coastal harbor in late afternoon light',
    colSpan: 'wide',
  },
  {
    id: 'canada-startup-ict',
    title: 'Canada Start-Up Visa & Intra-Company Transfer',
    jurisdictionId: 'canada',
    jurisdictionName: 'Canada',
    category: 'investor-founder',
    categoryLabel: 'Investor & Founder',
    processingWindow: '8–14 weeks (Work Permit)',
    initialValidity: '3 years',
    settlementPath: 'Direct Permanent Residence track',
    statutoryRequirement: 'Designated organization letter or qualifying foreign affiliate',
    summary:
      'Commercial entity incorporation, labor-market-exempt executive transfers, and designated venture-backed permanent residence petitions.',
    colSpan: 'standard',
  },
  {
    id: 'australia-national-innovation',
    title: 'Australia National Innovation Visa (Subclass 858)',
    jurisdictionId: 'australia',
    jurisdictionName: 'Australia',
    category: 'global-talent',
    categoryLabel: 'Global Talent',
    processingWindow: '3–6 months',
    initialValidity: 'Permanent',
    settlementPath: 'Immediate Permanent Residence',
    statutoryRequirement: 'Internationally recognized record & eligible nominator',
    summary:
      'Invitation-based permanent residency dossiers for deep-tech researchers, founders, and executive leaders backed by Australian peak bodies.',
    colSpan: 'standard',
  },
];

export const JURISDICTION_TRACKS: JurisdictionTrack[] = [
  {
    jurisdictionId: 'uk',
    jurisdictionName: 'United Kingdom',
    officeLead: 'London Practice',
    tracks: {
      'skilled-work': {
        primaryVisa: 'Skilled Worker Visa (Priority Track)',
        alternativeVisa: 'Global Business Mobility — Senior or Specialist Worker',
        processingDays: '15–25 business days',
        governmentFeeEstimate: 'GBP 1,750–3,900 (incl. IHS)',
        settlementHorizon: '5 years to Indefinite Leave to Remain',
        eligibilityNote:
          'Requires a Certificate of Sponsorship (CoS) from an active UK Home Office licensed sponsor and verified B1 English proficiency.',
        documents: [
          'Valid passport with at least 6 months remaining validity',
          'Assigned Certificate of Sponsorship (CoS) reference number',
          'Signed UK employment contract meeting SOC salary floor',
          'English language qualification (IELTS UKVI or Ecctis degree verification)',
          'Police clearance certificate (required for regulated health/education roles)',
        ],
      },
      'investor-founder': {
        primaryVisa: 'Innovator Founder Visa',
        alternativeVisa: 'UK Expansion Worker Route',
        processingDays: '20–30 business days',
        governmentFeeEstimate: 'GBP 2,226–4,300 (incl. endorsement & IHS)',
        settlementHorizon: '3 years to Indefinite Leave to Remain',
        eligibilityNote:
          'Requires an endorsement letter from an approved UK endorsing body confirming an innovative, viable, and scalable business plan.',
        documents: [
          'Endorsement letter from an approved Home Office endorsing body',
          'Audited 3-year commercial business plan and financial model',
          'Proof of personal maintenance funds held for 28 consecutive days',
          'English language proficiency certificate (CEFR Level B2)',
          'Founder corporate history and cap table documentation',
        ],
      },
      'global-talent': {
        primaryVisa: 'UK Global Talent Visa',
        alternativeVisa: 'High Potential Individual (HPI) Visa',
        processingDays: '15–35 business days',
        governmentFeeEstimate: 'GBP 1,751–3,800 (Stage 1 + Stage 2 + IHS)',
        settlementHorizon: '3 years (Leader) / 5 years (Promise)',
        eligibilityNote:
          'Employer-free residence endorsed by Tech Nation, Royal Society, or Arts Council based on documented peer recognition.',
        documents: [
          'Three signed letters of recommendation from senior sector leaders',
          'Evidence portfolio (up to 10 curated documents proving field impact)',
          'Detailed curriculum vitae covering last 5 years of leadership',
          'Stage 1 endorsement approval notice prior to entry clearance',
          'Valid passport and tuberculosis screening (if applying from listed countries)',
        ],
      },
      residency: {
        primaryVisa: 'UK Family & Partner Route (Appendix FM)',
        alternativeVisa: 'UK Ancestry Visa (Commonwealth Citizens)',
        processingDays: '30–60 business days (Priority available)',
        governmentFeeEstimate: 'GBP 2,880–4,900 (incl. IHS)',
        settlementHorizon: '5 years to Indefinite Leave to Remain',
        eligibilityNote:
          'Requires meeting the statutory minimum combined income or savings threshold and substantiated cohabitation or relationship evidence.',
        documents: [
          'Certified marriage certificate or 2 years of joint cohabitation records',
          'Six months of employer payslips and corresponding bank statements',
          'Sponsor passport copy and UK residence status confirmation',
          'Adequate UK accommodation lease or property ownership deed',
          'Approved English language test at CEFR A1 or higher',
        ],
      },
    },
  },
  {
    jurisdictionId: 'canada',
    jurisdictionName: 'Canada',
    officeLead: 'Toronto Practice',
    tracks: {
      'skilled-work': {
        primaryVisa: 'Express Entry — Federal Skilled Worker / CEC',
        alternativeVisa: 'Provincial Nominee Program (OINP / BC PNP)',
        processingDays: '120–180 calendar days (PR)',
        governmentFeeEstimate: 'CAD 1,525 per principal adult',
        settlementHorizon: 'Direct Permanent Residence upon landing',
        eligibilityNote:
          'Selection is governed by Comprehensive Ranking System (CRS) cutoffs and category-based draws (STEM, Healthcare, French fluency).',
        documents: [
          'Educational Credential Assessment (ECA) from WES or equivalent',
          'Valid IELTS General Training or CELPIP-G language report (< 2 years old)',
          'Employer reference letters detailing NOC job duties and hours',
          'Proof of unencumbered settlement funds (6-month bank history)',
          'Police certificates for every country lived in for 6+ months since age 18',
        ],
      },
      'investor-founder': {
        primaryVisa: 'Canada Start-Up Visa (SUV) + Work Permit',
        alternativeVisa: 'C12 Intra-Company Transfer (ICT) Executive Permit',
        processingDays: '60–95 calendar days (Work Permit)',
        governmentFeeEstimate: 'CAD 2,140 (PR filing) + CAD 155 (Work Permit)',
        settlementHorizon: 'Direct Permanent Residence track',
        eligibilityNote:
          'Requires a Letter of Support from a designated Canadian venture fund, angel group, or business incubator plus CLB 5 language score.',
        documents: [
          'Letter of Support from a designated Canadian organization',
          'Commitment Certificate submitted directly to IRCC',
          'Corporate incorporation records and shareholder agreement',
          'Language test results meeting CLB 5 in all four bands',
          'Liquid settlement funds meeting IRCC family size threshold',
        ],
      },
      'global-talent': {
        primaryVisa: 'Global Talent Stream (GTS) Work Permit',
        alternativeVisa: 'Express Entry STEM Category Draw',
        processingDays: '14–28 business days',
        governmentFeeEstimate: 'CAD 1,000 (LMIA) + CAD 155 (Work Permit)',
        settlementHorizon: 'Eligible for CEC Permanent Residence after 12 months',
        eligibilityNote:
          'Expedited 2-week work permit processing for specialized technical roles backed by a Labor Market Benefits Plan.',
        documents: [
          'Positive Global Talent Stream LMIA approval letter',
          'Signed Canadian job offer matching prevailing wage standards',
          'Degree transcripts and prior technical employment verification',
          'Biometrics enrollment receipt and valid travel document',
          'Upfront immigration medical examination (IME) confirmation',
        ],
      },
      residency: {
        primaryVisa: 'Spousal & Common-Law Family Sponsorship',
        alternativeVisa: 'Parents & Grandparents Super Visa',
        processingDays: '10–14 months',
        governmentFeeEstimate: 'CAD 1,205 (sponsorship + right of PR)',
        settlementHorizon: 'Direct Permanent Residence',
        eligibilityNote:
          'Canadian citizens and permanent residents may sponsor spouses or partners with comprehensive genuineness and financial undertaking dossiers.',
        documents: [
          'Signed sponsorship undertaking (IMM 1344) and sponsor status proof',
          'Civil marriage certificate or statutory declaration of common-law union',
          'Joint financial statements, leases, and relationship chronology',
          'Principal applicant police clearances and medical exam receipt',
          'Notice of Assessment (NOA) from Canada Revenue Agency',
        ],
      },
    },
  },
  {
    jurisdictionId: 'germany',
    jurisdictionName: 'Germany',
    officeLead: 'London & EU Desk',
    tracks: {
      'skilled-work': {
        primaryVisa: 'EU Blue Card (§18g AufenthG)',
        alternativeVisa: 'Opportunity Card (Chancenkarte §20a)',
        processingDays: '25–45 business days',
        governmentFeeEstimate: 'EUR 75 (national D-visa) + EUR 100 (permit card)',
        settlementHorizon: '21 months (with B1 German) / 27 months (A1 German)',
        eligibilityNote:
          'Requires an Anabin-recognized university degree (or qualifying IT experience) and a German employment contract meeting statutory gross salary.',
        documents: [
          'Binding German employment contract and Declaration of Employment',
          'University degree certificate with Anabin H+ / ZAB comparability printouts',
          'Curriculum vitae and signed statutory compliance declaration',
          'German statutory or compliant private health insurance confirmation',
          'Biometric photographs and passport valid for duration of entry visa',
        ],
      },
      'investor-founder': {
        primaryVisa: 'Self-Employment & Founder Residence (§21 AufenthG)',
        alternativeVisa: 'Managing Director EU Blue Card (Minority Shareholder)',
        processingDays: '45–75 business days',
        governmentFeeEstimate: 'EUR 75 (visa) + EUR 100–140 (residence title)',
        settlementHorizon: '3 years to Permanent Settlement Permit',
        eligibilityNote:
          'Assessed jointly by the Foreigners Authority and local Chamber of Industry and Commerce (IHK) for regional economic interest and secured capital.',
        documents: [
          'Structured German-language business plan and 3-year capital forecast',
          'Notarized GmbH or UG incorporation articles and commercial register draft',
          'Proof of committed startup financing or venture investment term sheet',
          'Founder qualification credentials and German market letters of intent',
          'Adequate retirement provision evidence (for applicants over age 45)',
        ],
      },
      'global-talent': {
        primaryVisa: 'Researcher & Specialist Residence (§18d / §18g)',
        alternativeVisa: 'ICT Card for Multinational Transfers',
        processingDays: '20–35 business days',
        governmentFeeEstimate: 'EUR 75 (visa) + EUR 100 (eAT card)',
        settlementHorizon: '21–36 months to Niederlassungserlaubnis',
        eligibilityNote:
          'Fast-track Federal Employment Agency pre-approval reduces consular wait times for senior R&D and principal engineering appointments.',
        documents: [
          'Hosting agreement with accredited research body or senior contract',
          'Federal Employment Agency (BA) pre-approval notice where applicable',
          'Doctoral or graduate degree verification via ZAB',
          'Proof of German residential registration plan and health coverage',
          'Signed employer power of attorney for accelerated §81a filing',
        ],
      },
      residency: {
        primaryVisa: 'Family Reunification Residence (§28–§32 AufenthG)',
        alternativeVisa: 'EU Long-Term Residence Transfer',
        processingDays: '45–90 business days',
        governmentFeeEstimate: 'EUR 75 (adult) / EUR 37.50 (minor)',
        settlementHorizon: '3–5 years to Permanent Residence',
        eligibilityNote:
          'Spouses of EU Blue Card holders are exempt from the pre-entry A1 German language requirement and receive unrestricted work authorization.',
        documents: [
          'Apostilled or legalized marriage and birth certificates with German translation',
          'Copy of principal sponsor residence permit and recent payroll slips',
          'Residential lease confirming statutory square-meterage per household member',
          'Family health insurance coverage letter from German statutory insurer',
          'Completed national visa application forms and biometric photos',
        ],
      },
    },
  },
  {
    jurisdictionId: 'singapore',
    jurisdictionName: 'Singapore',
    officeLead: 'Singapore Practice',
    tracks: {
      'skilled-work': {
        primaryVisa: 'Employment Pass (COMPASS Framework)',
        alternativeVisa: 'Personalised Employment Pass (PEP)',
        processingDays: '10–25 business days',
        governmentFeeEstimate: 'SGD 105 (application) + SGD 225 (issuance)',
        settlementHorizon: 'PR application eligible after 24 months of tax residency',
        eligibilityNote:
          'Candidates must satisfy both Stage 1 qualifying salary benchmarks and Stage 2 COMPASS 40-point assessment (unless exempt).',
        documents: [
          'Passport bio-data page and recent passport-sized digital photograph',
          'Third-party verification proof for degree credentials (MOM-approved agency)',
          'Singapore ACRA business profile of sponsoring corporate entity',
          'Signed employment contract stating fixed monthly salary and role scope',
          'COMPASS diversity and local workforce audit worksheet',
        ],
      },
      'investor-founder': {
        primaryVisa: 'EntrePass / Global Investor Programme (GIP)',
        alternativeVisa: 'Founder Employment Pass via Singapore Pte Ltd',
        processingDays: '40–60 business days (EntrePass)',
        governmentFeeEstimate: 'SGD 105–10,000 depending on track',
        settlementHorizon: 'Direct PR via GIP or 2-year path via EntrePass',
        eligibilityNote:
          'Venture-backed founders and institutional investors must demonstrate qualifying funding, proprietary IP, or audited business track record.',
        documents: [
          'ACRA corporate incorporation profile (< 6 months old for EntrePass)',
          '10-page technical and commercial business plan with hiring roadmap',
          'Proof of qualifying VC/angel funding (minimum SGD 100,000) or registered IP',
          'Audited financial statements of prior operating entities (for GIP)',
          'Founder biographical dossier and educational verifications',
        ],
      },
      'global-talent': {
        primaryVisa: 'Overseas Networks & Expertise (ONE) Pass',
        alternativeVisa: 'Tech.Pass (EDB Endorsed)',
        processingDays: '20–30 business days',
        governmentFeeEstimate: 'SGD 105 (application) + SGD 225 (issuance)',
        settlementHorizon: '5-year renewable pass; PR eligible after 2 years',
        eligibilityNote:
          'Permits concurrent executive, board, and founder roles across multiple Singapore companies; spouse receives Letter of Consent to work.',
        documents: [
          '12-month payroll statements proving fixed monthly salary >= SGD 30,000',
          'Evidence of employer market valuation (> USD 500M) or annual revenue (> USD 200M)',
          'Executive leadership record or outstanding achievement endorsements',
          'Passport bio-data page and verified academic credentials',
          'Dependant marriage and birth certificates for family passes',
        ],
      },
      residency: {
        primaryVisa: 'Dependant’s Pass & Long-Term Visit Pass (LTVP)',
        alternativeVisa: 'Singapore Permanent Residence (PTS Scheme)',
        processingDays: '15–25 business days (DP) / 6 months (PR)',
        governmentFeeEstimate: 'SGD 105 (DP) + SGD 225 (issuance)',
        settlementHorizon: 'Aligned with principal pass holder PR eligibility',
        eligibilityNote:
          'Available to legally married spouses and unmarried children under 21 of Employment Pass or ONE Pass holders earning at least SGD 6,000/month.',
        documents: [
          'Official marriage certificate with certified English translation if applicable',
          'Birth certificates for dependent children listing both parents',
          'Principal sponsor Employment Pass / ONE Pass approval letter',
          'Vaccination verification records (HPB) for children aged 12 and under',
          'Valid passports for all accompanying family members',
        ],
      },
    },
  },
  {
    jurisdictionId: 'australia',
    jurisdictionName: 'Australia',
    officeLead: 'APAC Practice',
    tracks: {
      'skilled-work': {
        primaryVisa: 'Skills in Demand Visa (Subclass 482) — Specialist Stream',
        alternativeVisa: 'Skilled Independent Visa (Subclass 189)',
        processingDays: '21–45 business days',
        governmentFeeEstimate: 'AUD 3,115 + SAF Levy',
        settlementHorizon: '2 years to Subclass 186 Permanent Residence',
        eligibilityNote:
          'Streamlined processing for high-earning technical and commercial roles nominated by an approved Australian Standard Business Sponsor.',
        documents: [
          'Standard Business Sponsorship & Nomination approval reference',
          'Skills assessment outcome (where mandated by occupation/passport)',
          'English language scorecard (IELTS, PTE Academic, or passport exemption)',
          'Minimum 1–2 years verified full-time relevant work experience references',
          'Health examinations (HAP ID) and national police clearances',
        ],
      },
      'investor-founder': {
        primaryVisa: 'National Innovation Visa — Entrepreneur Track (Subclass 858)',
        alternativeVisa: 'Sponsoring Own Australian Subsidiary via Subclass 482',
        processingDays: '90–150 calendar days',
        governmentFeeEstimate: 'AUD 4,840 principal applicant',
        settlementHorizon: 'Immediate Permanent Residence upon grant',
        eligibilityNote:
          'Requires Expression of Interest (EOI) invitation demonstrating high-growth commercialization, venture backing, or export traction.',
        documents: [
          'Formal Expression of Interest (EOI) and invitation to apply',
          'Completed Form 1000 nomination by an eligible Australian organization or leader',
          'Audited evidence of commercial scale, patents, or institutional backing',
          'Identity documents, police certificates, and medical exam clearances',
          'Functional English evidence (or secondary installment documentation)',
        ],
      },
      'global-talent': {
        primaryVisa: 'National Innovation Visa (Subclass 858)',
        alternativeVisa: 'Employer Nomination Scheme Direct Entry (Subclass 186)',
        processingDays: '90–150 calendar days',
        governmentFeeEstimate: 'AUD 4,840 principal applicant',
        settlementHorizon: 'Immediate Permanent Residence',
        eligibilityNote:
          'Targets top-tier researchers, senior technology leaders, and sector pioneers who can establish an internationally recognized track record.',
        documents: [
          'Form 1000 nominator attestation from an Australian national reputation holder',
          'Portfolio of citations, executive compensation, awards, or keynotes',
          'Current employment verification and prospective Australian engagement plan',
          'Police clearances for all countries lived in for 12+ months in last 10 years',
          'Passport bio pages and panel physician health clearance',
        ],
      },
      residency: {
        primaryVisa: 'Partner Migration Visa (Subclasses 309/100 or 820/801)',
        alternativeVisa: 'Contributory Parent Visa (Subclass 143)',
        processingDays: '12–18 months',
        governmentFeeEstimate: 'AUD 9,095 principal applicant',
        settlementHorizon: '2 years from lodgement to permanent stage',
        eligibilityNote:
          'Evaluated across four statutory pillars: financial interdependence, household nature, social recognition, and mutual commitment.',
        documents: [
          'Form 888 statutory declarations from Australian citizens/PR witnesses',
          'Joint bank accounts, shared property lease, and utility records',
          'Relationship timeline statements signed by both applicant and sponsor',
          'Sponsor Australian citizenship/PR evidence and AFP national police check',
          'Overseas police clearances and medical examination receipts',
        ],
      },
    },
  },
  {
    jurisdictionId: 'portugal',
    jurisdictionName: 'Portugal',
    officeLead: 'London & EU Desk',
    tracks: {
      'skilled-work': {
        primaryVisa: 'Highly Qualified Activity Visa (D3) / EU Blue Card',
        alternativeVisa: 'Digital Nomad Residence Visa (D8)',
        processingDays: '45–60 business days',
        governmentFeeEstimate: 'EUR 90 (consular D-visa) + EUR 170 (AIMA card)',
        settlementHorizon: '5 years of legal residency to citizenship eligibility',
        eligibilityNote:
          'D8 Digital Nomad route requires remote monthly income of at least 4x Portuguese minimum wage; D3 requires a local qualifying contract.',
        documents: [
          'Portuguese tax identification number (NIF) and funded Portuguese bank account',
          'Remote employment contract or Portuguese highly qualified job contract',
          'Three months of payslips and bank statements verifying statutory income',
          '12-month registered lease (Finanças) or property deed in Portugal',
          'Apostilled criminal record certificate and comprehensive travel insurance',
        ],
      },
      'investor-founder': {
        primaryVisa: 'ARI Residency by Investment (Regulated Fund Route)',
        alternativeVisa: 'D2 Entrepreneur & Independent Professional Visa',
        processingDays: '6–10 months (ARI pre-approval)',
        governmentFeeEstimate: 'EUR 581 (filing) + EUR 5,812 (initial card)',
        settlementHorizon: '5 years with minimal 7 days/year physical stay',
        eligibilityNote:
          'Requires EUR 500,000 subscription in a CMVM-regulated non-real-estate Portuguese investment fund or EUR 250,000 cultural heritage contribution.',
        documents: [
          'Portuguese NIF and KYC-cleared local custodian bank account',
          'Declaration of capital transfer and CMVM fund subscription certificate',
          'Clean apostilled criminal records from country of origin and residence',
          'Tax compliance declarations from Portuguese Tax Authority and Social Security',
          'Valid passport and proof of private healthcare coverage in Portugal',
        ],
      },
      'global-talent': {
        primaryVisa: 'Tech Visa / HQA Research & Innovation Residence',
        alternativeVisa: 'D3 Highly Qualified Specialist Permit',
        processingDays: '35–55 business days',
        governmentFeeEstimate: 'EUR 90 (consular visa) + EUR 170 (residence card)',
        settlementHorizon: '5 years to Permanent Residence or Citizenship',
        eligibilityNote:
          'Certified Portuguese innovation companies and university incubators issue fast-track statements bypassing standard labor market tests.',
        documents: [
          'IAPMEI Tech Visa statement of responsibility or R&D agreement',
          'Higher education diploma with Hague Apostille',
          'Signed Portuguese work or executive consultancy agreement',
          'Portuguese NIF, accommodation proof, and health insurance policy',
          'Apostilled criminal background check issued within 90 days',
        ],
      },
      residency: {
        primaryVisa: 'D7 Passive Income & Retirement Residency',
        alternativeVisa: 'Family Reunification (Article 98)',
        processingDays: '60–90 business days',
        governmentFeeEstimate: 'EUR 90 (consular visa) + EUR 170 (AIMA card)',
        settlementHorizon: '5 years to Citizenship (with A2 Portuguese)',
        eligibilityNote:
          'Requires reliable recurring passive income (pensions, dividends, rentals, or royalties) exceeding 100% of the Portuguese minimum wage.',
        documents: [
          'Portuguese NIF and local bank account funded with 12 months of living reserves',
          'Documented passive income statements (pensions, dividends, rental leases)',
          '12-month long-term residential lease registered on Portal das Finanças',
          'Apostilled criminal record certificate and personal statement of purpose',
          'Private health insurance covering minimum EUR 30,000 Schengen medical risk',
        ],
      },
    },
  },
];

export const CASE_OUTCOMES: CaseOutcome[] = [
  {
    id: 'case-1',
    indexLabel: '01',
    clientType: 'Series B Enterprise Software Firm',
    jurisdiction: 'United Kingdom',
    visaProgram: 'Sponsor Licence & 14 Skilled Worker Visas',
    headlineMetric: '19 Days',
    metricContext: 'From instruction to Home Office licence grant and first 4 executive CoS allocations',
    challenge:
      'A San Francisco cloud infrastructure company needed to open its EMEA headquarters in London ahead of Q3 enterprise contracts, with zero existing UK HR compliance infrastructure.',
    intervention:
      'We drafted the Appendix A evidentiary bundle, audited HR right-to-work protocols, secured a priority pre-licence slot, and filed concurrent priority Skilled Worker petitions for leadership.',
    outcome:
      'All 14 relocating engineers and commercial directors obtained entry clearance without a single Request for Further Information (RFI), enabling London launch 3 weeks ahead of board schedule.',
    quote:
      'Global Visa Consultancy turned a daunting Home Office compliance exercise into a predictable calendar. Every filing milestone landed on the exact date committed in our kick-off memo.',
    authorName: 'Claire Halstead',
    authorRole: 'VP of People Operations',
    authorOrg: 'Vektor Grid Systems',
  },
  {
    id: 'case-2',
    indexLabel: '02',
    clientType: 'Biotech Principal Researcher & Family',
    jurisdiction: 'Singapore',
    visaProgram: 'Singapore ONE Pass & 3 Dependant Passes',
    headlineMetric: '22 Business Days',
    metricContext: 'End-to-end approval for employer-independent 5-year regional permit',
    challenge:
      'A chief scientific officer transitioning from Zurich to advise two Singapore therapeutics ventures required a flexible permit not tied to a single corporate sponsor.',
    intervention:
      'Structured the remuneration audit and institutional achievement dossier to qualify cleanly under MOM’s ONE Pass criteria, bundled with spouse Letter of Consent and school-age child records.',
    outcome:
      'Approved in 22 business days with immediate spouse work authorization and zero interruption to ongoing board advisory mandates across APAC.',
    quote:
      'Their team caught a subtle discrepancy in my equity vesting statements before submission that would have triggered a two-month delay. Thorough, calm, and deeply fluent in MOM policy.',
    authorName: 'Dr. Henrik Lindholm',
    authorRole: 'Chief Scientific Officer',
    authorOrg: 'Aurelia Therapeutics Pte Ltd',
  },
  {
    id: 'case-3',
    indexLabel: '03',
    clientType: 'Founding Partner & Multi-Generational Household',
    jurisdiction: 'Portugal',
    visaProgram: 'D7 Residency & Family Reunification',
    headlineMetric: '100% First-Pass',
    metricContext: 'Consular clearance across 4 applicants with pre-secured AIMA biometrics',
    challenge:
      'A Toronto-based family office principal needed Schengen residency with clean tax-residency sequencing, registered housing, and coordinated schooling timelines in Lisbon.',
    intervention:
      'Executed remote NIF issuance, Portuguese bank onboarding, lease compliance review, and synchronized apostille legalization across Canadian and UK civil records prior to VFS filing.',
    outcome:
      'All four D-visas issued within 52 days of consular appointment with AIMA residence cards granted on first attendance.',
    quote:
      'We interviewed three relocation firms before choosing Global Visa Consultancy. They were the only practice that gave us statutory citations and a line-by-line document audit before taking a retainer.',
    authorName: 'Marcus & Elena Varga',
    authorRole: 'Managing Partner',
    authorOrg: 'Northbridge Private Capital',
  },
];

export const ADVISORY_STAGES: AdvisoryStage[] = [
  {
    number: '01',
    title: 'Statutory Eligibility Audit',
    duration: 'Days 1–3',
    deliverable: 'Written Legal Strategy Memo',
    description:
      'We evaluate credentials, corporate structure, salary benchmarks, and family composition against current ministry policy to select the highest-probability primary and contingency tracks.',
  },
  {
    number: '02',
    title: 'Dossier & Evidence Assembly',
    duration: 'Days 4–18',
    deliverable: 'Counsel-Audited Filing Bundle',
    description:
      'Your assigned case lead coordinates certified translations, apostilles, degree verifications, and employer letters—eliminating the technical inconsistencies that trigger Requests for Further Information.',
  },
  {
    number: '03',
    title: 'Ministry & Consular Submission',
    duration: 'Filing Window',
    deliverable: 'Biometrics & Priority Representation',
    description:
      'We lodge the complete statutory petition, secure priority adjudication slots where available, prepare applicants for consular or border interviews, and manage all agency correspondence.',
  },
  {
    number: '04',
    title: 'Landing, Registration & Settlement',
    duration: 'Post-Approval',
    deliverable: '5-Year Compliance Calendar',
    description:
      'Support continues after visa grant: residence card collection, local tax and municipal registration, employer audit readiness, and proactive tracking toward permanent residence or citizenship.',
  },
];
