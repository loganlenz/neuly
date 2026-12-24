import { Router, Request, Response } from 'express';
import { ClinicalTrial, SUBSTANCES } from '../models/types.js';
import { CONDITION_GROUPS, conditionGroup } from '../recruiting/eligibility.js';
import { US_STATES } from '../recruiting/geo.js';
import { RecruitingData, featuredSpotlights } from '../recruiting/router.js';
import { pickSpotlights, Spotlight, SpotlightFilters } from '../recruiting/spotlights.js';
import { logger } from '../utils/logger.js';
import { ctxOf, escapeHtml, layout, notFound, PageContext, slugify } from './seoPages.js';
import { siteUrl } from '../utils/siteUrl.js';

/**
 * Server-rendered recruiting landing pages — the search-engine front door
 * to the trial finder.
 *
 *   /recruiting                        hub: what is enrolling, by condition / medicine / state
 *   /recruiting/conditions/:slug       "depression clinical trials recruiting now"
 *   /recruiting/substances/:slug       "psilocybin studies enrolling"
 *   /recruiting/states/:slug           "clinical trials recruiting in Colorado"
 *
 * Every page lists real open studies from ClinicalTrials.gov (featured
 * ones first), never gates the list, and hands off to /find-a-trial with
 * the filter pre-applied.
 */

const PAGE_LIMIT = 40;

/** One study as a list row: what it is, where, who can join */
export function trialRow(t: Spotlight): string {
  const badge = t.spotlight.sponsored ? ' <span class="tag">Sponsored</span>' : t.spotlight.featured ? ' <span class="tag">Featured</span>' : '';
  const where = t.places.length ? t.places.slice(0, 3).join(' · ') + (t.openSiteCount > 3 ? ` · +${t.openSiteCount - 3} more sites` : '') : t.countries.slice(0, 3).join(', ');
  const who = [`Ages ${t.ages}`, t.sex === 'FEMALE' ? 'women only' : t.sex === 'MALE' ? 'men only' : null, t.healthyVolunteers ? 'healthy volunteers accepted' : null].filter(Boolean).join(' · ');
  const blurb = t.spotlight.blurb ?? t.summary;
  return `<li><a href="/trials/${escapeHtml(t.nctId)}"><strong>${escapeHtml(t.spotlight.headline ?? t.title)}</strong></a>${badge}`
    + `<small>${escapeHtml([t.status, t.phase, t.substances.filter(s => s !== 'Other').join(', '), t.sponsor].filter(Boolean).join(' · '))}</small>`
    + (blurb ? `<small style="color:#a0a8a4">${escapeHtml(blurb.length > 220 ? `${blurb.slice(0, 217)}…` : blurb)}</small>` : '')
    + `<small>${escapeHtml([where, who].filter(Boolean).join(' — '))}</small></li>`;
}

const tagList = (links: Array<{ href: string; label: string; count?: number }>) =>
  `<p>${links.map(l => `<a class="tag" href="${l.href}">${escapeHtml(l.label)}${l.count != null ? ` (${l.count})` : ''}</a>`).join(' ')}</p>`;

const itemListLd = (name: string, description: string, path: string, rows: Spotlight[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  description,
  url: `${siteUrl()}${path}`,
  numberOfItems: rows.length,
  itemListElement: rows.slice(0, 25).map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${siteUrl()}/trials/${t.nctId}`, name: t.title }))
});

export function recruitingPagesRouter(data: RecruitingData): Router {
  const router = Router();

  const handle = (fn: (req: Request, res: Response, ctx: PageContext) => Promise<void>) =>
    async (req: Request, res: Response) => {
      try {
        await fn(req, res, ctxOf(req));
      } catch (error) {
        logger.error(`[seo] recruiting page failed: ${error instanceof Error ? error.message : error}`);
        res.status(500).send('Internal error');
      }
    };

  const spotlights = async (trials: ClinicalTrial[], filters: SpotlightFilters) =>
    pickSpotlights(trials, await featuredSpotlights(), { limit: PAGE_LIMIT, ...filters });

  /** A filtered landing page: heading, finder hand-off, the studies, cross-links */
  const listing = async (res: Response, ctx: PageContext, opts: {
    path: string; kicker: string; heading: string; noun: string; filters: SpotlightFilters; finderQuery: string;
  }) => {
    const snapshot = await data.get();
    const rows = await spotlights(snapshot.trials, opts.filters);
    const o = snapshot.overview;
    const description = rows.length > 0
      ? `${rows.length}${rows.length === PAGE_LIMIT ? '+' : ''} ${opts.noun} enrolling participants right now, from ClinicalTrials.gov. See who can join, where the sites are, and check whether you may qualify.`
      : `No ${opts.noun} are enrolling right now. Neuly checks ClinicalTrials.gov hourly — register to hear when one opens.`;
    const body = [
      `<div class="kicker">${escapeHtml(opts.kicker)}</div>`,
      `<h1>${escapeHtml(opts.heading)}</h1>`,
      `<p class="lede">${escapeHtml(description)}</p>`,
      `<p class="gate"><a class="btn" href="/find-a-trial?${opts.finderQuery}">Check which ones fit you</a> Answer a few questions — age, location, what you are looking for help with — and see the studies you may qualify for. Free, and nothing is saved unless you ask.</p>`,
      rows.length > 0 ? `<h2>Enrolling now (${rows.length}${rows.length === PAGE_LIMIT ? '+' : ''})</h2><ul class="items">${rows.map(trialRow).join('\n')}</ul>` : '',
      `<h2>Browse by condition</h2>${tagList(o.byCondition.slice(0, 24).map(c => ({ href: `/recruiting/conditions/${c.slug}`, label: c.label, count: c.count })))}`,
      `<h2>Browse by medicine</h2>${tagList(o.bySubstance.filter(s => s.substance !== 'Other').map(s => ({ href: `/recruiting/substances/${slugify(s.substance)}`, label: s.substance, count: s.count })))}`,
      `<h2>Browse by state</h2>${tagList(o.byState.map(s => ({ href: `/recruiting/states/${slugify(s.state)}`, label: s.state, count: s.count })))}`,
      `<p><small>Study information comes from ClinicalTrials.gov and is not medical advice. Only the study team can confirm whether you are eligible. Running a study? <a href="/partners">Work with Neuly on recruitment</a>.</small></p>`
    ].join('\n');
    res.send(layout({
      title: `${opts.heading} — Neuly`,
      description,
      path: opts.path,
      jsonLd: itemListLd(opts.heading, description, opts.path, rows)
    }, body, ctx));
  };

  router.get('/recruiting', handle(async (_req, res, ctx) => {
    const snapshot = await data.get();
    const o = snapshot.overview;
    const rows = await spotlights(snapshot.trials, { limit: 12 });
    const description = `${o.recruiting.toLocaleString()} psychedelic and natural-medicine studies are enrolling participants right now, with ${o.notYetRecruiting.toLocaleString()} more opening soon, at ${o.openSites.toLocaleString()} sites in ${o.countries} countries. Find one you could join.`;
    const body = [
      `<div class="kicker">Recruiting now</div>`,
      `<h1>Clinical trials enrolling now</h1>`,
      `<p class="lede">${escapeHtml(description)}</p>`,
      `<p class="gate"><a class="btn" href="/find-a-trial">Find a study you could join</a> Answer a few questions and see the studies that fit — by age, location and what you are looking for help with.</p>`,
      `<h2>Spotlight studies</h2><ul class="items">${rows.map(trialRow).join('\n')}</ul>`,
      `<h2>By condition</h2>${tagList(o.byCondition.map(c => ({ href: `/recruiting/conditions/${c.slug}`, label: c.label, count: c.count })))}`,
      `<h2>By medicine</h2>${tagList(o.bySubstance.filter(s => s.substance !== 'Other').map(s => ({ href: `/recruiting/substances/${slugify(s.substance)}`, label: s.substance, count: s.count })))}`,
      `<h2>By US state</h2>${tagList(o.byState.map(s => ({ href: `/recruiting/states/${slugify(s.state)}`, label: s.state, count: s.count })))}`,
      `<p><small>Study information comes from ClinicalTrials.gov, refreshed hourly, and is not medical advice. Running a study? <a href="/partners">Work with Neuly on recruitment</a>.</small></p>`
    ].join('\n');
    res.send(layout({ title: 'Psychedelic Clinical Trials Recruiting Now — Neuly', description, path: '/recruiting', jsonLd: itemListLd('Clinical trials enrolling now', description, '/recruiting', rows) }, body, ctx));
  }));

  router.get('/recruiting/conditions/:slug', handle(async (req, res, ctx) => {
    const group = conditionGroup(req.params.slug);
    if (!group) return notFound(res, 'Condition', ctx);
    await listing(res, ctx, {
      path: `/recruiting/conditions/${group.slug}`, kicker: 'Recruiting now · by condition',
      heading: `${group.label} Clinical Trials Recruiting Now`, noun: `${group.label.toLowerCase()} studies`.replace(/^ptsd|^ocd/, m => m.toUpperCase()),
      filters: { condition: group.slug }, finderQuery: `condition=${encodeURIComponent(group.slug)}`
    });
  }));

  router.get('/recruiting/substances/:slug', handle(async (req, res, ctx) => {
    const substance = SUBSTANCES.find(s => s !== 'Other' && slugify(s) === req.params.slug);
    if (!substance) return notFound(res, 'Substance', ctx);
    await listing(res, ctx, {
      path: `/recruiting/substances/${req.params.slug}`, kicker: 'Recruiting now · by medicine',
      heading: `${substance} Clinical Trials Recruiting Now`, noun: `${substance} studies`,
      filters: { substance }, finderQuery: `substance=${encodeURIComponent(substance)}`
    });
  }));

  router.get('/recruiting/states/:slug', handle(async (req, res, ctx) => {
    const state = US_STATES.find(s => slugify(s[1]) === req.params.slug);
    if (!state) return notFound(res, 'State', ctx);
    await listing(res, ctx, {
      path: `/recruiting/states/${req.params.slug}`, kicker: 'Recruiting now · by state',
      heading: `Psychedelic Clinical Trials Recruiting in ${state[1]}`, noun: `studies with a site in ${state[1]}`,
      filters: { state: state[1] }, finderQuery: `state=${encodeURIComponent(state[1])}`
    });
  }));

  return router;
}
