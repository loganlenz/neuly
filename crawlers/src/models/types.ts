import { z } from 'zod';

// ============================================
// ENUMS AND CONSTANTS
// ============================================

export const SUBSTANCES = [
  'Psilocybin',
  'MDMA',
  'Ketamine',
  'LSD',
  'DMT',
  '5-MeO-DMT',
  'Ibogaine',
  'Ayahuasca',
  'Cannabis',
  'Mescaline',
  'Kratom',
  'Kava',
  'Salvia',
  'Kanna',
  'Amanita Muscaria',
  'Other'
] as const;

export const INDICATIONS = [
  'Treatment-Resistant Depression',
  'Major Depressive Disorder',
  'PTSD',
  'Generalized Anxiety Disorder',
  'Social Anxiety',
  'End-of-Life Anxiety',
  'Addiction',
  'Alcohol Use Disorder',
  'Opioid Use Disorder',
  'Smoking Cessation',
  'OCD',
  'Eating Disorders',
  'Chronic Pain',
  'Cluster Headaches',
  'Migraine',
  'Other'
] as const;

export const CLINICAL_PHASES = [
  'Preclinical',
  'Phase 1',
  'Phase 1/2',
  'Phase 2',
  'Phase 2/3',
  'Phase 3',
  'FDA Review',
  'Approved'
] as const;

export const STUDY_STATUSES = [
  'Not Yet Recruiting',
  'Recruiting',
  'Enrolling by Invitation',
  'Active, Not Recruiting',
  'Suspended',
  'Terminated',
  'Completed',
  'Withdrawn',
  'Unknown'
] as const;

// ============================================
// ZOD SCHEMAS
// ============================================

// Clinical Trial Schema
export const ClinicalTrialSchema = z.object({
  id: z.string(),
  nctId: z.string(),
  title: z.string(),
  briefTitle: z.string().optional(),
  officialTitle: z.string().optional(),
  status: z.enum(STUDY_STATUSES),
  phase: z.enum(CLINICAL_PHASES).optional(),
  /** INTERVENTIONAL, OBSERVATIONAL or EXPANDED_ACCESS */
  studyType: z.string().optional(),
  /** Observational studies: COHORT, CASE_CONTROL, CASE_ONLY, ... */
  observationalModel: z.string().optional(),
  /** Observational studies: PROSPECTIVE, RETROSPECTIVE, CROSS_SECTIONAL */
  timePerspective: z.string().optional(),
  /** Interventional design: RANDOMIZED, NON_RANDOMIZED, NA */
  allocation: z.string().optional(),
  /** TREATMENT, PREVENTION, BASIC_SCIENCE, ... */
  primaryPurpose: z.string().optional(),
  masking: z.string().optional(),
  /** Results posted on ClinicalTrials.gov */
  hasResults: z.boolean().optional(),
  resultsFirstPostDate: z.string().optional(),
  /** Sponsor's explanation when a study is suspended, terminated or withdrawn */
  whyStopped: z.string().optional(),
  conditions: z.array(z.string()),
  interventions: z.array(z.object({
    type: z.string(),
    name: z.string(),
    description: z.string().optional()
  })),
  substances: z.array(z.enum(SUBSTANCES)),
  sponsor: z.string().optional(),
  /** ClinicalTrials.gov lead sponsor class: INDUSTRY, NIH, FED, OTHER_GOV, OTHER, ... */
  sponsorClass: z.string().optional(),
  collaborators: z.array(z.string()).optional(),
  /** Principal investigators / study chairs listed on the record */
  officials: z.array(z.object({
    name: z.string(),
    affiliation: z.string().optional(),
    role: z.string().optional()
  })).optional(),
  enrollment: z.number().optional(),
  /** ACTUAL once the study has finished enrolling, ESTIMATED while it is a target */
  enrollmentType: z.string().optional(),
  /** Structured eligibility — what trial matching runs on */
  eligibility: z.object({
    minAge: z.string().optional(),
    maxAge: z.string().optional(),
    minAgeYears: z.number().optional(),
    maxAgeYears: z.number().optional(),
    /** ALL, FEMALE or MALE */
    sex: z.string().optional(),
    healthyVolunteers: z.boolean().optional(),
    stdAges: z.array(z.string()).optional()
  }).optional(),
  primaryOutcomes: z.array(z.string()).optional(),
  firstPostedDate: z.string().optional(),
  startDate: z.string().optional(),
  completionDate: z.string().optional(),
  primaryCompletionDate: z.string().optional(),
  locations: z.array(z.object({
    facility: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zip: z.string().optional(),
    country: z.string(),
    /** Per-site recruitment status (RECRUITING, NOT_YET_RECRUITING, COMPLETED, ...) */
    status: z.string().optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
    /** Site-level recruiting contacts and investigators */
    contacts: z.array(z.object({
      name: z.string().optional(),
      role: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional()
    })).optional()
  })).optional(),
  contacts: z.array(z.object({
    name: z.string().optional(),
    role: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional()
  })).optional(),
  briefSummary: z.string().optional(),
  detailedDescription: z.string().optional(),
  eligibilityCriteria: z.string().optional(),
  url: z.string().url(),
  lastUpdated: z.string(),
  crawledAt: z.string()
});

// Research Paper Schema
export const ResearchPaperSchema = z.object({
  id: z.string(),
  pmid: z.string().optional(),
  doi: z.string().optional(),
  title: z.string(),
  authors: z.array(z.object({
    name: z.string(),
    affiliation: z.string().optional(),
    authorId: z.string().optional()
  })),
  journal: z.string().optional(),
  publicationDate: z.string().optional(),
  year: z.number().optional(),
  volume: z.string().optional(),
  issue: z.string().optional(),
  pages: z.string().optional(),
  abstract: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  meshTerms: z.array(z.string()).optional(),
  substances: z.array(z.enum(SUBSTANCES)),
  indications: z.array(z.enum(INDICATIONS)).optional(),
  citationCount: z.number().optional(),
  publicationType: z.array(z.string()).optional(),
  url: z.string().url().optional(),
  pdfUrl: z.string().url().optional(),
  isOpenAccess: z.boolean().optional(),
  crawledAt: z.string()
});

// Company Schema
export const CompanySchema = z.object({
  id: z.string(),
  name: z.string(),
  legalName: z.string().optional(),
  type: z.enum(['Biotech', 'Pharma', 'Healthcare', 'Non-Profit', 'Research', 'Technology', 'Other']),
  stage: z.enum(['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Late Stage', 'Public', 'Private']),
  ticker: z.string().optional(),
  stockExchange: z.string().optional(),
  founded: z.number().optional(),
  headquarters: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string()
  }).optional(),
  employeeCount: z.string().optional(),
  description: z.string().optional(),
  focus: z.string().optional(),
  substances: z.array(z.enum(SUBSTANCES)),
  indications: z.array(z.enum(INDICATIONS)).optional(),
  funding: z.object({
    total: z.string().optional(),
    lastRound: z.string().optional(),
    lastRoundDate: z.string().optional(),
    investors: z.array(z.string()).optional()
  }).optional(),
  pipeline: z.array(z.object({
    drugName: z.string(),
    substance: z.enum(SUBSTANCES).optional(),
    indication: z.string(),
    phase: z.enum(CLINICAL_PHASES),
    status: z.string().optional(),
    nctId: z.string().optional()
  })).optional(),
  leadership: z.array(z.object({
    name: z.string(),
    title: z.string(),
    linkedIn: z.string().optional()
  })).optional(),
  website: z.string().url().optional(),
  linkedIn: z.string().url().optional(),
  twitter: z.string().optional(),
  cik: z.string().optional(),
  sic: z.string().optional(),
  sicDescription: z.string().optional(),
  secFilings: z.array(z.object({
    type: z.string(),
    date: z.string(),
    url: z.string().url()
  })).optional(),
  /** Where this company record came from (curated list, SEC EDGAR, ClinicalTrials.gov sponsor, ...) */
  source: z.string().optional(),
  /** Evidence supporting inclusion, e.g. NCT ids sponsored or SEC filing counts */
  evidence: z.array(z.string()).optional(),
  news: z.array(z.object({
    title: z.string(),
    date: z.string(),
    url: z.string().url().optional(),
    summary: z.string().optional()
  })).optional(),
  crawledAt: z.string()
});

// Person/Researcher Schema
export const PersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: z.enum(['Researcher', 'Executive', 'Clinician', 'Investor', 'Advocate', 'Educator', 'Other']),
  title: z.string().optional(),
  organization: z.string().optional(),
  department: z.string().optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional()
  }).optional(),
  bio: z.string().optional(),
  expertise: z.array(z.enum(SUBSTANCES)).optional(),
  researchAreas: z.array(z.string()).optional(),
  education: z.array(z.object({
    degree: z.string(),
    institution: z.string(),
    year: z.number().optional()
  })).optional(),
  publications: z.object({
    count: z.number().optional(),
    citations: z.number().optional(),
    hIndex: z.number().optional()
  }).optional(),
  authorIds: z.object({
    pubmed: z.string().optional(),
    orcid: z.string().optional(),
    googleScholar: z.string().optional(),
    scopus: z.string().optional()
  }).optional(),
  affiliations: z.array(z.object({
    organization: z.string(),
    role: z.string().optional(),
    current: z.boolean().optional(),
    /** Neuly company id when the affiliation is a tracked company */
    companyId: z.string().optional(),
    /** Where the affiliation was observed: 'SEC Form 4', 'SEC Form D', 'Curated', ... */
    source: z.string().optional(),
    asOf: z.string().optional()
  })).optional(),
  /** Tracked companies this person works at or sits on the board of */
  companyIds: z.array(z.string()).optional(),
  website: z.string().url().optional(),
  email: z.string().email().optional(),
  linkedIn: z.string().url().optional(),
  twitter: z.string().optional(),
  imageUrl: z.string().url().optional(),
  /** Where the headshot came from: 'Wikimedia Commons', 'Company website', 'Curated' */
  imageSource: z.string().optional(),
  /** Attribution / licence note for the headshot (Commons file name, page URL) */
  imageAttribution: z.string().optional(),
  /** Last headshot lookup (so people without a public image are not re-searched daily) */
  imageCheckedAt: z.string().optional(),
  /** Provenance: curated, ClinicalTrials.gov investigator, NIH RePORTER PI, PubMed author corpus */
  source: z.string().optional(),
  /** Evidence supporting inclusion, e.g. NCT ids, grant numbers, paper counts */
  evidence: z.array(z.string()).optional(),
  crawledAt: z.string()
});

// Job Posting Schema
export const JobPostingSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  companyId: z.string().optional(),
  type: z.enum(['Research', 'Clinical', 'Engineering', 'Policy', 'Marketing', 'Business', 'Operations', 'Other']),
  employmentType: z.enum(['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote']).optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    remote: z.boolean().optional()
  }).optional(),
  salaryRange: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    currency: z.string().optional()
  }).optional(),
  description: z.string().optional(),
  requirements: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  postedDate: z.string().optional(),
  expiryDate: z.string().optional(),
  applicationUrl: z.string().url().optional(),
  source: z.string(),
  sourceUrl: z.string().url(),
  crawledAt: z.string()
});

// Event Schema
export const EventSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(['Conference', 'Webinar', 'Workshop', 'Summit', 'Meetup', 'Symposium', 'Course', 'Other']),
  format: z.enum(['In-Person', 'Virtual', 'Hybrid']),
  startDate: z.string(),
  endDate: z.string().optional(),
  location: z.object({
    venue: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    address: z.string().optional()
  }).optional(),
  virtualUrl: z.string().url().optional(),
  organizer: z.string().optional(),
  description: z.string().optional(),
  topics: z.array(z.string()).optional(),
  speakers: z.array(z.object({
    name: z.string(),
    title: z.string().optional(),
    organization: z.string().optional()
  })).optional(),
  price: z.object({
    amount: z.number().optional(),
    currency: z.string().optional(),
    isFree: z.boolean().optional()
  }).optional(),
  registrationUrl: z.string().url().optional(),
  website: z.string().url().optional(),
  expectedAttendees: z.number().optional(),
  source: z.string(),
  crawledAt: z.string()
});

// Educational Resource Schema
export const EducationalResourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  provider: z.string(),
  type: z.enum(['Course', 'Certification', 'Training', 'Workshop', 'Degree Program', 'Other']),
  format: z.enum(['Online', 'In-Person', 'Hybrid', 'Self-Paced']),
  description: z.string().optional(),
  topics: z.array(z.string()).optional(),
  substances: z.array(z.enum(SUBSTANCES)).optional(),
  duration: z.string().optional(),
  price: z.object({
    amount: z.number().optional(),
    currency: z.string().optional()
  }).optional(),
  accreditation: z.string().optional(),
  prerequisites: z.array(z.string()).optional(),
  targetAudience: z.array(z.string()).optional(),
  website: z.string().url().optional(),
  enrollmentUrl: z.string().url().optional(),
  crawledAt: z.string()
});

// ============================================
// TYPE EXPORTS
// ============================================

export type Substance = typeof SUBSTANCES[number];
export type Indication = typeof INDICATIONS[number];
export type ClinicalPhase = typeof CLINICAL_PHASES[number];
export type StudyStatus = typeof STUDY_STATUSES[number];

export type ClinicalTrial = z.infer<typeof ClinicalTrialSchema>;
export type ResearchPaper = z.infer<typeof ResearchPaperSchema>;
export type Company = z.infer<typeof CompanySchema>;
export type Person = z.infer<typeof PersonSchema>;
export type JobPosting = z.infer<typeof JobPostingSchema>;
export type Event = z.infer<typeof EventSchema>;
export type EducationalResource = z.infer<typeof EducationalResourceSchema>;
export type LegislationBill = z.infer<typeof LegislationBillSchema>;
export type FundingEvent = z.infer<typeof FundingEventSchema>;
export type Grant = z.infer<typeof GrantSchema>;
export type CareProvider = z.infer<typeof CareProviderSchema>;
export type NewsItem = z.infer<typeof NewsItemSchema>;
export type MarketQuote = z.infer<typeof MarketQuoteSchema>;

// Union type for all crawled data
export type CrawledData =
  | ClinicalTrial
  | ResearchPaper
  | Company
  | Person
  | JobPosting
  | Event
  | EducationalResource
  | LegislationBill
  | FundingEvent
  | Grant
  | CareProvider
  | NewsItem
  | MarketQuote;

// Legislation / Regulatory Item Schema
// State bills (LegiScan) and federal regulatory documents (Federal Register)
export const LegislationBillSchema = z.object({
  id: z.string(),
  jurisdiction: z.string(), // two-letter state code or 'US-Federal'
  billNumber: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: z.string().optional(), // e.g. 'Introduced', 'Enacted', 'Rule', 'Proposed Rule', 'Notice'
  session: z.string().optional(),
  agencies: z.array(z.string()).optional(), // federal documents only
  substances: z.array(z.enum(SUBSTANCES)),
  lastAction: z.string().optional(),
  lastActionDate: z.string().optional(),
  url: z.string().url(),
  source: z.string(),
  crawledAt: z.string()
});

// Funding Event Schema — SEC Form D (exempt offering) filings
export const FundingEventSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  cik: z.string().optional(),
  formType: z.string(), // 'D' or 'D/A'
  filedAt: z.string(),
  accessionNumber: z.string(),
  substances: z.array(z.enum(SUBSTANCES)).optional(),
  matchedTerms: z.array(z.string()).optional(),
  /** Parsed from the Form D primary document when available */
  totalOfferingAmount: z.number().optional(),
  totalAmountSold: z.number().optional(),
  totalRemaining: z.number().optional(),
  investorCount: z.number().optional(),
  industryGroup: z.string().optional(),
  securityTypes: z.array(z.string()).optional(),
  issuerCity: z.string().optional(),
  issuerState: z.string().optional(),
  relatedPersons: z.array(z.object({
    name: z.string(),
    roles: z.array(z.string())
  })).optional(),
  url: z.string().url(),
  source: z.string(),
  crawledAt: z.string()
});

// Care Provider Schema — licensed service centers, clinics, telehealth
// platforms and retreats. Licensed rows come from state regulators
// (Oregon Psilocybin Services); the rest is a curated, verified list.
export const CARE_PROVIDER_TYPES = [
  'Clinic', 'Service Center', 'Telehealth', 'Retreat', 'Healing Center', 'Research Center', 'Other'
] as const;

export const CareProviderSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(CARE_PROVIDER_TYPES),
  substances: z.array(z.enum(SUBSTANCES)),
  services: z.array(z.string()).optional(),
  location: z.object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    address: z.string().optional()
  }).optional(),
  website: z.string().url().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  acceptsInsurance: z.boolean().optional(),
  licenseType: z.string().optional(),
  licenseNumber: z.string().optional(),
  licenseStatus: z.string().optional(),
  /** true when the record comes from a regulator or was manually verified */
  verified: z.boolean(),
  description: z.string().optional(),
  source: z.string(),
  sourceUrl: z.string().url().optional(),
  crawledAt: z.string()
});

// Research Grant Schema — NIH RePORTER awards
export const GrantSchema = z.object({
  id: z.string(),
  projectNumber: z.string(),
  title: z.string(),
  abstract: z.string().optional(),
  piNames: z.array(z.string()),
  organization: z.string().optional(),
  agency: z.string().optional(),
  fiscalYear: z.number().optional(),
  awardAmount: z.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  substances: z.array(z.enum(SUBSTANCES)),
  url: z.string().url().optional(),
  source: z.string(),
  crawledAt: z.string()
});

// Industry News Schema — press coverage (Google News) and material SEC
// filings (8-K current reports). The fastest-moving feed on the platform.
export const NEWS_CATEGORIES = ['News', 'SEC Filing'] as const;

export const NewsItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string().url(),
  publisher: z.string().optional(),
  publishedAt: z.string(),
  summary: z.string().optional(),
  category: z.enum(NEWS_CATEGORIES),
  substances: z.array(z.enum(SUBSTANCES)),
  /** Tracked companies named in the item */
  companies: z.array(z.string()),
  /** The search/filing query that surfaced the item */
  query: z.string().optional(),
  source: z.string(),
  crawledAt: z.string()
});

// Market Quote Schema — latest price + 1-month daily closes for each
// publicly traded company in the companies table.
export const MarketQuoteSchema = z.object({
  id: z.string(),
  ticker: z.string(),
  companyId: z.string().optional(),
  companyName: z.string(),
  exchange: z.string().optional(),
  currency: z.string().optional(),
  price: z.number(),
  previousClose: z.number().optional(),
  change: z.number().optional(),
  changePercent: z.number().optional(),
  dayHigh: z.number().optional(),
  dayLow: z.number().optional(),
  volume: z.number().optional(),
  fiftyTwoWeekHigh: z.number().optional(),
  fiftyTwoWeekLow: z.number().optional(),
  /** Coarse move bucket ('flat', 'up 5%+', 'down 10%+', ...) — lets the diff engine flag big moves */
  moveBucket: z.string().optional(),
  marketTime: z.string().optional(),
  history: z.array(z.object({ date: z.string(), close: z.number() })),
  source: z.string(),
  crawledAt: z.string()
});

// Change Event Schema — emitted by the diff engine whenever a crawl
// adds, updates, or removes an entity. Powers alerts and the newsletter.
export const CHANGE_TYPES = ['added', 'updated', 'removed'] as const;
export type ChangeType = typeof CHANGE_TYPES[number];

export const ChangeEventSchema = z.object({
  id: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  entityTitle: z.string(),
  changeType: z.enum(CHANGE_TYPES),
  fields: z.array(z.object({
    field: z.string(),
    from: z.string().optional(),
    to: z.string().optional()
  })).optional(),
  summary: z.string(),
  detectedAt: z.string()
});

export type ChangeEvent = z.infer<typeof ChangeEventSchema>;

// ============================================
// SEARCH TERMS FOR CRAWLERS
// ============================================

export const PSYCHEDELIC_SEARCH_TERMS = [
  // Substances
  'psilocybin',
  'psilocin',
  'magic mushrooms',
  'MDMA',
  '3,4-methylenedioxymethamphetamine',
  'ketamine',
  'esketamine',
  'LSD',
  'lysergic acid diethylamide',
  'DMT',
  'dimethyltryptamine',
  '5-MeO-DMT',
  'ibogaine',
  'ayahuasca',
  'mescaline',
  'peyote',

  // Therapeutic terms
  'psychedelic therapy',
  'psychedelic-assisted therapy',
  'psychedelic-assisted psychotherapy',
  'hallucinogen therapy',
  'entheogen therapy',

  // Research terms
  'psychedelic research',
  'psychedelic clinical trial',
  'hallucinogen research',
  'psychoplastogen',

  // Company/industry terms
  'psychedelic medicine',
  'psychedelic biotech',
  'psychedelic pharma'
];

export const INDICATION_SEARCH_TERMS: Record<string, string[]> = {
  depression: [
    'treatment-resistant depression',
    'major depressive disorder',
    'MDD',
    'TRD',
    'depression psilocybin',
    'depression ketamine'
  ],
  ptsd: [
    'PTSD',
    'post-traumatic stress disorder',
    'trauma MDMA',
    'PTSD psychedelic'
  ],
  anxiety: [
    'anxiety psychedelic',
    'end-of-life anxiety',
    'cancer anxiety psilocybin',
    'generalized anxiety disorder',
    'social anxiety'
  ],
  addiction: [
    'addiction psychedelic',
    'alcohol use disorder psilocybin',
    'opioid addiction ibogaine',
    'smoking cessation psilocybin',
    'substance use disorder'
  ]
};
