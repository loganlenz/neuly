import { ClinicalTrial } from '../models/types.js';
import { classifyConditions } from './eligibility.js';
import { isUS, normalizeState } from './geo.js';
import { isOpen, openSites, toTrialCard, TrialCard } from './matching.js';

export interface FeaturedSpotlight {
  nctId: string;
  headline?: string | null;
  blurb?: string | null;
  sponsored?: boolean;
  priority?: number;
}

export interface Spotlight extends TrialCard {
  spotlight: { featured: boolean; sponsored: boolean; headline?: string; blurb?: string; why: string };
}

export interface SpotlightFilters {
  substance?: string;
  condition?: string;
  state?: string;
  sponsor?: string;
  limit?: number;
}

/**
 * How compelling a study is to put in front of a prospective participant:
 * open now, somewhere they can get to, far enough along to matter,
 * explained in plain words, and fresh.
 */
function appeal(trial: ClinicalTrial, now: Date): { score: number; why: string } {
  let score = trial.status === 'Recruiting' ? 30 : 10;
  const sites = openSites(trial);
  const usSites = sites.filter(s => isUS(s.country)).length;
  score += Math.min(15, sites.length * 2) + Math.min(6, usSites);
  if (trial.phase === 'Phase 3' || trial.phase === 'Phase 2/3') score += 14;
  else if (trial.phase === 'Phase 2' || trial.phase === 'Phase 1/2') score += 9;
  if (trial.studyType === 'INTERVENTIONAL') score += 6;
  if (trial.briefSummary && trial.briefSummary.length > 120) score += 4;
  if ((trial.enrollment ?? 0) >= 100) score += 5;
  const sinceUpdate = (now.getTime() - new Date(trial.lastUpdated).getTime()) / 86400000;
  if (sinceUpdate <= 30) score += 8; else if (sinceUpdate <= 120) score += 4; else if (sinceUpdate > 540) score -= 12;
  const sinceStart = trial.startDate ? (now.getTime() - new Date(trial.startDate).getTime()) / 86400000 : undefined;
  let why = sites.length > 1 ? `Enrolling at ${sites.length} sites` : 'Enrolling now';
  if (sinceStart !== undefined && sinceStart >= 0 && sinceStart <= 90) { score += 10; why = 'Newly opened'; }
  else if (trial.status === 'Not Yet Recruiting') why = 'Opening soon';
  else if (trial.phase === 'Phase 3' || trial.phase === 'Phase 2/3') why = `${trial.phase} · ${why.toLowerCase()}`;
  if (trial.primaryCompletionDate && new Date(trial.primaryCompletionDate) < now) score -= 15;
  if (trial.substances.length === 0) score -= 10;
  return { score, why };
}

/**
 * Spotlighted studies for a surface. Operator-featured studies lead (still
 * filtered to the surface and only while they are open); the rest are the
 * most appealing open studies, with no more than two per substance so the
 * strip is not a wall of one compound.
 */
export function pickSpotlights(trials: ClinicalTrial[], featured: FeaturedSpotlight[], filters: SpotlightFilters = {}, now = new Date()): Spotlight[] {
  const limit = Math.min(Math.max(filters.limit ?? 6, 1), 48);
  const lc = (v?: string) => (v ?? '').toLowerCase();
  const state = normalizeState(filters.state) ?? filters.state;
  const eligible = trials.filter(t => {
    if (!isOpen(t)) return false;
    if (filters.substance && !t.substances.some(s => lc(s) === lc(filters.substance))) return false;
    if (filters.condition && !classifyConditions(t).includes(lc(filters.condition))) return false;
    if (filters.sponsor && !lc(t.sponsor).includes(lc(filters.sponsor))) return false;
    if (state && !openSites(t).some(s => lc(s.state) === lc(state))) return false;
    return true;
  });
  const byNct = new Map(eligible.map(t => [t.nctId.toUpperCase(), t]));
  const out: Spotlight[] = [];
  const used = new Set<string>();

  for (const f of [...featured].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))) {
    const trial = byNct.get(f.nctId.toUpperCase());
    if (!trial || used.has(trial.id) || out.length >= limit) continue;
    used.add(trial.id);
    out.push({ ...toTrialCard(trial), spotlight: { featured: true, sponsored: Boolean(f.sponsored), headline: f.headline ?? undefined, blurb: f.blurb ?? undefined, why: f.sponsored ? 'Sponsored' : 'Featured' } });
  }

  const ranked = eligible.filter(t => !used.has(t.id)).map(t => ({ t, ...appeal(t, now) })).sort((a, b) => b.score - a.score || b.t.lastUpdated.localeCompare(a.t.lastUpdated));
  const perSubstance = new Map<string, number>();
  const cap = filters.substance ? Infinity : 2;
  const overflow: typeof ranked = [];
  for (const r of ranked) {
    if (out.length >= limit) break;
    const key = r.t.substances[0] ?? 'none';
    if ((perSubstance.get(key) ?? 0) >= cap) { overflow.push(r); continue; }
    perSubstance.set(key, (perSubstance.get(key) ?? 0) + 1);
    out.push({ ...toTrialCard(r.t), spotlight: { featured: false, sponsored: false, why: r.why } });
  }
  for (const r of overflow) {
    if (out.length >= limit) break;
    out.push({ ...toTrialCard(r.t), spotlight: { featured: false, sponsored: false, why: r.why } });
  }
  return out;
}
