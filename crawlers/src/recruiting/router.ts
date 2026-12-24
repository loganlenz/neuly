import { Router, Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { getAppDb, appDbAvailable } from '../db/appDb.js';
import { AuthedRequest, requireUser, requireAdmin, audit } from '../auth/auth.js';
import { StorageBackend } from '../utils/storageBackend.js';
import { ClinicalTrial, CrawledData } from '../models/types.js';
import { toCsv } from '../web/gating.js';
import { logger } from '../utils/logger.js';
import { recruitingWebhook } from '../notify/webhook.js';
import { ZipIndex, resolveLocation, haversineMiles, isUS, US_STATES } from './geo.js';
import { CONDITION_GROUPS, parseCriteria } from './eligibility.js';
import { matchTrials, profileFromInput, toTrialCard, openSites, MatchProfile, isOpen } from './matching.js';
import {
  buildTargets, signalsFromChanges, scoreOpportunity, trialContacts, siteDirectory, byState, byCountry,
  recruitingOverview, audienceBrief, OpportunitySignals, TrialContact, RecruitingOverview
} from './targeting.js';
import { pickSpotlights, FeaturedSpotlight } from './spotlights.js';

export const CONTACT_STAGES = ['new', 'researching', 'contacted', 'replied', 'meeting', 'proposal', 'partner', 'not_interested'] as const;
export const PARTICIPANT_STAGES = ['new', 'contacted', 'prescreened', 'referred', 'enrolled', 'not_eligible', 'withdrawn'] as const;
const CONTACT_KINDS = ['study_contact', 'site_contact', 'investigator', 'sponsor', 'other'] as const;
const ACTIVITY_TYPES = ['note', 'email', 'call', 'meeting'] as const;

const clean = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const cleanList = (v: unknown, maxItems: number, maxLen: number): string[] =>
  (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []).map(x => String(x).trim().slice(0, maxLen)).filter(Boolean).slice(0, maxItems);

const requireDb = (_req: Request, res: Response, next: NextFunction) => {
  if (!appDbAvailable()) {
    res.status(503).json({ error: 'This feature requires the Postgres backend (set DATABASE_URL)' });
    return;
  }
  next();
};

/** Async handlers: route rejections to Express instead of crashing the process */
const wrap = (fn: (req: AuthedRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req as AuthedRequest, res).catch(next); };

// ---------------------------------------------------------------------------
// Derived data, rebuilt at most once a minute
// ---------------------------------------------------------------------------

interface Snapshot {
  at: number;
  trials: ClinicalTrial[];
  byNct: Map<string, ClinicalTrial>;
  zipIndex: ZipIndex;
  overview: RecruitingOverview;
  signals: Required<OpportunitySignals>;
}

export class RecruitingData {
  private snapshot: Snapshot | null = null;
  private pending: Promise<Snapshot> | null = null;

  constructor(private storage: StorageBackend, private ttlMs = 60_000) {}

  invalidate(): void { this.snapshot = null; }

  async get(): Promise<Snapshot> {
    if (this.snapshot && Date.now() - this.snapshot.at < this.ttlMs) return this.snapshot;
    if (!this.pending) {
      this.pending = this.build().then(s => { this.snapshot = s; return s; }).finally(() => { this.pending = null; });
    }
    // An expired snapshot is still good enough while the next one is built
    if (this.snapshot && Date.now() - this.snapshot.at < 10 * 60_000) {
      this.pending.catch(error => logger.warn(`[recruiting] rebuild failed: ${error instanceof Error ? error.message : error}`));
      return this.snapshot;
    }
    return this.pending;
  }

  private async build(): Promise<Snapshot> {
    const trials = await this.storage.load<ClinicalTrial>('clinical_trials');
    const since = new Date(Date.now() - 180 * 86400000).toISOString();
    const changes = await this.storage.loadChangeEvents({ entityType: 'clinical_trials', since, limit: 5000 }).catch(() => []);
    return {
      at: Date.now(),
      trials,
      byNct: new Map(trials.map(t => [t.nctId.toUpperCase(), t])),
      zipIndex: new ZipIndex(trials),
      overview: recruitingOverview(trials),
      signals: signalsFromChanges(changes)
    };
  }
}

export async function featuredSpotlights(): Promise<FeaturedSpotlight[]> {
  if (!appDbAvailable()) return [];
  try {
    const result = await getAppDb().query(
      `SELECT nct_id, headline, blurb, sponsored, priority FROM trial_spotlights
       WHERE starts_at <= now() AND (ends_at IS NULL OR ends_at > now())`
    );
    return result.rows.map(r => ({ nctId: r.nct_id, headline: r.headline, blurb: r.blurb, sponsored: r.sponsored, priority: r.priority }));
  } catch (error) {
    logger.warn(`[recruiting] spotlight lookup failed: ${error instanceof Error ? error.message : error}`);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Trial-match profiles
// ---------------------------------------------------------------------------

interface StoredProfile {
  birthYear?: number;
  sex?: string;
  healthy?: boolean;
  conditions?: string[];
  substances?: string[];
  zip?: string;
  state?: string;
  lat?: number;
  lng?: number;
  locationLabel?: string;
  radiusMiles?: number;
}

/** Stored profile → matcher input (age is derived so it stays current) */
export function storedToMatchProfile(stored: StoredProfile, now = new Date()): MatchProfile {
  return {
    age: stored.birthYear ? now.getUTCFullYear() - stored.birthYear : undefined,
    sex: stored.sex === 'female' || stored.sex === 'male' || stored.sex === 'other' ? stored.sex : undefined,
    healthy: stored.healthy,
    conditions: stored.conditions,
    substances: stored.substances,
    location: typeof stored.lat === 'number' && typeof stored.lng === 'number' ? { lat: stored.lat, lng: stored.lng } : undefined,
    radiusMiles: stored.radiusMiles,
    state: stored.state
  };
}

function profileView(row: { profile: StoredProfile; notify: boolean; share_with_recruiters: boolean; updated_at: Date }) {
  const p = row.profile;
  return {
    age: p.birthYear ? new Date().getUTCFullYear() - p.birthYear : null,
    sex: p.sex ?? null,
    healthy: p.healthy ?? null,
    conditions: p.conditions ?? [],
    substances: p.substances ?? [],
    zip: p.zip ?? null,
    state: p.state ?? null,
    locationLabel: p.locationLabel ?? null,
    radiusMiles: p.radiusMiles ?? null,
    notify: row.notify,
    shareWithRecruiters: row.share_with_recruiters,
    updatedAt: row.updated_at
  };
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const ANON_MATCH_LIMIT = Number(process.env.ANON_MATCH_LIMIT ?? 8);

export function recruitingRouter(storage: StorageBackend, data = new RecruitingData(storage)): Router {
  const router = Router();

  const locate = (snapshot: Snapshot, input: Record<string, unknown>) => {
    const num = (v: unknown) => (v === undefined || v === '' || v === null ? undefined : Number(v));
    return resolveLocation({ lat: num(input.lat), lng: num(input.lng), zip: typeof input.zip === 'string' ? input.zip : undefined, state: typeof input.state === 'string' ? input.state : undefined }, snapshot.zipIndex);
  };

  // ---- Public ------------------------------------------------------------

  router.get('/overview', wrap(async (_req, res) => {
    const s = await data.get();
    res.json({
      ...s.overview,
      conditions: CONDITION_GROUPS.map(g => ({ slug: g.slug, label: g.label, count: s.overview.byCondition.find(c => c.slug === g.slug)?.count ?? 0 })),
      states: US_STATES.map(([abbr, name]) => ({ abbr, name })),
      source: 'ClinicalTrials.gov',
      updatedAt: new Date(s.at).toISOString()
    });
  }));

  router.get('/spotlights', wrap(async (req, res) => {
    const s = await data.get();
    const q = req.query as Record<string, string>;
    const spotlights = pickSpotlights(s.trials, await featuredSpotlights(), {
      substance: q.substance, condition: q.condition, state: q.state, sponsor: q.sponsor, limit: q.limit ? parseInt(q.limit) : undefined
    });
    res.json({ data: spotlights, total: spotlights.length });
  }));

  /**
   * The trial finder. Query: age, sex, healthy, conditions, substances,
   * zip | lat+lng | state, radius (miles), limit. Nothing is stored.
   */
  const handleMatch = wrap(async (req, res) => {
    const s = await data.get();
    const input = { ...(req.query as Record<string, unknown>), ...(req.body && typeof req.body === 'object' ? req.body : {}) };
    const profile = profileFromInput(input);
    const location = locate(s, input);
    const wantedPlace = Boolean(input.zip || input.lat || input.state);
    if (location && location.precision !== 'state') profile.location = location;
    else if (location) profile.state = location.label;
    if (profile.location && !profile.radiusMiles) profile.radiusMiles = 100;
    const all = matchTrials(s.trials, profile);
    const cap = req.user ? 100 : ANON_MATCH_LIMIT;
    const limit = Math.min(Math.max(parseInt(String(input.limit ?? '')) || cap, 1), cap);
    res.json({
      data: all.slice(0, limit),
      total: all.length,
      limited: all.length > limit && !req.user,
      location: location ? { label: location.label, precision: location.precision } : null,
      locationUnresolved: wantedPlace && !location,
      radiusMiles: profile.location ? profile.radiusMiles : null,
      disclaimer: 'A pre-screen from registry data, not a determination of eligibility. Only the study team can confirm whether you qualify.'
    });
  });
  router.get('/match', handleMatch);
  router.post('/match', handleMatch);

  /** Participant-facing study detail: plain-language eligibility and sites; contacts need an account */
  router.get('/trials/:nctId', wrap(async (req, res) => {
    const s = await data.get();
    const trial = s.byNct.get(req.params.nctId.toUpperCase()) ?? s.trials.find(t => t.id === req.params.nctId);
    if (!trial) return res.status(404).json({ error: 'Study not found' });
    const from = locate(s, req.query as Record<string, unknown>);
    const open = new Set(openSites(trial));
    const sites = (trial.locations ?? []).map(l => ({
      facility: l.facility, city: l.city, state: l.state, zip: l.zip, country: l.country,
      status: l.status ?? null,
      open: open.has(l),
      distanceMiles: from && l.lat !== undefined && l.lng !== undefined ? Math.round(haversineMiles(from, { lat: l.lat, lng: l.lng })) : null,
      contacts: req.user ? (l.contacts ?? []) : undefined
    })).sort((a, b) => Number(b.open) - Number(a.open) || (a.distanceMiles ?? 1e9) - (b.distanceMiles ?? 1e9));
    res.json({
      ...toTrialCard(trial),
      officialTitle: trial.officialTitle,
      description: trial.briefSummary,
      interventions: trial.interventions.map(i => ({ type: i.type, name: i.name })),
      primaryOutcomes: trial.primaryOutcomes ?? [],
      design: { allocation: trial.allocation, masking: trial.masking, primaryPurpose: trial.primaryPurpose, studyType: trial.studyType },
      eligibility: { ...(trial.eligibility ?? {}), criteria: parseCriteria(trial.eligibilityCriteria) },
      sites,
      contacts: req.user ? (trial.contacts ?? []) : undefined,
      investigators: trial.officials ?? [],
      contactsLocked: !req.user,
      isOpen: isOpen(trial)
    });
  }));

  // ---- The member's trial-match profile ----------------------------------

  router.get('/profile', requireDb, requireUser, wrap(async (req, res) => {
    const result = await getAppDb().query('SELECT profile, notify, share_with_recruiters, updated_at FROM trial_match_profiles WHERE user_id = $1', [req.user!.id]);
    res.json({ profile: result.rows[0] ? profileView(result.rows[0]) : null });
  }));

  router.put('/profile', requireDb, requireUser, wrap(async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (body.consent !== true) return res.status(400).json({ error: 'Consent is required to save a trial-match profile' });
    const s = await data.get();
    const parsed = profileFromInput(body);
    const location = locate(s, body);
    const stored: StoredProfile = {
      birthYear: parsed.age !== undefined ? new Date().getUTCFullYear() - Math.round(parsed.age) : undefined,
      sex: parsed.sex,
      healthy: parsed.healthy,
      conditions: parsed.conditions,
      substances: parsed.substances,
      zip: clean(body.zip, 10)?.slice(0, 5) ?? undefined,
      state: location?.precision === 'state' ? location.label : parsed.state,
      // Coordinates are rounded to ~1 km: enough for distance, not an address
      lat: location && location.precision !== 'state' ? Math.round(location.lat * 100) / 100 : undefined,
      lng: location && location.precision !== 'state' ? Math.round(location.lng * 100) / 100 : undefined,
      locationLabel: location?.label,
      radiusMiles: parsed.radiusMiles ?? (location && location.precision !== 'state' ? 100 : undefined)
    };
    const notify = body.notify !== false;
    const share = body.shareWithRecruiters === true;
    const result = await getAppDb().query(
      `INSERT INTO trial_match_profiles (user_id, profile, notify, share_with_recruiters)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE SET profile = excluded.profile, notify = excluded.notify,
         share_with_recruiters = excluded.share_with_recruiters, consent_at = now(), updated_at = now()
       RETURNING profile, notify, share_with_recruiters, updated_at, (xmax = 0) AS inserted`,
      [req.user!.id, JSON.stringify(stored), notify, share]
    );
    await audit(req.user!.id, 'trial_profile.saved', req.user!.id, { notify, share });
    if (result.rows[0].inserted && share) {
      void recruitingWebhook('trial_match.registered', {
        user: { id: req.user!.id, email: req.user!.email, name: req.user!.name ?? null },
        profile: { conditions: stored.conditions ?? [], substances: stored.substances ?? [], state: stored.state ?? null, zip: stored.zip ?? null }
      });
    }
    res.json({ profile: profileView(result.rows[0]), locationUnresolved: Boolean(body.zip || body.state) && !location });
  }));

  router.delete('/profile', requireDb, requireUser, wrap(async (req, res) => {
    await getAppDb().query('DELETE FROM trial_match_profiles WHERE user_id = $1', [req.user!.id]);
    await audit(req.user!.id, 'trial_profile.deleted', req.user!.id);
    res.json({ ok: true });
  }));

  router.get('/profile/matches', requireDb, requireUser, wrap(async (req, res) => {
    const result = await getAppDb().query('SELECT profile FROM trial_match_profiles WHERE user_id = $1', [req.user!.id]);
    if (!result.rows[0]) return res.json({ data: [], total: 0, hasProfile: false });
    const s = await data.get();
    const all = matchTrials(s.trials, storedToMatchProfile(result.rows[0].profile));
    const limit = Math.min(parseInt(String(req.query.limit ?? '')) || 12, 100);
    res.json({ data: all.slice(0, limit), total: all.length, hasProfile: true });
  }));

  // ---- Staff: targeting --------------------------------------------------

  const staff = Router();
  staff.use(requireAdmin);

  const targetRows = async (req: AuthedRequest) => {
    const s = await data.get();
    const q = req.query as Record<string, string>;
    return {
      s,
      rows: buildTargets(s.trials, s.signals, {
        substance: q.substance, condition: q.condition, state: q.state, country: q.country, sponsorClass: q.sponsorClass,
        phase: q.phase, status: q.status, tier: q.tier, search: q.search || q.q,
        minScore: q.minScore ? Number(q.minScore) : undefined, hasEmail: q.hasEmail === 'true'
      })
    };
  };

  /** Ranked list of studies that most need recruiting help. ?format=csv exports it. */
  staff.get('/targets', wrap(async (req, res) => {
    const { rows } = await targetRows(req);
    let inCrm = new Map<string, number>();
    let leadCounts = new Map<string, number>();
    if (appDbAvailable()) {
      const db = getAppDb();
      const [crm, leads] = await Promise.all([
        db.query('SELECT nct, count(*)::int AS n FROM recruit_contacts, unnest(nct_ids) AS nct GROUP BY nct'),
        db.query(`SELECT upper(entity_id) AS k, count(*)::int AS n FROM leads WHERE entity_type = 'clinical_trials' GROUP BY 1`)
      ]);
      inCrm = new Map(crm.rows.map(r => [String(r.nct).toUpperCase(), r.n]));
      leadCounts = new Map(leads.rows.map(r => [r.k, r.n]));
    }
    const decorate = (r: (typeof rows)[number]) => ({
      ...r,
      crmContacts: inCrm.get(r.nctId.toUpperCase()) ?? 0,
      leads: (leadCounts.get(r.nctId.toUpperCase()) ?? 0) + (leadCounts.get(r.id.toUpperCase()) ?? 0)
    });
    if (req.query.format === 'csv') {
      const flat = rows.map(decorate).map(r => ({
        nctId: r.nctId, score: r.opportunity.score, tier: r.opportunity.tier, title: r.title, status: r.status, phase: r.phase ?? '',
        sponsor: r.sponsor ?? '', sponsorClass: r.sponsorClass ?? '', substances: r.substances.join('; '), conditions: r.conditionGroups.join('; '),
        enrollmentTarget: r.enrollment ?? '', primaryCompletionDate: r.primaryCompletionDate ?? '',
        monthsToPrimaryCompletion: r.opportunity.metrics.monthsToPrimaryCompletion ?? '', openSites: r.opportunity.metrics.openSites,
        states: r.states.join('; '), signals: r.opportunity.signals.join('; '),
        contactName: r.primaryContact?.name ?? '', contactRole: r.primaryContact?.role ?? '', contactEmail: r.primaryContact?.email ?? '', contactPhone: r.primaryContact?.phone ?? '',
        crmContacts: r.crmContacts, leads: r.leads, url: r.url
      }));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="neuly-recruiting-targets.csv"');
      return res.send(toCsv(flat as unknown as CrawledData[]));
    }
    const page = Math.max(parseInt(String(req.query.page ?? '')) || 1, 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? '')) || 50, 1), 200);
    res.json({
      data: rows.slice((page - 1) * limit, page * limit).map(decorate),
      total: rows.length,
      page,
      limit,
      tiers: { hot: rows.filter(r => r.opportunity.tier === 'hot').length, warm: rows.filter(r => r.opportunity.tier === 'warm').length, watch: rows.filter(r => r.opportunity.tier === 'watch').length }
    });
  }));

  /** Everything needed to work one study: score, contacts, audience brief, demand */
  staff.get('/targets/:nctId', wrap(async (req, res) => {
    const s = await data.get();
    const trial = s.byNct.get(req.params.nctId.toUpperCase());
    if (!trial) return res.status(404).json({ error: 'Study not found' });
    const contacts = trialContacts(trial);
    let crm: unknown[] = [];
    let leads = 0;
    let views = 0;
    let candidates = 0;
    if (appDbAvailable()) {
      const db = getAppDb();
      const [c, l, v, p] = await Promise.all([
        db.query('SELECT id, name, email, stage, role, organization, next_follow_up FROM recruit_contacts WHERE $1 = ANY(nct_ids) ORDER BY updated_at DESC', [trial.nctId]),
        db.query(`SELECT count(*)::int AS n FROM leads WHERE entity_type = 'clinical_trials' AND (entity_id = $1 OR upper(entity_id) = $2)`, [trial.id, trial.nctId.toUpperCase()]),
        db.query(`SELECT count(*)::int AS n FROM entity_views WHERE entity_type IN ('clinical_trials', 'trial') AND (entity_id = $1 OR upper(entity_id) = $2)`, [trial.id, trial.nctId.toUpperCase()]),
        db.query('SELECT profile FROM trial_match_profiles WHERE share_with_recruiters')
      ]);
      crm = c.rows.map(r => ({ id: r.id, name: r.name, email: r.email, stage: r.stage, role: r.role, organization: r.organization, nextFollowUp: r.next_follow_up }));
      leads = l.rows[0].n;
      views = v.rows[0].n;
      candidates = p.rows.filter(r => matchTrials([trial], storedToMatchProfile(r.profile)).length > 0).length;
    }
    res.json({
      trial: toTrialCard(trial),
      opportunity: scoreOpportunity(trial, s.signals),
      contacts,
      brief: audienceBrief(trial),
      criteria: parseCriteria(trial.eligibilityCriteria),
      demand: { leads, memberViews: views, registryCandidates: candidates },
      crmContacts: crm
    });
  }));

  staff.get('/sites', wrap(async (req, res) => {
    const s = await data.get();
    const q = req.query as Record<string, string>;
    const lc = (v?: string) => (v ?? '').toLowerCase();
    let rows = siteDirectory(s.trials);
    if (q.state) rows = rows.filter(r => lc(r.state) === lc(q.state));
    if (q.country) rows = rows.filter(r => lc(r.country).includes(lc(q.country)));
    if (q.substance) rows = rows.filter(r => r.substances.some(x => lc(x) === lc(q.substance)));
    if (q.openOnly === 'true') rows = rows.filter(r => r.openTrialCount > 0);
    if (q.search) rows = rows.filter(r => lc(`${r.facility} ${r.city} ${r.state}`).includes(lc(q.search)));
    const limit = Math.min(Math.max(parseInt(q.limit ?? '') || 100, 1), 500);
    res.json({ data: rows.slice(0, limit), total: rows.length });
  }));

  /** Supply (open studies and sites) against demand (registered members and leads) by US state */
  staff.get('/geography', wrap(async (_req, res) => {
    const s = await data.get();
    const states = byState(s.trials);
    const demand = new Map<string, { profiles: number; leads: number }>();
    if (appDbAvailable()) {
      const db = getAppDb();
      const profiles = await db.query(`SELECT profile->>'state' AS state, profile->>'zip' AS zip, (profile->>'lat')::float AS lat, (profile->>'lng')::float AS lng FROM trial_match_profiles`);
      const centroids = US_STATES.map(([, name, lat, lng]) => ({ name, lat, lng }));
      for (const p of profiles.rows) {
        let state: string | undefined = p.state ?? undefined;
        if (!state && typeof p.lat === 'number' && typeof p.lng === 'number') {
          state = centroids.map(c => ({ name: c.name, d: haversineMiles({ lat: p.lat, lng: p.lng }, c) })).sort((a, b) => a.d - b.d)[0]?.name;
        }
        if (!state) continue;
        const row = demand.get(state) ?? { profiles: 0, leads: 0 };
        row.profiles += 1;
        demand.set(state, row);
      }
    }
    const names = new Set([...states.map(r => r.region), ...demand.keys()]);
    const rows = Array.from(names).map(name => {
      const supply = states.find(r => r.region === name);
      const d = demand.get(name) ?? { profiles: 0, leads: 0 };
      return {
        state: name,
        abbr: supply?.abbr ?? US_STATES.find(x => x[1] === name)?.[0],
        openTrials: supply?.openTrials ?? 0,
        openSites: supply?.openSites ?? 0,
        enrollmentTarget: supply?.enrollmentTarget ?? 0,
        substances: supply?.substances ?? {},
        registeredMembers: d.profiles
      };
    }).sort((a, b) => b.openTrials - a.openTrials);
    res.json({ states: rows, countries: byCountry(s.trials).filter(c => !isUS(c.region)).slice(0, 40) });
  }));

  // ---- Staff: registry candidates and participant pipeline ----------------

  /** Registry members who opted in to recruiter contact and pre-match a study */
  staff.get('/candidates', requireDb, wrap(async (req, res) => {
    const s = await data.get();
    const nctId = String(req.query.nctId ?? '').toUpperCase();
    const trial = s.byNct.get(nctId);
    if (!trial) return res.status(404).json({ error: 'Study not found' });
    const result = await getAppDb().query(
      `SELECT p.user_id, p.profile, p.updated_at, u.email, u.name FROM trial_match_profiles p JOIN users u ON u.id = p.user_id
       WHERE p.share_with_recruiters ORDER BY p.updated_at DESC`
    );
    const candidates = result.rows.flatMap(r => {
      const profile = storedToMatchProfile(r.profile);
      const match = matchTrials([trial], profile)[0];
      if (!match) return [];
      return [{
        userId: r.user_id, name: r.name, email: r.email, age: profile.age ?? null, sex: profile.sex ?? null,
        conditions: profile.conditions ?? [], location: r.profile.locationLabel ?? r.profile.state ?? null,
        distanceMiles: match.nearestSite?.distanceMiles ?? null, nearestSite: match.nearestSite ?? null,
        score: match.score, reasons: match.reasons, registeredAt: r.updated_at
      }];
    }).sort((a, b) => b.score - a.score);
    await audit(req.user!.id, 'recruiting.candidates.viewed', trial.nctId, { count: candidates.length });
    res.json({ data: candidates, total: candidates.length, registrySize: result.rows.length });
  }));

  staff.get('/participants', requireDb, wrap(async (req, res) => {
    const q = req.query as Record<string, string>;
    const params: unknown[] = [];
    const where = [`l.kind = 'study_interest'`];
    if (q.stage) { params.push(q.stage); where.push(`l.stage = $${params.length}`); }
    if (q.nctId) { params.push(`%${q.nctId.toUpperCase()}%`); where.push(`upper(l.entity_title) LIKE $${params.length}`); }
    if (q.search) { params.push(`%${q.search.toLowerCase()}%`); where.push(`lower(l.contact::text || ' ' || l.entity_title) LIKE $${params.length}`); }
    const db = getAppDb();
    const [rows, stages] = await Promise.all([
      db.query(`SELECT l.id, l.entity_id, l.entity_title, l.contact, l.details, l.status, l.stage, l.staff_notes, l.created_at, l.updated_at
                FROM leads l WHERE ${where.join(' AND ')} ORDER BY l.created_at DESC LIMIT 300`, params),
      db.query(`SELECT stage, count(*)::int AS n FROM leads WHERE kind = 'study_interest' GROUP BY stage`)
    ]);
    if (q.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="neuly-participants.csv"');
      return res.send(toCsv(rows.rows.map(r => ({
        id: r.id, study: r.entity_title, stage: r.stage, name: r.contact?.name ?? '', email: r.contact?.email ?? '', phone: r.contact?.phone ?? '',
        location: r.contact?.location ?? '', condition: r.details?.condition ?? '', ageRange: r.details?.ageRange ?? '', message: r.details?.message ?? '',
        notes: r.staff_notes ?? '', createdAt: r.created_at.toISOString()
      })) as unknown as CrawledData[]));
    }
    res.json({
      data: rows.rows.map(r => ({ id: r.id, entityId: r.entity_id, study: r.entity_title, contact: r.contact, details: r.details, status: r.status, stage: r.stage, staffNotes: r.staff_notes, createdAt: r.created_at, updatedAt: r.updated_at })),
      stages: Object.fromEntries(PARTICIPANT_STAGES.map(st => [st, stages.rows.find(r => r.stage === st)?.n ?? 0]))
    });
  }));

  staff.patch('/participants/:id', requireDb, wrap(async (req, res) => {
    const stage = PARTICIPANT_STAGES.includes(req.body?.stage) ? req.body.stage : null;
    const notes = req.body?.staffNotes === undefined ? undefined : clean(req.body.staffNotes, 4000);
    const result = await getAppDb().query(
      `UPDATE leads SET stage = COALESCE($2, stage), staff_notes = CASE WHEN $3::boolean THEN $4 ELSE staff_notes END, updated_at = now()
       WHERE id = $1 AND kind = 'study_interest' RETURNING id, stage, staff_notes`,
      [req.params.id, stage, notes !== undefined, notes ?? null]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Participant lead not found' });
    await audit(req.user!.id, 'recruiting.participant.updated', req.params.id, { stage });
    res.json({ id: result.rows[0].id, stage: result.rows[0].stage, staffNotes: result.rows[0].staff_notes });
  }));

  // ---- Staff: spotlights -------------------------------------------------

  staff.get('/spotlights', requireDb, wrap(async (_req, res) => {
    const s = await data.get();
    const result = await getAppDb().query('SELECT nct_id, headline, blurb, sponsored, priority, starts_at, ends_at FROM trial_spotlights ORDER BY priority DESC, created_at DESC');
    res.json({
      data: result.rows.map(r => {
        const trial = s.byNct.get(String(r.nct_id).toUpperCase());
        return { nctId: r.nct_id, headline: r.headline, blurb: r.blurb, sponsored: r.sponsored, priority: r.priority, startsAt: r.starts_at, endsAt: r.ends_at, title: trial ? (trial.briefTitle || trial.title) : null, status: trial?.status ?? null, live: Boolean(trial && isOpen(trial)) && (!r.ends_at || r.ends_at > new Date()) };
      })
    });
  }));

  staff.put('/spotlights/:nctId', requireDb, wrap(async (req, res) => {
    const s = await data.get();
    const trial = s.byNct.get(req.params.nctId.toUpperCase());
    if (!trial) return res.status(404).json({ error: 'Study not found' });
    const endsAt = clean(req.body?.endsAt, 40);
    if (endsAt && Number.isNaN(Date.parse(endsAt))) return res.status(400).json({ error: 'endsAt must be a date' });
    await getAppDb().query(
      `INSERT INTO trial_spotlights (nct_id, headline, blurb, sponsored, priority, ends_at, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (nct_id) DO UPDATE SET headline = excluded.headline, blurb = excluded.blurb, sponsored = excluded.sponsored, priority = excluded.priority, ends_at = excluded.ends_at`,
      [trial.nctId, clean(req.body?.headline, 160), clean(req.body?.blurb, 400), req.body?.sponsored === true, Number.isFinite(Number(req.body?.priority)) ? Math.round(Number(req.body.priority)) : 0, endsAt, req.user!.id]
    );
    await audit(req.user!.id, 'recruiting.spotlight.saved', trial.nctId, { sponsored: req.body?.sponsored === true });
    res.json({ ok: true, nctId: trial.nctId });
  }));

  staff.delete('/spotlights/:nctId', requireDb, wrap(async (req, res) => {
    await getAppDb().query('DELETE FROM trial_spotlights WHERE upper(nct_id) = $1', [req.params.nctId.toUpperCase()]);
    await audit(req.user!.id, 'recruiting.spotlight.removed', req.params.nctId);
    res.json({ ok: true });
  }));

  // ---- Staff: outreach CRM -----------------------------------------------

  const CONTACT_COLUMNS = `id, name, email, phone, role, organization, kind, source, nct_ids, city, state, country, stage, owner_id, tags, notes, next_follow_up, do_not_contact, last_contacted_at, created_at, updated_at`;
  const contactView = (r: Record<string, any>) => ({
    id: r.id, name: r.name, email: r.email, phone: r.phone, role: r.role, organization: r.organization, kind: r.kind, source: r.source,
    nctIds: r.nct_ids, city: r.city, state: r.state, country: r.country, stage: r.stage, ownerId: r.owner_id, tags: r.tags, notes: r.notes,
    nextFollowUp: r.next_follow_up instanceof Date ? r.next_follow_up.toISOString().slice(0, 10) : r.next_follow_up,
    doNotContact: r.do_not_contact, lastContactedAt: r.last_contacted_at, createdAt: r.created_at, updatedAt: r.updated_at
  });

  const contactFilters = (q: Record<string, string>) => {
    const params: unknown[] = [];
    const where: string[] = [];
    const add = (sql: string, value: unknown) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)); };
    if (q.stage) add('stage = ?', q.stage);
    if (q.kind) add('kind = ?', q.kind);
    if (q.nctId) add('? = ANY(nct_ids)', q.nctId.toUpperCase());
    if (q.tag) add('? = ANY(tags)', q.tag);
    if (q.state) add('lower(state) = ?', q.state.toLowerCase());
    if (q.due === 'true') where.push('next_follow_up IS NOT NULL AND next_follow_up <= CURRENT_DATE AND NOT do_not_contact');
    if (q.search) add(`lower(coalesce(name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(organization,'') || ' ' || coalesce(notes,'')) LIKE ?`, `%${q.search.toLowerCase()}%`);
    return { params, clause: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '' };
  };

  staff.get('/contacts', requireDb, wrap(async (req, res) => {
    const q = req.query as Record<string, string>;
    const { params, clause } = contactFilters(q);
    const db = getAppDb();
    if (q.format === 'csv') {
      const all = await db.query(`SELECT ${CONTACT_COLUMNS} FROM recruit_contacts ${clause} ORDER BY updated_at DESC LIMIT 5000`, params);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="neuly-recruiting-contacts.csv"');
      return res.send(toCsv(all.rows.map(r => { const v = contactView(r); return { ...v, nctIds: v.nctIds.join('; '), tags: v.tags.join('; ') }; }) as unknown as CrawledData[]));
    }
    const limit = Math.min(Math.max(parseInt(q.limit ?? '') || 100, 1), 500);
    const page = Math.max(parseInt(q.page ?? '') || 1, 1);
    const [rows, total, stages, due] = await Promise.all([
      db.query(`SELECT ${CONTACT_COLUMNS} FROM recruit_contacts ${clause} ORDER BY (next_follow_up IS NOT NULL AND next_follow_up <= CURRENT_DATE) DESC, updated_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
      db.query(`SELECT count(*)::int AS n FROM recruit_contacts ${clause}`, params),
      db.query('SELECT stage, count(*)::int AS n FROM recruit_contacts GROUP BY stage'),
      db.query('SELECT count(*)::int AS n FROM recruit_contacts WHERE next_follow_up IS NOT NULL AND next_follow_up <= CURRENT_DATE AND NOT do_not_contact')
    ]);
    res.json({
      data: rows.rows.map(contactView),
      total: total.rows[0].n,
      page,
      limit,
      stages: Object.fromEntries(CONTACT_STAGES.map(st => [st, stages.rows.find(r => r.stage === st)?.n ?? 0])),
      followUpsDue: due.rows[0].n
    });
  }));

  const contactFields = (body: Record<string, unknown>) => ({
    name: clean(body.name, 200), email: clean(body.email, 254)?.toLowerCase() ?? null, phone: clean(body.phone, 60), role: clean(body.role, 120),
    organization: clean(body.organization, 300), city: clean(body.city, 120), state: clean(body.state, 120), country: clean(body.country, 120), notes: clean(body.notes, 8000)
  });

  staff.post('/contacts', requireDb, wrap(async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const f = contactFields(body);
    if (!f.name && !f.email) return res.status(400).json({ error: 'A name or an email is required' });
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return res.status(400).json({ error: 'That email address does not look valid' });
    const id = `rc_${randomUUID()}`;
    try {
      const result = await getAppDb().query(
        `INSERT INTO recruit_contacts (id, name, email, phone, role, organization, kind, source, nct_ids, city, state, country, tags, notes, owner_id, next_follow_up)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'manual',$8,$9,$10,$11,$12,$13,$14,$15) RETURNING ${CONTACT_COLUMNS}`,
        [id, f.name, f.email, f.phone, f.role, f.organization, CONTACT_KINDS.includes(body.kind as never) ? body.kind : 'other',
          cleanList(body.nctIds, 50, 20).map(n => n.toUpperCase()), f.city, f.state, f.country, cleanList(body.tags, 20, 40), f.notes, req.user!.id, clean(body.nextFollowUp, 10)]
      );
      res.status(201).json(contactView(result.rows[0]));
    } catch (error) {
      if ((error as { code?: string }).code === '23505') return res.status(409).json({ error: 'A contact with that email already exists' });
      throw error;
    }
  }));

  /**
   * Pull every contact ClinicalTrials.gov lists for the given studies into
   * the CRM. Existing contacts (same email, or same name + organisation)
   * are linked to the study rather than duplicated.
   */
  staff.post('/contacts/import', requireDb, wrap(async (req, res) => {
    const s = await data.get();
    const nctIds = cleanList(req.body?.nctIds, 200, 20).map(n => n.toUpperCase());
    const kinds = new Set(cleanList(req.body?.kinds, 5, 20));
    if (nctIds.length === 0) return res.status(400).json({ error: 'nctIds is required' });
    const tags = cleanList(req.body?.tags, 10, 40);
    const db = getAppDb();
    let created = 0;
    let linked = 0;
    let skipped = 0;
    for (const nctId of nctIds) {
      const trial = s.byNct.get(nctId);
      if (!trial) { skipped++; continue; }
      for (const c of trialContacts(trial) as TrialContact[]) {
        if (kinds.size > 0 && !kinds.has(c.kind)) continue;
        if (req.body?.emailOnly === true && !c.email) continue;
        const email = c.email?.trim().toLowerCase() || null;
        const existing = email
          ? await db.query('SELECT id FROM recruit_contacts WHERE lower(email) = $1', [email])
          : await db.query(`SELECT id FROM recruit_contacts WHERE email IS NULL AND lower(coalesce(name,'')) = $1 AND lower(coalesce(organization,'')) = $2`, [(c.name ?? '').toLowerCase(), (c.organization ?? '').toLowerCase()]);
        if (existing.rows[0]) {
          const upd = await db.query(
            `UPDATE recruit_contacts SET nct_ids = array_append(nct_ids, $2), updated_at = now() WHERE id = $1 AND NOT ($2 = ANY(nct_ids))`,
            [existing.rows[0].id, trial.nctId]
          );
          if (upd.rowCount) linked++;
          continue;
        }
        await db.query(
          `INSERT INTO recruit_contacts (id, name, email, phone, role, organization, kind, source, nct_ids, city, state, country, tags, owner_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'clinicaltrials.gov',$8,$9,$10,$11,$12,$13)`,
          [`rc_${randomUUID()}`, c.name ?? null, email, c.phone ?? null, c.role ?? null, c.organization ?? null, c.kind, [trial.nctId], c.city ?? null, c.state ?? null, c.country ?? null, tags, req.user!.id]
        );
        created++;
      }
    }
    await audit(req.user!.id, 'recruiting.contacts.imported', undefined, { studies: nctIds.length, created, linked });
    res.json({ created, linked, studiesNotFound: skipped });
  }));

  staff.get('/contacts/:id', requireDb, wrap(async (req, res) => {
    const db = getAppDb();
    const result = await db.query(`SELECT ${CONTACT_COLUMNS} FROM recruit_contacts WHERE id = $1`, [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Contact not found' });
    const s = await data.get();
    const activities = await db.query(
      `SELECT a.id, a.type, a.body, a.created_at, u.name AS user_name, u.email AS user_email FROM recruit_activities a LEFT JOIN users u ON u.id = a.user_id
       WHERE a.contact_id = $1 ORDER BY a.created_at DESC LIMIT 200`, [req.params.id]
    );
    const contact = contactView(result.rows[0]);
    res.json({
      ...contact,
      activities: activities.rows.map(a => ({ id: a.id, type: a.type, body: a.body, createdAt: a.created_at, by: a.user_name || a.user_email })),
      studies: (contact.nctIds as string[]).map(n => s.byNct.get(n.toUpperCase())).filter((t): t is ClinicalTrial => Boolean(t)).map(t => ({ ...toTrialCard(t), opportunity: scoreOpportunity(t, s.signals) }))
    });
  }));

  staff.patch('/contacts/:id', requireDb, wrap(async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const db = getAppDb();
    const current = await db.query('SELECT stage FROM recruit_contacts WHERE id = $1', [req.params.id]);
    if (!current.rows[0]) return res.status(404).json({ error: 'Contact not found' });
    const sets: string[] = [];
    const params: unknown[] = [req.params.id];
    const set = (column: string, value: unknown) => { params.push(value); sets.push(`${column} = $${params.length}`); };
    const f = contactFields(body);
    for (const [key, column] of [['name', 'name'], ['email', 'email'], ['phone', 'phone'], ['role', 'role'], ['organization', 'organization'], ['city', 'city'], ['state', 'state'], ['country', 'country'], ['notes', 'notes']] as const) {
      if (body[key] !== undefined) set(column, f[key]);
    }
    if (body.stage !== undefined) {
      if (!CONTACT_STAGES.includes(body.stage as never)) return res.status(400).json({ error: `stage must be one of ${CONTACT_STAGES.join(', ')}` });
      set('stage', body.stage);
    }
    if (body.kind !== undefined && CONTACT_KINDS.includes(body.kind as never)) set('kind', body.kind);
    if (body.tags !== undefined) set('tags', cleanList(body.tags, 20, 40));
    if (body.nctIds !== undefined) set('nct_ids', cleanList(body.nctIds, 50, 20).map(n => n.toUpperCase()));
    if (body.nextFollowUp !== undefined) set('next_follow_up', clean(body.nextFollowUp, 10));
    if (body.doNotContact !== undefined) set('do_not_contact', body.doNotContact === true);
    if (sets.length === 0) return res.status(400).json({ error: 'Nothing to update' });
    try {
      const result = await db.query(`UPDATE recruit_contacts SET ${sets.join(', ')}, updated_at = now() WHERE id = $1 RETURNING ${CONTACT_COLUMNS}`, params);
      if (body.stage !== undefined && body.stage !== current.rows[0].stage) {
        await db.query(`INSERT INTO recruit_activities (id, contact_id, user_id, type, body) VALUES ($1, $2, $3, 'stage', $4)`,
          [`ra_${randomUUID()}`, req.params.id, req.user!.id, `${current.rows[0].stage} → ${body.stage}`]);
      }
      res.json(contactView(result.rows[0]));
    } catch (error) {
      if ((error as { code?: string }).code === '23505') return res.status(409).json({ error: 'Another contact already uses that email' });
      throw error;
    }
  }));

  staff.delete('/contacts/:id', requireDb, wrap(async (req, res) => {
    await getAppDb().query('DELETE FROM recruit_contacts WHERE id = $1', [req.params.id]);
    await audit(req.user!.id, 'recruiting.contact.deleted', req.params.id);
    res.json({ ok: true });
  }));

  /** Log a touch. Emails/calls/meetings stamp last-contacted and move a new contact to "contacted". */
  staff.post('/contacts/:id/activities', requireDb, wrap(async (req, res) => {
    const type = ACTIVITY_TYPES.includes(req.body?.type) ? req.body.type : 'note';
    const body = clean(req.body?.body, 8000);
    if (!body && type === 'note') return res.status(400).json({ error: 'A note needs some text' });
    const db = getAppDb();
    const exists = await db.query('SELECT 1 FROM recruit_contacts WHERE id = $1', [req.params.id]);
    if (!exists.rows[0]) return res.status(404).json({ error: 'Contact not found' });
    const id = `ra_${randomUUID()}`;
    await db.query('INSERT INTO recruit_activities (id, contact_id, user_id, type, body) VALUES ($1, $2, $3, $4, $5)', [id, req.params.id, req.user!.id, type, body]);
    if (type !== 'note') {
      await db.query(
        `UPDATE recruit_contacts SET last_contacted_at = now(), updated_at = now(),
           stage = CASE WHEN stage IN ('new', 'researching') THEN 'contacted' ELSE stage END WHERE id = $1`, [req.params.id]);
    } else {
      await db.query('UPDATE recruit_contacts SET updated_at = now() WHERE id = $1', [req.params.id]);
    }
    res.status(201).json({ id, type, body });
  }));

  router.use('/staff', staff);
  return router;
}
