import { XMLParser } from 'fast-xml-parser';
import { BaseCrawler, CrawlResult, parseDate, cleanText } from '../core/BaseCrawler.js';
import {
  ClinicalTrial,
  ClinicalTrialSchema,
  Substance,
  SUBSTANCES,
  CLINICAL_PHASES,
  STUDY_STATUSES,
  PSYCHEDELIC_SEARCH_TERMS,
  StudyStatus,
  ClinicalPhase
} from '../models/types.js';
import { logger } from '../utils/logger.js';
import { detectSubstances as detectTrackedSubstances } from '../utils/substances.js';

interface CTGovStudy {
  hasResults?: boolean;
  protocolSection?: {
    identificationModule?: {
      nctId?: string;
      briefTitle?: string;
      officialTitle?: string;
      organization?: {
        fullName?: string;
      };
    };
    statusModule?: {
      overallStatus?: string;
      whyStopped?: string;
      startDateStruct?: { date?: string };
      completionDateStruct?: { date?: string };
      primaryCompletionDateStruct?: { date?: string };
      lastUpdatePostDateStruct?: { date?: string };
      studyFirstPostDateStruct?: { date?: string };
      resultsFirstPostDateStruct?: { date?: string };
    };
    descriptionModule?: {
      briefSummary?: string;
      detailedDescription?: string;
    };
    conditionsModule?: {
      conditions?: string[];
      keywords?: string[];
    };
    designModule?: {
      studyType?: string;
      phases?: string[];
      designInfo?: {
        allocation?: string;
        primaryPurpose?: string;
        observationalModel?: string;
        timePerspective?: string;
        maskingInfo?: { masking?: string };
      };
      enrollmentInfo?: {
        count?: number;
        type?: string;
      };
    };
    armsInterventionsModule?: {
      interventions?: Array<{
        type?: string;
        name?: string;
        description?: string;
      }>;
    };
    eligibilityModule?: {
      eligibilityCriteria?: string;
      healthyVolunteers?: boolean;
      sex?: string;
      minimumAge?: string;
      maximumAge?: string;
      stdAges?: string[];
    };
    outcomesModule?: {
      primaryOutcomes?: Array<{ measure?: string }>;
    };
    contactsLocationsModule?: {
      locations?: Array<{
        facility?: string;
        city?: string;
        state?: string;
        zip?: string;
        country?: string;
        status?: string;
        geoPoint?: { lat?: number; lon?: number };
        contacts?: Array<{ name?: string; role?: string; phone?: string; email?: string }>;
      }>;
      centralContacts?: Array<{
        name?: string;
        role?: string;
        email?: string;
        phone?: string;
      }>;
      overallOfficials?: Array<{
        name?: string;
        affiliation?: string;
        role?: string;
      }>;
    };
    sponsorCollaboratorsModule?: {
      leadSponsor?: {
        name?: string;
        class?: string;
      };
      collaborators?: Array<{
        name?: string;
      }>;
    };
  };
}

interface CTGovResponse {
  studies?: CTGovStudy[];
  totalCount?: number;
  nextPageToken?: string;
}

/** "18 Years" → 18, "6 Months" → 0.5; undefined when no limit is stated */
export function parseAgeYears(age: string | undefined): number | undefined {
  if (!age) return undefined;
  const match = /([\d.]+)\s*(year|month|week|day|hour|minute)/i.exec(age);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  if (!Number.isFinite(n)) return undefined;
  const per: Record<string, number> = { year: 1, month: 1 / 12, week: 1 / 52, day: 1 / 365, hour: 1 / 8760, minute: 1 / 525600 };
  return Math.round(n * per[match[2].toLowerCase()] * 100) / 100;
}

/**
 * Tidy text but keep its line structure. Eligibility criteria are written
 * as bulleted lists; collapsing the newlines would fuse the bullets into
 * one unreadable paragraph and make them impossible to split back apart.
 */
export function cleanMultiline(text: string | undefined | null): string | undefined {
  if (!text) return undefined;
  const lines = text.replace(/\r/g, '').replace(/\\([<>*\[\]_~])/g, '$1').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trimEnd());
  const out = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return out || undefined;
}

/** "PRINCIPAL_INVESTIGATOR" → "Principal Investigator" */
function prettyRole(role: string | undefined): string | undefined {
  if (!role) return undefined;
  return role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase());
}

/**
 * Crawler for ClinicalTrials.gov - fetches psychedelic clinical trials data
 * Uses the ClinicalTrials.gov API v2
 * Documentation: https://clinicaltrials.gov/data-api/api
 */
export interface ClinicalTrialsCrawlerOptions {
  /** Only fetch studies whose record changed in the last N days (incremental refresh) */
  updatedSinceDays?: number;
}

export class ClinicalTrialsCrawler extends BaseCrawler<ClinicalTrial> {
  private xmlParser: XMLParser;
  private readonly updatedSinceDays?: number;

  constructor(options: ClinicalTrialsCrawlerOptions = {}) {
    super({
      name: 'ClinicalTrials.gov',
      baseUrl: 'https://clinicaltrials.gov/api/v2',
      rateLimit: 3, // 3 requests per second (API allows more but we're being polite)
      concurrency: 2,
      retries: 3,
      timeout: 60000
    });

    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_'
    });
    this.updatedSinceDays = options.updatedSinceDays;
  }

  /**
   * Main crawl method - searches for studies matching the query
   */
  async crawl(query?: string): Promise<CrawlResult<ClinicalTrial>> {
    const trials: ClinicalTrial[] = [];
    const errors: string[] = [];
    const startTime = Date.now();

    try {
      let pageToken: string | undefined;
      let totalFetched = 0;
      const maxResults = 2000; // Limit per query

      do {
        // Every status is fetched — suspended, terminated and withdrawn
        // included — so a trial that stops is seen stopping (a change event),
        // not silently frozen at its last active status.
        const params: Record<string, string> = {
          'query.term': query || 'psilocybin OR MDMA OR ketamine OR LSD OR ibogaine OR ayahuasca OR psychedelic OR kratom OR kava OR salvinorin OR sceletium OR "amanita muscaria"',
          'pageSize': '100',
          'fields': [
            'NCTId',
            'BriefTitle',
            'OfficialTitle',
            'OverallStatus',
            'Phase',
            'StudyType',
            'DesignAllocation',
            'DesignPrimaryPurpose',
            'DesignObservationalModel',
            'DesignTimePerspective',
            'DesignMasking',
            'HasResults',
            'ResultsFirstPostDate',
            'WhyStopped',
            'Condition',
            'InterventionName',
            'InterventionType',
            'InterventionDescription',
            'BriefSummary',
            'DetailedDescription',
            'EligibilityCriteria',
            'EnrollmentCount',
            'EnrollmentType',
            'MinimumAge',
            'MaximumAge',
            'Sex',
            'HealthyVolunteers',
            'StdAge',
            'PrimaryOutcomeMeasure',
            'StudyFirstPostDate',
            'LocationZip',
            'LocationStatus',
            'LocationGeoPoint',
            'LocationContactName',
            'LocationContactRole',
            'LocationContactPhone',
            'LocationContactEMail',
            'CentralContactRole',
            'StartDate',
            'CompletionDate',
            'PrimaryCompletionDate',
            'LastUpdatePostDate',
            'LocationFacility',
            'LocationCity',
            'LocationState',
            'LocationCountry',
            'CentralContactName',
            'CentralContactEMail',
            'CentralContactPhone',
            'LeadSponsorName',
            'LeadSponsorClass',
            'CollaboratorName',
            'OverallOfficialName',
            'OverallOfficialAffiliation',
            'OverallOfficialRole'
          ].join(',')
        };

        if (pageToken) {
          params['pageToken'] = pageToken;
        }
        // Incremental mode: only records updated in the window. The scheduler
        // uses this for the frequent refresh and a full sweep daily.
        if (this.updatedSinceDays) {
          const since = new Date(Date.now() - this.updatedSinceDays * 86400000).toISOString().slice(0, 10);
          params['filter.advanced'] = `AREA[LastUpdatePostDate]RANGE[${since},MAX]`;
        }

        const response = await this.request<CTGovResponse>('/studies', {
          params
        });

        if (response.studies) {
          for (const study of response.studies) {
            try {
              const transformed = this.transform(study);
              const validated = this.validate(transformed);
              if (validated) {
                trials.push(validated);
                totalFetched++;
              }
            } catch (error) {
              const nctId = study.protocolSection?.identificationModule?.nctId || 'unknown';
              errors.push(`Failed to process study ${nctId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
          }
        }

        pageToken = response.nextPageToken;
        logger.debug(`[ClinicalTrials.gov] Fetched ${totalFetched} studies so far`);

      } while (pageToken && totalFetched < maxResults);

    } catch (error) {
      errors.push(`API request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      success: errors.length === 0,
      data: trials,
      errors: errors.length > 0 ? errors : undefined,
      stats: {
        total: trials.length + errors.length,
        successful: trials.length,
        failed: errors.length,
        duration: Date.now() - startTime
      }
    };
  }

  /**
   * Transform raw API data to our schema format
   */
  transform(rawData: unknown): Partial<ClinicalTrial> {
    const study = rawData as CTGovStudy;
    const protocol = study.protocolSection;

    if (!protocol) {
      throw new Error('Invalid study data: missing protocolSection');
    }

    const nctId = protocol.identificationModule?.nctId || '';
    const conditions = protocol.conditionsModule?.conditions || [];
    const interventions = protocol.armsInterventionsModule?.interventions || [];
    const locations = protocol.contactsLocationsModule?.locations || [];
    const contacts = protocol.contactsLocationsModule?.centralContacts || [];
    const officials = (protocol.contactsLocationsModule?.overallOfficials || [])
      .filter(o => o.name)
      .map(o => ({
        name: cleanText(o.name) || o.name || '',
        affiliation: cleanText(o.affiliation),
        role: o.role ? o.role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase()) : undefined
      }));

    const eligibility = protocol.eligibilityModule;
    const primaryOutcomes = (protocol.outcomesModule?.primaryOutcomes ?? [])
      .map(o => cleanText(o.measure) ?? '')
      .filter(Boolean)
      .slice(0, 8);

    // Detect substances from interventions and conditions
    const substances = this.detectSubstances([
      ...interventions.map(i => i.name || ''),
      ...interventions.map(i => i.description || ''),
      ...conditions,
      protocol.descriptionModule?.briefSummary || ''
    ]);

    // Map status to our enum
    const status = this.mapStatus(protocol.statusModule?.overallStatus || '');

    // Map phase to our enum
    const phase = this.mapPhase(protocol.designModule?.phases || []);

    return {
      id: this.generateId('ct', nctId),
      nctId,
      title: protocol.identificationModule?.officialTitle || protocol.identificationModule?.briefTitle || '',
      briefTitle: protocol.identificationModule?.briefTitle,
      officialTitle: protocol.identificationModule?.officialTitle,
      status,
      phase,
      studyType: protocol.designModule?.studyType,
      observationalModel: protocol.designModule?.designInfo?.observationalModel,
      timePerspective: protocol.designModule?.designInfo?.timePerspective,
      allocation: protocol.designModule?.designInfo?.allocation,
      primaryPurpose: protocol.designModule?.designInfo?.primaryPurpose,
      masking: protocol.designModule?.designInfo?.maskingInfo?.masking,
      hasResults: typeof study.hasResults === 'boolean' ? study.hasResults : undefined,
      resultsFirstPostDate: parseDate(protocol.statusModule?.resultsFirstPostDateStruct?.date),
      whyStopped: cleanText(protocol.statusModule?.whyStopped),
      conditions,
      interventions: interventions.map(i => ({
        type: i.type || 'Drug',
        name: i.name || '',
        description: i.description
      })),
      substances,
      sponsor: protocol.sponsorCollaboratorsModule?.leadSponsor?.name,
      sponsorClass: protocol.sponsorCollaboratorsModule?.leadSponsor?.class,
      officials: officials.length > 0 ? officials : undefined,
      collaborators: protocol.sponsorCollaboratorsModule?.collaborators?.map(c => c.name || '').filter(Boolean),
      enrollment: protocol.designModule?.enrollmentInfo?.count,
      enrollmentType: protocol.designModule?.enrollmentInfo?.type,
      eligibility: eligibility ? {
        minAge: eligibility.minimumAge,
        maxAge: eligibility.maximumAge,
        minAgeYears: parseAgeYears(eligibility.minimumAge),
        maxAgeYears: parseAgeYears(eligibility.maximumAge),
        sex: eligibility.sex,
        healthyVolunteers: typeof eligibility.healthyVolunteers === 'boolean' ? eligibility.healthyVolunteers : undefined,
        stdAges: eligibility.stdAges
      } : undefined,
      primaryOutcomes: primaryOutcomes.length > 0 ? primaryOutcomes : undefined,
      firstPostedDate: parseDate(protocol.statusModule?.studyFirstPostDateStruct?.date),
      startDate: parseDate(protocol.statusModule?.startDateStruct?.date),
      completionDate: parseDate(protocol.statusModule?.completionDateStruct?.date),
      primaryCompletionDate: parseDate(protocol.statusModule?.primaryCompletionDateStruct?.date),
      locations: locations.map(loc => ({
        facility: loc.facility,
        city: loc.city,
        state: loc.state,
        zip: loc.zip,
        country: loc.country || 'United States',
        status: loc.status,
        lat: typeof loc.geoPoint?.lat === 'number' ? loc.geoPoint.lat : undefined,
        lng: typeof loc.geoPoint?.lon === 'number' ? loc.geoPoint.lon : undefined,
        contacts: loc.contacts && loc.contacts.length > 0
          ? loc.contacts.map(c => ({ name: c.name, role: prettyRole(c.role), email: c.email, phone: c.phone }))
          : undefined
      })),
      contacts: contacts.map(c => ({
        name: c.name,
        role: prettyRole(c.role),
        email: c.email,
        phone: c.phone
      })),
      briefSummary: cleanText(protocol.descriptionModule?.briefSummary),
      detailedDescription: cleanText(protocol.descriptionModule?.detailedDescription),
      eligibilityCriteria: cleanMultiline(protocol.eligibilityModule?.eligibilityCriteria),
      url: `https://clinicaltrials.gov/study/${nctId}`,
      lastUpdated: parseDate(protocol.statusModule?.lastUpdatePostDateStruct?.date) || this.getTimestamp(),
      crawledAt: this.getTimestamp()
    };
  }

  /**
   * Validate data against the Zod schema
   */
  validate(data: unknown): ClinicalTrial | null {
    try {
      return ClinicalTrialSchema.parse(data);
    } catch (error) {
      logger.warn(`[ClinicalTrials.gov] Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return null;
    }
  }

  /**
   * Detect tracked substances from text (shared taxonomy). Trials that are
   * clearly psychedelic but name no tracked substance are tagged 'Other'.
   */
  private detectSubstances(texts: string[]): Substance[] {
    const combinedText = texts.join(' ');
    const found = detectTrackedSubstances(combinedText);
    if (found.length === 0 && /psychedelic|hallucinogen|entheogen|psychoplastogen/i.test(combinedText)) {
      return ['Other'];
    }
    return found;
  }

  /**
   * Map ClinicalTrials.gov status to our enum
   */
  private mapStatus(status: string): StudyStatus {
    const statusMap: Record<string, StudyStatus> = {
      'NOT_YET_RECRUITING': 'Not Yet Recruiting',
      'RECRUITING': 'Recruiting',
      'ENROLLING_BY_INVITATION': 'Enrolling by Invitation',
      'ACTIVE_NOT_RECRUITING': 'Active, Not Recruiting',
      'SUSPENDED': 'Suspended',
      'TERMINATED': 'Terminated',
      'COMPLETED': 'Completed',
      'WITHDRAWN': 'Withdrawn'
    };

    return statusMap[status.toUpperCase()] || 'Unknown';
  }

  /**
   * Map ClinicalTrials.gov phase to our enum
   */
  private mapPhase(phases: string[]): ClinicalPhase | undefined {
    if (!phases || phases.length === 0) return undefined;

    const phase = phases[0].toUpperCase();

    if (phase.includes('1') && phase.includes('2')) return 'Phase 1/2';
    if (phase.includes('2') && phase.includes('3')) return 'Phase 2/3';
    if (phase.includes('1')) return 'Phase 1';
    if (phase.includes('2')) return 'Phase 2';
    if (phase.includes('3')) return 'Phase 3';
    if (phase.includes('4') || phase.includes('POST')) return 'Approved';
    if (phase.includes('EARLY') || phase.includes('0')) return 'Preclinical';

    return undefined;
  }

  /**
   * Get default search queries for psychedelic clinical trials
   */
  static getDefaultQueries(): string[] {
    return [
      'psilocybin depression',
      'psilocybin anxiety',
      'psilocybin OCD',
      'psilocybin anorexia',
      'psilocybin addiction',
      'MDMA PTSD',
      'MDMA therapy',
      'MDMA anxiety',
      'ketamine depression',
      'ketamine treatment-resistant',
      'ketamine PTSD',
      'esketamine depression',
      'LSD anxiety',
      'LSD depression',
      'ibogaine addiction',
      'ayahuasca therapy',
      'ayahuasca depression',
      'mescaline therapy',
      '5-MeO-DMT',
      'salvinorin',
      'psychedelic therapy',
      'psychedelic-assisted psychotherapy',
      'psychedelic microdosing',
      'DMT therapy',
      'psilocybin alcohol use disorder',
      'psilocybin smoking cessation',
      'psilocybin bipolar',
      'psilocybin migraine',
      'psilocybin cluster headache',
      'psilocybin cancer distress',
      'psilocybin end of life',
      'psilocybin eating disorder',
      'psilocybin PTSD',
      'MDMA social anxiety',
      'MDMA alcohol use disorder',
      'ketamine bipolar depression',
      'ketamine suicidal ideation',
      'ketamine anxiety',
      'ketamine substance use disorder',
      'esketamine treatment-resistant depression',
      'LSD cluster headache',
      'LSD generalized anxiety disorder',
      'DMT depression',
      'DMT stroke',
      'ibogaine opioid use disorder',
      'ibogaine traumatic brain injury',
      'ayahuasca PTSD',
      'psychedelic obsessive compulsive disorder',
      'psychedelic anorexia nervosa',
      'psychedelic chronic pain',
      'psychedelic fibromyalgia',
      // Plant and fungal medicines beyond the classic psychedelics
      'kratom',
      'mitragynine',
      'kava anxiety',
      'kavalactone',
      'salvinorin',
      'Salvia divinorum',
      'Sceletium tortuosum',
      'kanna',
      'Amanita muscaria',
      'cannabidiol anxiety',
      'cannabis PTSD',
      'cannabis chronic pain',
      // Observational studies, registries and real-world evidence
      'psilocybin observational',
      'psychedelic observational study',
      'psychedelic registry',
      'psychedelic survey',
      'ketamine observational',
      'ketamine registry',
      'esketamine real-world',
      'MDMA observational',
      'ayahuasca observational',
      'psychedelic retreat',
      'psilocybin naturalistic',
      'microdosing observational',
      'psychedelic expanded access'
    ];
  }
}
