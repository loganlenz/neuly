import { ClinicalTrial } from '../models/types.js';
import { haversineMiles, isUS, LatLng, normalizeState } from './geo.js';
import { ageEligible, ageRangeLabel, classifyConditions, matchCondition, sexEligible, Sex } from './eligibility.js';

type Site = NonNullable<ClinicalTrial['locations']>[number];

/** Open to new participants now, or about to be */
export function isOpen(trial: Pick<ClinicalTrial, 'status'>, includeNotYet = true): boolean {
  return trial.status === 'Recruiting' || (includeNotYet && trial.status === 'Not Yet Recruiting');
}

const SITE_OPEN = new Set(['RECRUITING', 'NOT_YET_RECRUITING']);

/**
 * Sites a participant could actually enrol at. Sites carry their own status
 * on multi-site studies; when the registry gives none (single-site studies
 * usually), the study's overall status stands in.
 */
export function openSites(trial: Pick<ClinicalTrial, 'status' | 'locations'>): Site[] {
  if (!isOpen(trial)) return [];
  return (trial.locations ?? []).filter(l => !l.status || SITE_OPEN.has(l.status.toUpperCase()));
}

export interface MatchProfile {
  age?: number;
  sex?: Sex;
  /** true: has no diagnosis and wants healthy-volunteer studies */
  healthy?: boolean;
  /** Free text or condition-group slugs */
  conditions?: string[];
  substances?: string[];
  location?: LatLng;
  /** Only used with location */
  radiusMiles?: number;
  /** Full state name; a fallback filter when there is no point location */
  state?: string;
  country?: string;
  includeNotYetRecruiting?: boolean;
}

export interface TrialCard {
  id: string;
  nctId: string;
  title: string;
  status: string;
  phase?: string;
  studyType?: string;
  substances: string[];
  conditions: string[];
  conditionGroups: string[];
  sponsor?: string;
  sponsorClass?: string;
  enrollment?: number;
  ages: string;
  sex: string;
  healthyVolunteers?: boolean;
  summary?: string;
  startDate?: string;
  primaryCompletionDate?: string;
  lastUpdated: string;
  siteCount: number;
  openSiteCount: number;
  /** Up to 5 distinct "City, State" labels of open sites */
  places: string[];
  countries: string[];
  url: string;
}

const placeLabel = (l: Site) => [l.city, isUS(l.country) ? l.state : l.country].filter(Boolean).join(', ');

/** The public, contact-free view of a study used by cards and spotlights */
export function toTrialCard(trial: ClinicalTrial): TrialCard {
  const sites = openSites(trial);
  const places = Array.from(new Set(sites.map(placeLabel).filter(Boolean)));
  const summary = trial.briefSummary;
  return {
    id: trial.id,
    nctId: trial.nctId,
    title: trial.briefTitle || trial.title,
    status: trial.status,
    phase: trial.phase,
    studyType: trial.studyType,
    substances: trial.substances,
    conditions: trial.conditions.slice(0, 6),
    conditionGroups: classifyConditions(trial),
    sponsor: trial.sponsor,
    sponsorClass: trial.sponsorClass,
    enrollment: trial.enrollment,
    ages: ageRangeLabel(trial),
    sex: (trial.eligibility?.sex ?? 'ALL').toUpperCase(),
    healthyVolunteers: trial.eligibility?.healthyVolunteers,
    summary: summary && summary.length > 320 ? `${summary.slice(0, 317)}…` : summary,
    startDate: trial.startDate,
    primaryCompletionDate: trial.primaryCompletionDate,
    lastUpdated: trial.lastUpdated,
    siteCount: (trial.locations ?? []).length,
    openSiteCount: sites.length,
    places: places.slice(0, 5),
    countries: Array.from(new Set((trial.locations ?? []).map(l => l.country).filter(Boolean))).slice(0, 8),
    url: trial.url
  };
}

export interface NearestSite {
  facility?: string;
  city?: string;
  state?: string;
  country: string;
  distanceMiles?: number;
}

export function nearestOpenSite(trial: ClinicalTrial, from: LatLng | undefined): NearestSite | undefined {
  const sites = openSites(trial);
  if (sites.length === 0) return undefined;
  if (!from) {
    const s = sites[0];
    return { facility: s.facility, city: s.city, state: s.state, country: s.country };
  }
  let best: NearestSite | undefined;
  for (const s of sites) {
    if (s.lat === undefined || s.lng === undefined) continue;
    const d = haversineMiles(from, { lat: s.lat, lng: s.lng });
    if (!best || d < (best.distanceMiles ?? Infinity)) {
      best = { facility: s.facility, city: s.city, state: s.state, country: s.country, distanceMiles: Math.round(d) };
    }
  }
  return best;
}

export interface TrialMatch {
  trial: TrialCard;
  score: number;
  /** Why this study surfaced, in plain language */
  reasons: string[];
  /** Things the visitor should check — never a determination of eligibility */
  cautions: string[];
  nearestSite?: NearestSite;
}

const PHASE_WEIGHT: Record<string, number> = { 'Phase 3': 6, 'Phase 2/3': 6, 'Phase 2': 4, 'Phase 1/2': 3, 'Phase 1': 2, 'Approved': 4 };

/**
 * Rank the studies a person could plausibly join. Age, sex, healthy-
 * volunteer status and distance are hard filters (they are the only
 * structured eligibility the registry has); conditions and substances
 * rank. This is a pre-screen: the study team decides eligibility.
 */
export function matchTrials(trials: ClinicalTrial[], profile: MatchProfile): TrialMatch[] {
  const wantedConditions = (profile.conditions ?? []).map(c => c.trim()).filter(Boolean);
  const wantedSubstances = (profile.substances ?? []).map(s => s.trim().toLowerCase()).filter(Boolean);
  const state = normalizeState(profile.state);
  const radius = profile.radiusMiles && profile.radiusMiles > 0 ? profile.radiusMiles : undefined;
  const matches: TrialMatch[] = [];

  for (const trial of trials) {
    if (!isOpen(trial, profile.includeNotYetRecruiting !== false)) continue;
    if (!ageEligible(trial, profile.age) || !sexEligible(trial, profile.sex)) continue;
    // "Accepts healthy volunteers: No" excludes people without the condition
    if (profile.healthy === true && trial.eligibility?.healthyVolunteers === false) continue;

    const reasons: string[] = [];
    const cautions: string[] = [];
    let score = trial.status === 'Recruiting' ? 12 : 4;

    if (wantedConditions.length > 0) {
      const hits = Array.from(new Set(wantedConditions.map(c => matchCondition(trial, c)).filter((v): v is string => Boolean(v))));
      const healthyOk = profile.healthy === true && trial.eligibility?.healthyVolunteers === true;
      if (hits.length === 0 && !healthyOk) continue;
      if (hits.length > 0) {
        score += 40 + Math.min(10, (hits.length - 1) * 5);
        reasons.push(`Studies ${hits.slice(0, 3).join(', ')}`);
      } else {
        score += 20;
        reasons.push('Accepts healthy volunteers');
      }
    } else if (profile.healthy === true) {
      if (trial.eligibility?.healthyVolunteers !== true) continue;
      score += 25;
      reasons.push('Accepts healthy volunteers');
    }

    if (wantedSubstances.length > 0) {
      const hit = trial.substances.find(s => wantedSubstances.includes(s.toLowerCase()));
      if (!hit) continue;
      score += 15;
      reasons.push(`${hit} study`);
    }

    const sites = openSites(trial);
    const nearest = nearestOpenSite(trial, profile.location);
    if (profile.location) {
      if (nearest?.distanceMiles === undefined) {
        // No geocoded open site: only keep when a radius was not demanded
        if (radius) continue;
      } else {
        if (radius && nearest.distanceMiles > radius) continue;
        score += Math.max(0, 25 - nearest.distanceMiles / 20);
        reasons.push(`${nearest.distanceMiles} mi away — ${[nearest.city, nearest.state].filter(Boolean).join(', ')}`);
      }
    } else if (state) {
      if (!sites.some(s => s.state === state)) continue;
      score += 15;
      reasons.push(`Site in ${state}`);
    }
    if (profile.country && !profile.location && !state) {
      const c = profile.country.toLowerCase();
      if (!sites.some(s => (s.country ?? '').toLowerCase().includes(c))) continue;
    }

    score += PHASE_WEIGHT[trial.phase ?? ''] ?? 0;
    if (profile.age !== undefined && (trial.eligibility?.minAgeYears !== undefined || trial.eligibility?.maxAgeYears !== undefined)) {
      reasons.push(`Ages ${ageRangeLabel(trial)}`);
    }
    if (trial.status === 'Not Yet Recruiting') cautions.push('Not open yet — enrolment has not started');
    if (sites.length === 0) cautions.push('No open site listed yet');
    if (trial.eligibility?.healthyVolunteers === false && profile.healthy === undefined && wantedConditions.length === 0) {
      cautions.push('Requires the condition being studied');
    }

    matches.push({ trial: toTrialCard(trial), score: Math.round(score), reasons, cautions, nearestSite: nearest });
  }

  return matches.sort((a, b) => b.score - a.score
    || (a.nearestSite?.distanceMiles ?? 1e9) - (b.nearestSite?.distanceMiles ?? 1e9)
    || b.trial.lastUpdated.localeCompare(a.trial.lastUpdated));
}

/** Parse the finder's query string / stored JSON into a profile */
export function profileFromInput(input: Record<string, unknown>): MatchProfile {
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  const num = (v: unknown) => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
    return Number.isFinite(n) ? n : undefined;
  };
  const list = (v: unknown): string[] | undefined => {
    const arr = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [];
    const cleaned = arr.map(x => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 12);
    return cleaned.length > 0 ? cleaned : undefined;
  };
  const age = num(input.age);
  const sexRaw = str(input.sex)?.toLowerCase();
  const healthyRaw = input.healthy;
  const radius = num(input.radius ?? input.radiusMiles);
  return {
    age: age !== undefined && age >= 0 && age <= 120 ? age : undefined,
    sex: sexRaw === 'female' || sexRaw === 'male' || sexRaw === 'other' ? sexRaw : undefined,
    healthy: healthyRaw === true || healthyRaw === 'true' ? true : healthyRaw === false || healthyRaw === 'false' ? false : undefined,
    conditions: list(input.conditions ?? input.condition),
    substances: list(input.substances ?? input.substance),
    radiusMiles: radius !== undefined ? Math.min(Math.max(radius, 5), 3000) : undefined,
    state: str(input.state),
    country: str(input.country),
    includeNotYetRecruiting: input.includeNotYetRecruiting === false || input.includeNotYetRecruiting === 'false' ? false : true
  };
}
