import { ChangeEvent, ClinicalTrial } from '../models/types.js';
import { isUS, stateAbbr } from './geo.js';
import { ageRangeLabel, classifyConditions, CONDITION_GROUPS, parseCriteria } from './eligibility.js';
import { isOpen, openSites } from './matching.js';

const MONTH_MS = 30.44 * 86400000;
const monthsBetween = (from: Date, to: Date) => (to.getTime() - from.getTime()) / MONTH_MS;

export interface OpportunitySignals {
  /** Trial ids whose completion dates were pushed later in the recent change log */
  slipped?: Set<string>;
  /** Trial ids that opened (added or flipped to Recruiting) recently */
  newlyOpen?: Set<string>;
}

export interface Opportunity {
  score: number;
  tier: 'hot' | 'warm' | 'watch';
  signals: string[];
  metrics: {
    monthsToPrimaryCompletion?: number;
    monthsRecruiting?: number;
    openSites: number;
    totalSites: number;
    /** Participants per month needed to hit the target by primary completion, if nothing were enrolled yet */
    enrollPerMonth?: number;
    contactCount: number;
    hasEmail: boolean;
  };
}

/**
 * How much a study needs recruiting help, from the registry alone. The
 * registry does not publish enrolment progress, so this reads the proxies:
 * a still-estimated target, the time left on the clock, how long the study
 * has been open, timeline slips, the sponsor's ability to pay, and whether
 * there is anyone to call.
 */
export function scoreOpportunity(trial: ClinicalTrial, signals: OpportunitySignals = {}, now = new Date()): Opportunity {
  const reasons: string[] = [];
  let score = 0;
  const sites = openSites(trial);
  const contacts = trialContacts(trial);
  const hasEmail = contacts.some(c => c.email);

  if (trial.status === 'Recruiting') { score += 25; }
  else if (trial.status === 'Not Yet Recruiting') { score += 15; reasons.push('Opening soon — recruitment plan still being set'); }
  else if (trial.status === 'Enrolling by Invitation') { score += 5; }

  const target = trial.enrollmentType === 'ACTUAL' ? undefined : trial.enrollment;
  if (target && target > 0) {
    score += Math.min(15, Math.round(Math.log10(target + 1) * 5.5));
    if (target >= 200) reasons.push(`Large target: ${target.toLocaleString('en-US')} participants`);
  }

  let monthsLeft: number | undefined;
  let enrollPerMonth: number | undefined;
  if (trial.primaryCompletionDate) {
    monthsLeft = Math.round(monthsBetween(now, new Date(trial.primaryCompletionDate)) * 10) / 10;
    if (isOpen(trial)) {
      if (monthsLeft < 0) { score += 20; reasons.push(`Past its primary completion date by ${Math.abs(Math.round(monthsLeft))} mo and still recruiting`); }
      else if (monthsLeft <= 6) { score += 18; reasons.push(`${Math.round(monthsLeft)} mo left to primary completion`); }
      else if (monthsLeft <= 12) { score += 13; reasons.push(`${Math.round(monthsLeft)} mo left to primary completion`); }
      else if (monthsLeft <= 24) { score += 7; }
      if (target && monthsLeft > 0) enrollPerMonth = Math.round((target / monthsLeft) * 10) / 10;
    }
  }

  let monthsRecruiting: number | undefined;
  if (trial.startDate && trial.status === 'Recruiting') {
    monthsRecruiting = Math.max(0, Math.round(monthsBetween(new Date(trial.startDate), now)));
    if (monthsRecruiting >= 36) { score += 10; reasons.push(`Recruiting for ${monthsRecruiting} months`); }
    else if (monthsRecruiting >= 24) { score += 7; reasons.push(`Recruiting for ${monthsRecruiting} months`); }
    else if (monthsRecruiting <= 3) { score += 5; reasons.push('Just opened'); }
  }

  if (signals.slipped?.has(trial.id)) { score += 10; reasons.push('Completion date recently pushed back'); }
  if (signals.newlyOpen?.has(trial.id)) { score += 6; reasons.push('Opened to enrolment in the last 30 days'); }

  if (trial.sponsorClass === 'INDUSTRY') { score += 10; reasons.push('Industry sponsor'); }
  else if (trial.sponsorClass === 'NIH' || trial.sponsorClass === 'FED') { score += 4; }

  if (trial.phase === 'Phase 3' || trial.phase === 'Phase 2/3') { score += 8; reasons.push(trial.phase); }
  else if (trial.phase === 'Phase 2') { score += 5; }

  if (target && sites.length > 0 && target / sites.length >= 60) { score += 5; reasons.push(`${Math.round(target / sites.length)} participants per open site`); }
  if (hasEmail) score += 5; else if (contacts.length === 0) reasons.push('No contact on the record');

  score = Math.max(0, Math.min(100, Math.round(score)));
  return {
    score,
    tier: score >= 65 ? 'hot' : score >= 45 ? 'warm' : 'watch',
    signals: reasons,
    metrics: {
      monthsToPrimaryCompletion: monthsLeft,
      monthsRecruiting,
      openSites: sites.length,
      totalSites: (trial.locations ?? []).length,
      enrollPerMonth,
      contactCount: contacts.length,
      hasEmail
    }
  };
}

/** Read timeline slips and fresh openings out of the change log */
export function signalsFromChanges(events: ChangeEvent[], now = new Date()): Required<OpportunitySignals> {
  const slipped = new Set<string>();
  const newlyOpen = new Set<string>();
  const monthAgo = new Date(now.getTime() - 30 * 86400000).toISOString();
  for (const e of events) {
    if (e.entityType !== 'clinical_trials') continue;
    for (const f of e.fields ?? []) {
      if ((f.field === 'primaryCompletionDate' || f.field === 'completionDate') && f.from && f.to && f.to > f.from) slipped.add(e.entityId);
      if (f.field === 'status' && f.to === 'Recruiting' && e.detectedAt >= monthAgo) newlyOpen.add(e.entityId);
    }
  }
  return { slipped, newlyOpen };
}

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export type ContactKind = 'study_contact' | 'site_contact' | 'investigator' | 'sponsor' | 'other';

export interface TrialContact {
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  organization?: string;
  kind: ContactKind;
  city?: string;
  state?: string;
  country?: string;
  nctId: string;
}

const contactKey = (c: Pick<TrialContact, 'name' | 'email' | 'organization'>) =>
  c.email ? c.email.trim().toLowerCase() : `${(c.name ?? '').trim().toLowerCase()}|${(c.organization ?? '').trim().toLowerCase()}`;

/**
 * Everyone the registry names for a study: central contacts, each site's
 * own contacts, and the investigators. All of it is public record on
 * ClinicalTrials.gov, published so prospective participants and referrers
 * can reach the study team.
 */
export function trialContacts(trial: ClinicalTrial): TrialContact[] {
  const out = new Map<string, TrialContact>();
  const add = (c: TrialContact) => {
    if (!c.name && !c.email) return;
    const key = contactKey(c);
    const existing = out.get(key);
    if (!existing) out.set(key, c);
    else out.set(key, { ...c, ...Object.fromEntries(Object.entries(existing).filter(([, v]) => v !== undefined && v !== '')) } as TrialContact);
  };
  for (const c of trial.contacts ?? []) {
    add({ name: c.name, email: c.email, phone: c.phone, role: c.role ?? 'Study contact', organization: trial.sponsor, kind: 'study_contact', nctId: trial.nctId });
  }
  for (const loc of trial.locations ?? []) {
    for (const c of loc.contacts ?? []) {
      const investigator = /investigator/i.test(c.role ?? '');
      add({ name: c.name, email: c.email, phone: c.phone, role: c.role ?? 'Site contact', organization: loc.facility, kind: investigator ? 'investigator' : 'site_contact', city: loc.city, state: loc.state, country: loc.country, nctId: trial.nctId });
    }
  }
  for (const o of trial.officials ?? []) {
    add({ name: o.name, role: o.role ?? 'Investigator', organization: o.affiliation, kind: 'investigator', nctId: trial.nctId });
  }
  return Array.from(out.values());
}

// ---------------------------------------------------------------------------
// Target list
// ---------------------------------------------------------------------------

export interface TargetRow {
  id: string;
  nctId: string;
  title: string;
  status: string;
  phase?: string;
  sponsor?: string;
  sponsorClass?: string;
  substances: string[];
  conditionGroups: string[];
  enrollment?: number;
  enrollmentType?: string;
  startDate?: string;
  primaryCompletionDate?: string;
  states: string[];
  countries: string[];
  opportunity: Opportunity;
  primaryContact?: TrialContact;
  url: string;
}

export interface TargetFilters {
  substance?: string;
  condition?: string;
  state?: string;
  country?: string;
  sponsorClass?: string;
  phase?: string;
  status?: string;
  tier?: string;
  minScore?: number;
  hasEmail?: boolean;
  search?: string;
}

export function buildTargets(trials: ClinicalTrial[], signals: OpportunitySignals, filters: TargetFilters = {}, now = new Date()): TargetRow[] {
  const lc = (v?: string) => (v ?? '').toLowerCase();
  const rows: TargetRow[] = [];
  for (const trial of trials) {
    if (!isOpen(trial) && trial.status !== 'Enrolling by Invitation') continue;
    if (filters.status && lc(trial.status) !== lc(filters.status)) continue;
    if (filters.substance && !trial.substances.some(s => lc(s) === lc(filters.substance))) continue;
    if (filters.sponsorClass && lc(trial.sponsorClass) !== lc(filters.sponsorClass)) continue;
    if (filters.phase && !lc(trial.phase).includes(lc(filters.phase))) continue;
    const groups = classifyConditions(trial);
    if (filters.condition && !groups.includes(lc(filters.condition))) continue;
    const sites = trial.locations ?? [];
    const states = Array.from(new Set(sites.filter(s => isUS(s.country) && s.state).map(s => s.state!)));
    const countries = Array.from(new Set(sites.map(s => s.country).filter(Boolean)));
    if (filters.state && !states.some(s => lc(s) === lc(filters.state) || lc(stateAbbr(s)) === lc(filters.state))) continue;
    if (filters.country && !countries.some(c => lc(c).includes(lc(filters.country)))) continue;
    if (filters.search) {
      const hay = lc(`${trial.title} ${trial.sponsor ?? ''} ${trial.nctId} ${trial.conditions.join(' ')} ${sites.map(s => s.facility ?? '').join(' ')}`);
      if (!filters.search.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w))) continue;
    }
    const opportunity = scoreOpportunity(trial, signals, now);
    if (filters.tier && opportunity.tier !== filters.tier) continue;
    if (filters.minScore !== undefined && opportunity.score < filters.minScore) continue;
    if (filters.hasEmail && !opportunity.metrics.hasEmail) continue;
    const contacts = trialContacts(trial);
    rows.push({
      id: trial.id,
      nctId: trial.nctId,
      title: trial.briefTitle || trial.title,
      status: trial.status,
      phase: trial.phase,
      sponsor: trial.sponsor,
      sponsorClass: trial.sponsorClass,
      substances: trial.substances,
      conditionGroups: groups,
      enrollment: trial.enrollment,
      enrollmentType: trial.enrollmentType,
      startDate: trial.startDate,
      primaryCompletionDate: trial.primaryCompletionDate,
      states,
      countries,
      opportunity,
      primaryContact: contacts.find(c => c.email && c.kind === 'study_contact') ?? contacts.find(c => c.email) ?? contacts[0],
      url: trial.url
    });
  }
  return rows.sort((a, b) => b.opportunity.score - a.opportunity.score || (b.enrollment ?? 0) - (a.enrollment ?? 0));
}

// ---------------------------------------------------------------------------
// Sites and geography
// ---------------------------------------------------------------------------

export interface SiteRow {
  key: string;
  facility: string;
  city?: string;
  state?: string;
  country: string;
  lat?: number;
  lng?: number;
  trialCount: number;
  openTrialCount: number;
  nctIds: string[];
  substances: string[];
  sponsors: string[];
  contactCount: number;
}

/** Every facility running tracked studies, busiest first — the site network */
export function siteDirectory(trials: ClinicalTrial[]): SiteRow[] {
  const sites = new Map<string, SiteRow & { _sub: Set<string>; _sp: Set<string>; _open: Set<string>; _all: Set<string>; _contacts: Set<string> }>();
  for (const trial of trials) {
    const open = new Set(openSites(trial));
    for (const loc of trial.locations ?? []) {
      if (!loc.facility) continue;
      const key = `${loc.facility}|${loc.city ?? ''}|${loc.country}`.toLowerCase();
      let row = sites.get(key);
      if (!row) {
        row = { key, facility: loc.facility, city: loc.city, state: loc.state, country: loc.country, lat: loc.lat, lng: loc.lng, trialCount: 0, openTrialCount: 0, nctIds: [], substances: [], sponsors: [], contactCount: 0, _sub: new Set(), _sp: new Set(), _open: new Set(), _all: new Set(), _contacts: new Set() };
        sites.set(key, row);
      }
      row._all.add(trial.nctId);
      if (open.has(loc)) row._open.add(trial.nctId);
      trial.substances.forEach(s => row!._sub.add(s));
      if (trial.sponsor) row._sp.add(trial.sponsor);
      for (const c of loc.contacts ?? []) row._contacts.add((c.email ?? c.name ?? '').toLowerCase());
    }
  }
  return Array.from(sites.values()).map(({ _sub, _sp, _open, _all, _contacts, ...row }) => ({
    ...row,
    trialCount: _all.size,
    openTrialCount: _open.size,
    nctIds: Array.from(_open.size > 0 ? _open : _all).slice(0, 25),
    substances: Array.from(_sub),
    sponsors: Array.from(_sp).slice(0, 6),
    contactCount: Array.from(_contacts).filter(Boolean).length
  })).sort((a, b) => b.openTrialCount - a.openTrialCount || b.trialCount - a.trialCount);
}

export interface RegionRow {
  region: string;
  abbr?: string;
  openTrials: number;
  openSites: number;
  /** Sum of enrolment targets of open studies with a site here (a ceiling, not a count of seats) */
  enrollmentTarget: number;
  substances: Record<string, number>;
}

function regionSummary(trials: ClinicalTrial[], regionOf: (site: NonNullable<ClinicalTrial['locations']>[number]) => string | undefined): RegionRow[] {
  const regions = new Map<string, RegionRow>();
  for (const trial of trials) {
    const seen = new Set<string>();
    for (const site of openSites(trial)) {
      const region = regionOf(site);
      if (!region) continue;
      let row = regions.get(region);
      if (!row) { row = { region, openTrials: 0, openSites: 0, enrollmentTarget: 0, substances: {} }; regions.set(region, row); }
      row.openSites += 1;
      if (!seen.has(region)) {
        seen.add(region);
        row.openTrials += 1;
        if (trial.enrollmentType !== 'ACTUAL') row.enrollmentTarget += trial.enrollment ?? 0;
        for (const s of trial.substances) row.substances[s] = (row.substances[s] ?? 0) + 1;
      }
    }
  }
  return Array.from(regions.values()).sort((a, b) => b.openTrials - a.openTrials || a.region.localeCompare(b.region));
}

export function byState(trials: ClinicalTrial[]): RegionRow[] {
  return regionSummary(trials, s => (isUS(s.country) ? s.state : undefined)).map(r => ({ ...r, abbr: stateAbbr(r.region) }));
}

export function byCountry(trials: ClinicalTrial[]): RegionRow[] {
  return regionSummary(trials, s => s.country || undefined);
}

export interface RecruitingOverview {
  recruiting: number;
  notYetRecruiting: number;
  openSites: number;
  countries: number;
  usStates: number;
  enrollmentTarget: number;
  bySubstance: Array<{ substance: string; count: number }>;
  byCondition: Array<{ slug: string; label: string; count: number }>;
  byState: Array<{ state: string; abbr?: string; count: number }>;
  byPhase: Array<{ phase: string; count: number }>;
}

export function recruitingOverview(trials: ClinicalTrial[]): RecruitingOverview {
  const open = trials.filter(t => isOpen(t));
  const count = <K extends string>(keys: K[][]) => {
    const m = new Map<K, number>();
    for (const list of keys) for (const k of new Set(list)) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };
  const sub = count(open.map(t => t.substances as string[]));
  const cond = count(open.map(t => classifyConditions(t)));
  const phase = count(open.map(t => [t.phase ?? (t.studyType === 'OBSERVATIONAL' ? 'Observational' : 'Not applicable')]));
  const states = byState(open);
  const countries = byCountry(open);
  return {
    recruiting: open.filter(t => t.status === 'Recruiting').length,
    notYetRecruiting: open.filter(t => t.status === 'Not Yet Recruiting').length,
    openSites: open.reduce((n, t) => n + openSites(t).length, 0),
    countries: countries.length,
    usStates: states.length,
    enrollmentTarget: open.reduce((n, t) => n + (t.enrollmentType === 'ACTUAL' ? 0 : t.enrollment ?? 0), 0),
    bySubstance: Array.from(sub, ([substance, n]) => ({ substance, count: n })).sort((a, b) => b.count - a.count),
    byCondition: CONDITION_GROUPS.map(g => ({ slug: g.slug, label: g.label, count: cond.get(g.slug) ?? 0 })).filter(c => c.count > 0).sort((a, b) => b.count - a.count),
    byState: states.map(s => ({ state: s.region, abbr: s.abbr, count: s.openTrials })),
    byPhase: Array.from(phase, ([p, n]) => ({ phase: p, count: n })).sort((a, b) => b.count - a.count)
  };
}

// ---------------------------------------------------------------------------
// Audience brief — who to reach for one study, and where
// ---------------------------------------------------------------------------

export interface AudienceBrief {
  nctId: string;
  headline: string;
  audience: { ages: string; sex: string; healthyVolunteers?: boolean; conditions: string[]; conditionGroups: string[] };
  /** One per distinct open-site city — paste into an ad platform's location targeting */
  geoTargets: Array<{ city?: string; state?: string; zip?: string; country: string; lat?: number; lng?: number; radiusMiles: number; facility?: string }>;
  keywords: string[];
  negativeKeywords: string[];
  keyExclusions: string[];
  channels: string[];
  messaging: string[];
  landingPath: string;
  compliance: string;
}

export function audienceBrief(trial: ClinicalTrial): AudienceBrief {
  const groups = classifyConditions(trial);
  const labels = groups.map(g => CONDITION_GROUPS.find(x => x.slug === g)!.label);
  const sites = openSites(trial);
  const seen = new Set<string>();
  const geoTargets = sites.filter(s => {
    const key = `${s.city}|${s.state}|${s.country}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(s => ({ city: s.city, state: s.state, zip: s.zip, country: s.country, lat: s.lat, lng: s.lng, radiusMiles: 50, facility: s.facility }));

  const conditionWords = Array.from(new Set([...trial.conditions.map(c => c.toLowerCase()), ...labels.map(l => l.toLowerCase())])).slice(0, 8);
  const substances = trial.substances.filter(s => s !== 'Other').map(s => s.toLowerCase());
  const keywords = Array.from(new Set([
    ...conditionWords.flatMap(c => [`${c} clinical trial`, `${c} study near me`, `${c} research study`]),
    ...substances.flatMap(s => [`${s} clinical trial`, `${s} study`, ...conditionWords.slice(0, 3).map(c => `${s} ${c} trial`)]),
    ...geoTargets.slice(0, 5).filter(g => g.city).flatMap(g => conditionWords.slice(0, 2).map(c => `${c} study ${g.city!.toLowerCase()}`))
  ])).slice(0, 40);

  const criteria = parseCriteria(trial.eligibilityCriteria);
  const place = geoTargets.length === 1 ? ` in ${[geoTargets[0].city, geoTargets[0].state].filter(Boolean).join(', ')}` : geoTargets.length > 1 ? ` at ${geoTargets.length} sites` : '';
  const who = `${trial.eligibility?.sex && trial.eligibility.sex !== 'ALL' ? `${trial.eligibility.sex === 'FEMALE' ? 'Women' : 'Men'}` : 'Adults'} ${ageRangeLabel(trial) === 'Any age' ? '' : `aged ${ageRangeLabel(trial)} `}`.replace(/\s+/g, ' ').trim();
  const about = labels[0]?.toLowerCase() ?? trial.conditions[0]?.toLowerCase() ?? 'this condition';
  const healthy = trial.eligibility?.healthyVolunteers === true;

  return {
    nctId: trial.nctId,
    headline: trial.briefTitle || trial.title,
    audience: {
      ages: ageRangeLabel(trial),
      sex: (trial.eligibility?.sex ?? 'ALL').toUpperCase(),
      healthyVolunteers: trial.eligibility?.healthyVolunteers,
      conditions: trial.conditions.slice(0, 10),
      conditionGroups: labels
    },
    geoTargets,
    keywords,
    negativeKeywords: ['buy', 'for sale', 'dosage', 'recreational', 'legal status', 'paid survey', 'jobs'],
    keyExclusions: criteria.exclusion.slice(0, 6),
    channels: [
      healthy ? 'University and community research-volunteer registries' : `Patient communities and advocacy groups for ${about}`,
      'Search ads on the study and condition keywords, geo-fenced to the site radii',
      'Referring clinicians and clinics within the site radii (see the Care directory for nearby providers)',
      'Neuly trial-match registry: members who asked to be told about matching studies',
      'A Neuly spotlight on the homepage, the matching substance and condition pages, and the weekly digest'
    ],
    messaging: [
      `Now enrolling${place}: a ${trial.phase ? `${trial.phase} ` : ''}research study of ${substances[0] ?? 'an investigational treatment'} for ${about}.`,
      `${who}${healthy ? '' : ` living with ${about}`} may be eligible to take part.`,
      'See if you may qualify — it takes two minutes and there is no obligation.'
    ],
    landingPath: `/trials/${trial.nctId}?utm_source=outreach&utm_medium=referral&utm_campaign=${trial.nctId.toLowerCase()}`,
    compliance: 'Draft copy only. Recruitment materials shown to prospective participants must be approved by the study\'s IRB/ethics committee before use, must not promise benefit or emphasise payment, and should link to the registry record.'
  };
}
