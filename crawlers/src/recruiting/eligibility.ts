import { ClinicalTrial } from '../models/types.js';

export interface ParsedCriteria {
  inclusion: string[];
  exclusion: string[];
}

/**
 * Split ClinicalTrials.gov's free-text eligibility criteria into inclusion
 * and exclusion bullet lists. The registry has no structure here beyond
 * convention ("Inclusion Criteria:" / "Exclusion Criteria:" headings with
 * `*` / `-` / `1.` bullets), so this is best-effort: text before any
 * heading is treated as inclusion.
 */
export function parseCriteria(text: string | undefined): ParsedCriteria {
  const result: ParsedCriteria = { inclusion: [], exclusion: [] };
  if (!text) return result;

  // Current crawls keep the registry's line breaks. Rows stored before that
  // had them collapsed, so re-break those on the bullet markers that survive.
  let normalized = text.replace(/\r/g, '');
  if (!normalized.includes('\n')) {
    normalized = normalized
      .replace(/\s+(?=(?:key\s+)?(?:inclusion|exclusion)\s+criteria\b)/gi, '\n')
      .replace(/\s+\*\s+/g, '\n* ')
      .replace(/\s+(?=\d{1,2}[.)]\s+[A-Z])/g, '\n')
      .replace(/\s+[-•]\s+(?=[A-Z])/g, '\n- ');
  }
  normalized = normalized.replace(/((?:inclusion|exclusion)\s+criteria\s*:?)[ \t]*(?=\S)/gi, '$1\n');

  // A bullet can wrap onto indented continuation lines: fold those back in
  const lines: string[] = [];
  for (const raw of normalized.split('\n')) {
    const bullet = /^\s*(?:[*\-•]|\d{1,2}[.)])\s+/.test(raw);
    const heading = /^\s*(?:key\s+)?(?:inclusion|exclusion)\s+criteria\s*:?\s*$/i.test(raw);
    if (!raw.trim()) { lines.push(''); continue; }
    if (!bullet && !heading && /^\s{2,}\S/.test(raw) && lines.length > 0 && lines[lines.length - 1] !== '') {
      lines[lines.length - 1] += ` ${raw.trim()}`;
    } else {
      lines.push(raw);
    }
  }

  let bucket: 'inclusion' | 'exclusion' = 'inclusion';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^(?:key\s+)?exclusion\s+criteria\s*:?$/i.test(line)) { bucket = 'exclusion'; continue; }
    if (/^(?:key\s+)?inclusion\s+criteria\s*:?$/i.test(line)) { bucket = 'inclusion'; continue; }
    const item = line.replace(/^(?:[*\-•]|\d{1,2}[.)])\s*/, '').trim();
    if (item.length < 3) continue;
    result[bucket].push(item.length > 400 ? `${item.slice(0, 397)}…` : item);
  }
  return result;
}

export type Sex = 'female' | 'male' | 'other';

/** Undefined bounds mean "no limit stated" */
export function ageEligible(trial: Pick<ClinicalTrial, 'eligibility'>, age: number | undefined): boolean {
  if (age === undefined) return true;
  const e = trial.eligibility;
  if (!e) return true;
  if (e.minAgeYears !== undefined && age < e.minAgeYears) return false;
  if (e.maxAgeYears !== undefined && age > e.maxAgeYears) return false;
  return true;
}

export function sexEligible(trial: Pick<ClinicalTrial, 'eligibility'>, sex: Sex | undefined): boolean {
  if (!sex || sex === 'other') return true;
  const wanted = (trial.eligibility?.sex ?? 'ALL').toUpperCase();
  if (wanted === 'ALL') return true;
  return wanted === sex.toUpperCase();
}

export function ageRangeLabel(trial: Pick<ClinicalTrial, 'eligibility'>): string {
  const e = trial.eligibility;
  const min = e?.minAge?.replace(/ Years?/i, '') ?? e?.minAgeYears?.toString();
  const max = e?.maxAge?.replace(/ Years?/i, '') ?? e?.maxAgeYears?.toString();
  if (!min && !max) return 'Any age';
  if (min && max) return `${min}–${max}`;
  if (min) return `${min}+`;
  return `Up to ${max}`;
}

// ---------------------------------------------------------------------------
// Condition taxonomy
// ---------------------------------------------------------------------------

export interface ConditionGroup {
  slug: string;
  label: string;
  /** Lower-case fragments; any one matching the trial's conditions/title tags the group */
  terms: string[];
}

/**
 * The conditions people actually search for, with the phrasings sponsors
 * use for them. Drives matching, the finder's condition picker, the
 * recruiting landing pages and the per-condition aggregates.
 */
export const CONDITION_GROUPS: ConditionGroup[] = [
  { slug: 'depression', label: 'Depression', terms: ['depress', 'mdd', 'dysthymi', 'mood disorder'] },
  { slug: 'treatment-resistant-depression', label: 'Treatment-resistant depression', terms: ['treatment-resistant', 'treatment resistant', 'trd', 'refractory depress'] },
  { slug: 'ptsd', label: 'PTSD', terms: ['ptsd', 'post-traumatic', 'posttraumatic', 'post traumatic', 'traumatic stress'] },
  { slug: 'anxiety', label: 'Anxiety', terms: ['anxiety', 'panic', 'gad', 'phobia'] },
  { slug: 'alcohol-use-disorder', label: 'Alcohol use disorder', terms: ['alcohol'] },
  { slug: 'opioid-use-disorder', label: 'Opioid use disorder', terms: ['opioid', 'opiate', 'heroin', 'fentanyl'] },
  { slug: 'substance-use', label: 'Addiction & substance use', terms: ['substance use', 'substance-related', 'addiction', 'dependence', 'cocaine', 'methamphetamine', 'stimulant use', 'cannabis use disorder', 'drug use'] },
  { slug: 'smoking-cessation', label: 'Smoking cessation', terms: ['smoking', 'tobacco', 'nicotine'] },
  { slug: 'ocd', label: 'OCD', terms: ['ocd', 'obsessive'] },
  { slug: 'eating-disorders', label: 'Eating disorders', terms: ['anorexia', 'bulimia', 'eating disorder', 'binge eating'] },
  { slug: 'chronic-pain', label: 'Chronic pain', terms: ['pain', 'fibromyalgia', 'neuropath'] },
  { slug: 'headache', label: 'Migraine & cluster headache', terms: ['migraine', 'headache'] },
  { slug: 'cancer-distress', label: 'Cancer & end-of-life distress', terms: ['cancer', 'palliative', 'existential', 'end of life', 'end-of-life', 'terminal illness', 'demoralization', 'oncolog'] },
  { slug: 'bipolar', label: 'Bipolar disorder', terms: ['bipolar'] },
  { slug: 'suicidality', label: 'Suicidal ideation', terms: ['suicid'] },
  { slug: 'autism', label: 'Autism', terms: ['autism', 'autistic'] },
  { slug: 'brain-injury', label: 'Brain injury & stroke', terms: ['brain injur', 'tbi', 'stroke', 'concussion'] },
  { slug: 'dementia', label: "Alzheimer's & dementia", terms: ['alzheimer', 'dementia', 'cognitive impairment'] },
  { slug: 'parkinsons', label: "Parkinson's disease", terms: ['parkinson'] },
  { slug: 'adhd', label: 'ADHD', terms: ['adhd', 'attention deficit'] },
  { slug: 'schizophrenia', label: 'Schizophrenia & psychosis', terms: ['schizo', 'psychosis', 'psychotic'] },
  { slug: 'sleep', label: 'Sleep disorders', terms: ['insomnia', 'sleep'] },
  { slug: 'healthy-volunteers', label: 'Healthy volunteers', terms: ['healthy volunteer', 'healthy participant', 'healthy subject', 'healthy adult'] }
];

const GROUP_BY_SLUG = new Map(CONDITION_GROUPS.map(g => [g.slug, g]));

export function conditionGroup(slug: string | undefined): ConditionGroup | undefined {
  return slug ? GROUP_BY_SLUG.get(slug.toLowerCase()) : undefined;
}

const wordMatch = (haystack: string, term: string) =>
  term.length <= 4 ? new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(haystack) : haystack.includes(term);

/** Condition groups a trial belongs to (from its listed conditions and title) */
export function classifyConditions(trial: Pick<ClinicalTrial, 'conditions' | 'title' | 'eligibility'>): string[] {
  const haystack = `${trial.conditions.join(' | ')} | ${trial.title}`.toLowerCase();
  const found = CONDITION_GROUPS.filter(g => g.terms.some(t => wordMatch(haystack, t))).map(g => g.slug);
  if (trial.eligibility?.healthyVolunteers && !found.includes('healthy-volunteers') && found.length === 0) found.push('healthy-volunteers');
  return found;
}

/**
 * Does a free-text condition ("depression", "PTSD", "cluster headaches")
 * or a group slug match this trial? Returns the matched label or null.
 */
export function matchCondition(trial: Pick<ClinicalTrial, 'conditions' | 'title' | 'briefSummary' | 'eligibility'>, wanted: string): string | null {
  const needle = wanted.trim().toLowerCase();
  if (!needle) return null;
  const groups = classifyConditions(trial);
  const direct = conditionGroup(needle.replace(/\s+/g, '-'));
  if (direct) return groups.includes(direct.slug) ? direct.label : null;
  // Free text: any group whose label/terms the text hits, then raw substring
  for (const g of CONDITION_GROUPS) {
    if ((g.label.toLowerCase().includes(needle) || g.terms.some(t => needle.includes(t))) && groups.includes(g.slug)) return g.label;
  }
  const stem = needle.replace(/(s|es|ing|ive|ion)$/i, '');
  const own = trial.conditions.find(c => c.toLowerCase().includes(needle) || (stem.length >= 4 && c.toLowerCase().includes(stem)));
  if (own) return own;
  if (stem.length >= 4 && trial.title.toLowerCase().includes(stem)) return wanted.trim();
  return null;
}
