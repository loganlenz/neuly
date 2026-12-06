import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ClinicalTrial, ChangeEvent } from '../models/types.js';
import { haversineMiles, normalizeState, stateAbbr, isUS, ZipIndex, resolveLocation } from './geo.js';
import { parseCriteria, ageEligible, sexEligible, ageRangeLabel, classifyConditions, matchCondition, conditionGroup } from './eligibility.js';
import { isOpen, openSites, matchTrials, nearestOpenSite, toTrialCard, profileFromInput } from './matching.js';
import { scoreOpportunity, trialContacts, buildTargets, siteDirectory, byState, recruitingOverview, audienceBrief } from './targeting.js';
import { pickSpotlights } from './spotlights.js';
import { renderMatchEmail } from './notify.js';
import { sanitizePrescreen } from '../marketplace/marketplace.js';
import { buildDigest } from '../newsletter/digest.js';
import { buildFrontend } from '../web/frontend.js';
import { parseAgeYears } from '../crawlers/ClinicalTrialsCrawler.js';

const NOW = new Date('2026-06-01T00:00:00Z');
const DENVER = { lat: 39.74, lng: -104.99 };
const NYC = { lat: 40.71, lng: -74.0 };

let seq = 0;
function trial(over: Partial<ClinicalTrial> = {}): ClinicalTrial {
  seq += 1;
  const nctId = over.nctId ?? `NCT${String(10000000 + seq)}`;
  return {
    id: `ct_${nctId}`, nctId, title: 'Psilocybin for Major Depressive Disorder', status: 'Recruiting', phase: 'Phase 2',
    studyType: 'INTERVENTIONAL', conditions: ['Major Depressive Disorder'], interventions: [{ type: 'DRUG', name: 'Psilocybin' }],
    substances: ['Psilocybin'], sponsor: 'Acme Therapeutics', sponsorClass: 'INDUSTRY', enrollment: 200, enrollmentType: 'ESTIMATED',
    eligibility: { minAgeYears: 18, maxAgeYears: 65, minAge: '18 Years', maxAge: '65 Years', sex: 'ALL', healthyVolunteers: false },
    eligibilityCriteria: 'Inclusion Criteria:\n\n* Diagnosis of MDD\n* Able to attend visits\n\nExclusion Criteria:\n\n* History of psychosis\n* Pregnant or nursing',
    briefSummary: 'A randomized study of psilocybin-assisted therapy in adults with major depressive disorder who have not responded to treatment.',
    startDate: '2025-01-15', primaryCompletionDate: '2026-10-01', lastUpdated: '2026-05-20T00:00:00Z',
    locations: [
      { facility: 'Denver Research Center', city: 'Denver', state: 'Colorado', zip: '80202', country: 'United States', status: 'RECRUITING', ...DENVER,
        contacts: [{ name: 'Dana Coordinator', role: 'Contact', email: 'dana@site.example', phone: '555-0100' }] },
      { facility: 'Closed Site', city: 'Boston', state: 'Massachusetts', zip: '02114', country: 'United States', status: 'COMPLETED', lat: 42.36, lng: -71.07 }
    ],
    contacts: [{ name: 'Study Team', role: 'Contact', email: 'study@acme.example' }],
    officials: [{ name: 'Dr. Pat Lead', role: 'Principal Investigator', affiliation: 'Acme Therapeutics' }],
    url: `https://clinicaltrials.gov/study/${nctId}`, source: 'clinicaltrials.gov',
    ...over
  } as ClinicalTrial;
}

describe('geo', () => {
  it('measures distance and normalises states', () => {
    expect(Math.round(haversineMiles(DENVER, NYC))).toBeGreaterThan(1600);
    expect(Math.round(haversineMiles(DENVER, NYC))).toBeLessThan(1650);
    expect(normalizeState('co')).toBe('Colorado');
    expect(normalizeState('colorado')).toBe('Colorado');
    expect(normalizeState('Ontario')).toBeUndefined();
    expect(stateAbbr('Colorado')).toBe('CO');
    expect(isUS('United States')).toBe(true);
    expect(isUS('Canada')).toBe(false);
  });

  it('learns ZIP coordinates from trial sites and falls back to the 3-digit area', () => {
    const index = new ZipIndex([trial()]);
    expect(index.lookup('80202')).toMatchObject({ precision: 'zip', lat: DENVER.lat });
    expect(index.lookup('80299')).toMatchObject({ precision: 'zip3' });
    expect(index.lookup('99999')).toBeUndefined();
    expect(index.lookup('abc')).toBeUndefined();
    expect(resolveLocation({ zip: '80202' }, index)?.precision).toBe('zip');
    expect(resolveLocation({ state: 'CO' }, index)?.precision).toBe('state');
    expect(resolveLocation({ lat: 1, lng: 2, zip: '80202' }, index)?.precision).toBe('point');
    expect(resolveLocation({ lat: 999, lng: 2 }, index)).toBeUndefined();
  });
});

describe('eligibility', () => {
  it('splits criteria into inclusion and exclusion bullets', () => {
    const parsed = parseCriteria(trial().eligibilityCriteria);
    expect(parsed.inclusion).toEqual(['Diagnosis of MDD', 'Able to attend visits']);
    expect(parsed.exclusion).toEqual(['History of psychosis', 'Pregnant or nursing']);
    expect(parseCriteria(undefined)).toEqual({ inclusion: [], exclusion: [] });
  });

  it('applies age and sex limits, and passes when the visitor gave none', () => {
    const t = trial({ eligibility: { minAgeYears: 18, maxAgeYears: 65, sex: 'FEMALE' } });
    expect(ageEligible(t, 17)).toBe(false);
    expect(ageEligible(t, 18)).toBe(true);
    expect(ageEligible(t, 66)).toBe(false);
    expect(ageEligible(t, undefined)).toBe(true);
    expect(sexEligible(t, 'male')).toBe(false);
    expect(sexEligible(t, 'female')).toBe(true);
    expect(sexEligible(t, undefined)).toBe(true);
    expect(ageRangeLabel(t)).toBe('18–65');
    expect(ageRangeLabel(trial({ eligibility: { minAgeYears: 21 } }))).toBe('21+');
  });

  it('reads registry ages in any unit', () => {
    expect(parseAgeYears('18 Years')).toBe(18);
    expect(parseAgeYears('6 Months')).toBe(0.5);
    expect(parseAgeYears('N/A')).toBeUndefined();
  });

  it('groups conditions the way people search for them', () => {
    expect(classifyConditions(trial())).toContain('depression');
    expect(classifyConditions(trial({ title: 'MDMA-assisted therapy', conditions: ['Posttraumatic Stress Disorder'] }))).toContain('ptsd');
    expect(matchCondition(trial(), 'depression')).toBe('Depression');
    expect(matchCondition(trial(), 'ptsd')).toBeNull();
    expect(matchCondition(trial({ conditions: ['Cluster Headache'], title: 'LSD for cluster headache' }), 'cluster headaches')).toBeTruthy();
    expect(conditionGroup('PTSD')?.label).toBe('PTSD');
  });
});

describe('matching', () => {
  it('knows which studies and sites are open', () => {
    expect(isOpen(trial())).toBe(true);
    expect(isOpen(trial({ status: 'Completed' }))).toBe(false);
    expect(isOpen(trial({ status: 'Not Yet Recruiting' }), false)).toBe(false);
    expect(openSites(trial()).map(s => s.city)).toEqual(['Denver']);
    expect(openSites(trial({ status: 'Completed' }))).toEqual([]);
  });

  it('filters on age, sex, healthy-volunteer status and distance', () => {
    const t = trial();
    expect(matchTrials([t], {})).toHaveLength(1);
    expect(matchTrials([t], { age: 70 })).toHaveLength(0);
    expect(matchTrials([t], { healthy: true })).toHaveLength(0);
    expect(matchTrials([t], { location: NYC, radiusMiles: 100 })).toHaveLength(0);
    const near = matchTrials([t], { location: DENVER, radiusMiles: 50, conditions: ['depression'] });
    expect(near).toHaveLength(1);
    expect(near[0].nearestSite?.city).toBe('Denver');
    expect(near[0].nearestSite?.distanceMiles).toBeLessThan(1);
    expect(near[0].reasons.join(' ')).toMatch(/Depression/);
    expect(matchTrials([trial({ status: 'Completed' })], {})).toHaveLength(0);
  });

  it('ranks studies for the stated condition above the rest', () => {
    const dep = trial();
    const ptsd = trial({ title: 'MDMA for PTSD', conditions: ['PTSD'], substances: ['MDMA'] });
    const ranked = matchTrials([ptsd, dep], { conditions: ['ptsd'] });
    expect(ranked[0].trial.nctId).toBe(ptsd.nctId);
  });

  it('never measures distance to a closed site', () => {
    const boston = { lat: 42.36, lng: -71.07 };
    expect(nearestOpenSite(trial(), boston)?.city).toBe('Denver');
  });

  it('builds a contact-free public card', () => {
    const card = toTrialCard(trial());
    expect(card.openSiteCount).toBe(1);
    expect(card.siteCount).toBe(2);
    expect(card.places).toEqual(['Denver, Colorado']);
    expect(JSON.stringify(card)).not.toContain('example');
  });

  it('parses untrusted profile input', () => {
    const p = profileFromInput({ age: '34', sex: 'female', conditions: 'depression, ptsd', healthy: 'true', radius: 'x' });
    expect(p.age).toBe(34);
    expect(p.sex).toBe('female');
    expect(p.conditions).toEqual(['depression', 'ptsd']);
    expect(profileFromInput({ age: 'abc', sex: 'robot' })).toMatchObject({ age: undefined, sex: undefined });
  });
});

describe('targeting', () => {
  it('scores a big, late, industry study hotter than a small academic one with time', () => {
    const urgent = scoreOpportunity(trial({ enrollment: 600, phase: 'Phase 3', primaryCompletionDate: '2026-08-01', startDate: '2023-01-01' }), {}, NOW);
    const relaxed = scoreOpportunity(trial({ enrollment: 20, phase: 'Phase 1', sponsorClass: 'OTHER', primaryCompletionDate: '2029-01-01', startDate: '2026-04-01' }), {}, NOW);
    expect(urgent.score).toBeGreaterThan(relaxed.score);
    expect(urgent.tier).toBe('hot');
    expect(urgent.signals.length).toBeGreaterThan(0);
    expect(urgent.metrics.openSites).toBe(1);
    expect(urgent.metrics.hasEmail).toBe(true);
    expect(urgent.score).toBeLessThanOrEqual(100);
  });

  it('raises the score when the timeline slipped', () => {
    const t = trial();
    const base = scoreOpportunity(t, {}, NOW).score;
    expect(scoreOpportunity(t, { slipped: new Set([t.id]) }, NOW).score).toBeGreaterThan(base);
  });

  it('extracts and de-duplicates every contact on the record', () => {
    const contacts = trialContacts(trial());
    expect(contacts.map(c => c.kind).sort()).toEqual(['investigator', 'site_contact', 'study_contact']);
    expect(contacts.find(c => c.kind === 'site_contact')).toMatchObject({ email: 'dana@site.example', city: 'Denver', organization: 'Denver Research Center' });
    const dup = trial({ contacts: [{ name: 'A', email: 'Same@x.example' }, { name: 'B', email: 'same@x.example' }], locations: [], officials: [] });
    expect(trialContacts(dup)).toHaveLength(1);
  });

  it('builds a filtered, ranked target list of open studies only', () => {
    const trials = [trial(), trial({ status: 'Completed' }), trial({ substances: ['MDMA'], conditions: ['PTSD'], title: 'MDMA for PTSD' })];
    const all = buildTargets(trials, {}, {}, NOW);
    expect(all).toHaveLength(2);
    expect(all[0].opportunity.score).toBeGreaterThanOrEqual(all[1].opportunity.score);
    expect(buildTargets(trials, {}, { substance: 'MDMA' }, NOW)).toHaveLength(1);
    expect(buildTargets(trials, {}, { condition: 'ptsd' }, NOW)).toHaveLength(1);
    expect(buildTargets(trials, {}, { state: 'CO' }, NOW)).toHaveLength(2);
    expect(buildTargets(trials, {}, { search: 'acme' }, NOW)).toHaveLength(2);
    expect(buildTargets(trials, {}, { search: 'nobody' }, NOW)).toHaveLength(0);
  });

  it('rolls sites up across studies', () => {
    const shared = { facility: 'Denver Research Center', city: 'Denver', state: 'Colorado', country: 'United States', status: 'RECRUITING' };
    const sites = siteDirectory([trial({ locations: [shared] }), trial({ locations: [shared], substances: ['MDMA'] })]);
    expect(sites).toHaveLength(1);
    expect(sites[0]).toMatchObject({ trialCount: 2, openTrialCount: 2 });
    expect(sites[0].substances.sort()).toEqual(['MDMA', 'Psilocybin']);
  });

  it('summarises geography and the overall picture', () => {
    const trials = [trial(), trial({ status: 'Not Yet Recruiting' }), trial({ status: 'Completed' })];
    const states = byState(trials);
    expect(states).toHaveLength(1);
    expect(states[0]).toMatchObject({ region: 'Colorado', openTrials: 2, openSites: 2 });
    const o = recruitingOverview(trials);
    expect(o).toMatchObject({ recruiting: 1, notYetRecruiting: 1, openSites: 2, usStates: 1, countries: 1 });
    expect(o.bySubstance[0]).toEqual({ substance: 'Psilocybin', count: 2 });
    expect(o.byCondition.find(c => c.slug === 'depression')?.count).toBe(2);
  });

  it('writes an audience brief from the record', () => {
    const brief = audienceBrief(trial());
    expect(brief.audience).toMatchObject({ ages: '18–65', healthyVolunteers: false });
    expect(brief.geoTargets).toHaveLength(1);
    expect(brief.geoTargets[0]).toMatchObject({ city: 'Denver', radiusMiles: 50 });
    expect(brief.keywords.join(' ')).toMatch(/psilocybin/i);
    expect(brief.keyExclusions).toContain('History of psychosis');
    expect(brief.compliance).toMatch(/IRB/);
    expect(brief.landingPath).toContain(brief.nctId);
  });
});

describe('spotlights', () => {
  it('puts featured studies first and skips closed ones', () => {
    const a = trial(); const b = trial({ phase: 'Phase 3' }); const closed = trial({ status: 'Completed' });
    const picks = pickSpotlights([a, b, closed], [{ nctId: a.nctId, headline: 'Join us', sponsored: true }, { nctId: closed.nctId }], {}, NOW);
    expect(picks.map(p => p.nctId)).toEqual([a.nctId, b.nctId]);
    expect(picks[0].spotlight).toMatchObject({ featured: true, sponsored: true, headline: 'Join us' });
    expect(picks[1].spotlight.featured).toBe(false);
  });

  it('caps each substance at two and honours surface filters', () => {
    const many = [trial(), trial(), trial(), trial({ substances: ['MDMA'], conditions: ['PTSD'], title: 'MDMA for PTSD' })];
    const picks = pickSpotlights(many, [], { limit: 3 }, NOW);
    expect(picks.filter(p => p.substances.includes('Psilocybin'))).toHaveLength(2);
    expect(picks.filter(p => p.substances.includes('MDMA'))).toHaveLength(1);
    // Once every substance has had its share, the strip is still filled
    expect(pickSpotlights(many, [], { limit: 4 }, NOW)).toHaveLength(4);
    expect(pickSpotlights(many, [], { substance: 'mdma' }, NOW)).toHaveLength(1);
    expect(pickSpotlights(many, [], { condition: 'ptsd' }, NOW)).toHaveLength(1);
    expect(pickSpotlights(many, [], { state: 'NY' }, NOW)).toHaveLength(0);
  });
});

describe('outbound content', () => {
  it('renders the trial-match email without contact details', () => {
    const { subject, html } = renderMatchEmail(matchTrials([trial()], { conditions: ['depression'] }));
    expect(subject).toContain('Psilocybin for Major Depressive Disorder');
    expect(html).toContain('Psilocybin for Major Depressive Disorder');
    expect(html).not.toContain('dana@site.example');
  });

  it('adds a Now Recruiting section to the weekly digest', () => {
    const picks = pickSpotlights([trial()], [], {}, NOW);
    const event = { id: 'e1', entityType: 'clinical_trials', entityId: 'x', changeType: 'added', summary: 'New trial', detectedAt: NOW.toISOString() } as unknown as ChangeEvent;
    const digest = buildDigest([event], [], NOW, picks);
    expect(digest.markdown).toContain('## Now Recruiting');
    expect(digest.html).toMatch(/<a href="https?:\/\/[^"]+\/trials\/NCT\d+">/);
    expect(buildDigest([event], [], NOW).markdown).not.toContain('Now Recruiting');
  });

  it('keeps only known pre-screen answers', () => {
    expect(sanitizePrescreen({ age: 34, sex: ' female ', conditions: ['a', 'b'], evil: '<script>', healthy: false }))
      .toEqual({ age: 34, sex: 'female', conditions: 'a, b', healthy: false });
    expect(sanitizePrescreen('x')).toBeUndefined();
    expect(sanitizePrescreen({ other: 1 })).toBeUndefined();
  });
});

describe('frontend build', () => {
  it('compiles the JSX sources into one fingerprinted bundle', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'neuly-web-'));
    mkdirSync(join(dir, 'src')); mkdirSync(join(dir, 'vendor'));
    writeFileSync(join(dir, 'index.html'), '<html><body><div id="root"></div><script defer src="%APP_JS%"></script></body></html>');
    writeFileSync(join(dir, 'src', '10-b.jsx'), 'const B = () => <A label="b" />; window.B = B;');
    writeFileSync(join(dir, 'src', '00-a.jsx'), 'const A = ({ label }) => <p>{label}</p>;');
    writeFileSync(join(dir, 'vendor', 'lib.js'), '// vendor');
    const built = await buildFrontend({ srcDir: dir, outDir: join(dir, 'dist') });
    const html = readFileSync(built.index, 'utf8');
    const asset = html.match(/src="(\/assets\/app\.[a-f0-9]+\.js)"/);
    expect(asset).not.toBeNull();
    const js = readFileSync(join(built.dir, asset![1]), 'utf8');
    expect(js).toContain('createElement');
    expect(js).not.toContain('<p>');
    expect(existsSync(join(built.dir, 'vendor', 'lib.js'))).toBe(true);
  });
});
