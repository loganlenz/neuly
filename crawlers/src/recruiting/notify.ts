import { getAppDb, appDbAvailable } from '../db/appDb.js';
import { StorageBackend } from '../utils/storageBackend.js';
import { ChangeEvent, ClinicalTrial } from '../models/types.js';
import { Mailer } from '../notify/mailer.js';
import { logger } from '../utils/logger.js';
import { matchTrials, TrialMatch } from './matching.js';
import { storedToMatchProfile } from './router.js';

const siteUrl = () => (process.env.SITE_URL ?? 'http://localhost:3001').replace(/\/$/, '');
const esc = (text: string) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Trial ids that opened to enrolment in these change events (new record, or status flipped to Recruiting) */
export function newlyOpenIds(events: ChangeEvent[]): Set<string> {
  const ids = new Set<string>();
  for (const e of events) {
    if (e.entityType !== 'clinical_trials') continue;
    if (e.changeType === 'added') ids.add(e.entityId);
    else if ((e.fields ?? []).some(f => f.field === 'status' && (f.to === 'Recruiting' || f.to === 'Not Yet Recruiting'))) ids.add(e.entityId);
  }
  return ids;
}

export function renderMatchEmail(matches: TrialMatch[]): { subject: string; html: string } {
  const base = siteUrl();
  const items = matches.slice(0, 8).map(m => [
    `<li style="margin-bottom:14px"><a href="${base}/trials/${esc(m.trial.nctId)}?utm_source=neuly&utm_medium=email&utm_campaign=trial-match"><strong>${esc(m.trial.title)}</strong></a>`,
    `<br><small>${esc([m.trial.status, m.trial.phase, m.trial.sponsor].filter(Boolean).join(' · '))}</small>`,
    m.reasons.length > 0 ? `<br><small>${esc(m.reasons.join(' · '))}</small>` : '',
    '</li>'
  ].join('')).join('\n');
  return {
    subject: matches.length === 1 ? `A new study matches your Neuly profile: ${matches[0].trial.title.slice(0, 80)}` : `${matches.length} new studies match your Neuly profile`,
    html: [
      '<h2>New studies that match your trial-match profile</h2>',
      `<ul style="padding-left:18px">${items}</ul>`,
      '<p><small>This is a pre-screen from public registry data, not a determination of eligibility — only the study team can confirm whether you qualify.</small></p>',
      `<p><small>You asked Neuly to tell you when matching studies open. <a href="${base}/find-a-trial">Update or delete your profile</a> at any time.</small></p>`
    ].join('\n')
  };
}

/**
 * Tell registry members about studies that opened since they were last
 * notified. Each profile keeps its own cursor, so nothing is sent twice.
 */
export async function runTrialMatchDispatch(storage: StorageBackend, mailer = new Mailer()): Promise<{ sent: number }> {
  if (!appDbAvailable()) return { sent: 0 };
  const db = getAppDb();
  const profiles = await db.query(
    `SELECT p.user_id, p.profile, p.last_notified_at, u.email FROM trial_match_profiles p JOIN users u ON u.id = p.user_id WHERE p.notify`
  );
  if (profiles.rows.length === 0) return { sent: 0 };

  const oldest = profiles.rows.reduce((min, r) => (r.last_notified_at < min ? r.last_notified_at : min), profiles.rows[0].last_notified_at) as Date;
  const events = await storage.loadChangeEvents({ entityType: 'clinical_trials', since: oldest.toISOString(), limit: 5000 });
  if (events.length === 0) return { sent: 0 };
  const trials = await storage.load<ClinicalTrial>('clinical_trials');
  const byId = new Map(trials.map(t => [t.id, t]));

  let sent = 0;
  for (const row of profiles.rows) {
    const since = (row.last_notified_at as Date).toISOString();
    const ids = newlyOpenIds(events.filter(e => e.detectedAt > since));
    if (ids.size === 0) continue;
    const fresh = Array.from(ids).map(id => byId.get(id)).filter((t): t is ClinicalTrial => Boolean(t));
    const matches = matchTrials(fresh, storedToMatchProfile(row.profile));
    // Advance the cursor either way so the same events are not re-scanned
    if (matches.length === 0) {
      await db.query('UPDATE trial_match_profiles SET last_notified_at = now() WHERE user_id = $1', [row.user_id]);
      continue;
    }
    try {
      await mailer.send({ to: row.email, ...renderMatchEmail(matches) });
      await db.query('UPDATE trial_match_profiles SET last_notified_at = now() WHERE user_id = $1', [row.user_id]);
      sent++;
    } catch (error) {
      logger.error(`[trial-match] Failed to notify ${row.email}: ${error instanceof Error ? error.message : error}`);
    }
  }
  logger.info(`[trial-match] Dispatch complete — ${sent} match emails`);
  return { sent };
}
