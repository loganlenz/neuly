import { siteUrl } from '../utils/siteUrl.js';

/**
 * The client-side app's pages: one list shared by the server (which routes
 * exist, what goes in <head>) and the browser bundle (document.title on
 * navigation; injected as APP_PAGES by frontend.ts).
 *
 * The '/' entry must match the defaults in web/index.html, which Netlify
 * serves without passing through this server.
 */
export interface AppPage {
  title: string;
  description?: string;
  /** Personal, operator and members-only pages: kept out of search engines */
  noindex?: boolean;
}

export const APP_PAGES: Record<string, AppPage> = {
  '/': {
    title: 'Neuly — Natural Medicine Research Platform',
    description: 'Neuly tracks clinical trials, companies, papers and policy in psychedelic and natural medicine — and helps people find studies that are recruiting near them.'
  },
  '/find-a-trial': { title: 'Find a Psychedelic Clinical Trial Near You — Neuly', description: 'Answer a few questions and see the psychedelic and natural-medicine studies that are enrolling now and could fit you. Nothing is saved unless you ask.' },
  '/pricing': { title: 'Plans & Pricing — Neuly', description: 'Free to explore. Pro and Enterprise plans add full history, datasets, exports and the REST API for psychedelic-medicine data.' },
  '/partners': { title: 'For Clinics & Study Teams — Neuly', description: 'Claim your clinic, company or study on Neuly, see who is looking at it and hear from people who want to take part.' },
  '/live': { title: 'Industry Live: News, Filings & Trial Updates — Neuly', description: 'News, SEC filings, trial status changes, bills and funding rounds in psychedelic medicine as they happen.', noindex: true },
  '/research': { title: 'Psychedelic Research Papers — Neuly', description: 'Search journal papers and preprints on psilocybin, MDMA, ketamine, ibogaine and other natural medicines.', noindex: true },
  '/studies': { title: 'Psychedelic Clinical Studies — Neuly', description: 'Every psychedelic and natural-medicine study on ClinicalTrials.gov: status, phase, sponsor, sites and results.', noindex: true },
  '/companies': { title: 'Psychedelic Medicine Companies — Neuly', description: 'Public and private companies in psychedelic and natural medicine, with leadership, filings, funding and trials.', noindex: true },
  '/people': { title: 'People in Psychedelic Medicine — Neuly', description: 'Researchers, clinicians and executives in psychedelic and natural medicine, and the work they are linked to.', noindex: true },
  '/care': { title: 'Legal Psychedelic Care Directory — Neuly', description: 'Licensed psilocybin service centers, ketamine clinics and research centers that operate under existing law.', noindex: true },
  '/jobs': { title: 'Jobs in Psychedelic Medicine — Neuly', description: 'Open roles at companies working in psychedelic and natural medicine.', noindex: true },
  '/events': { title: 'Psychedelic Medicine Events — Neuly', description: 'Conferences, webinars and workshops in psychedelic and natural medicine.', noindex: true },
  '/education': { title: 'Psychedelic Therapy Courses — Neuly', description: 'Training programs and courses for therapists and practitioners.', noindex: true },
  '/datasets': { title: 'Datasets — Neuly', noindex: true },
  '/dashboard': { title: 'Dashboard — Neuly', noindex: true },
  '/account': { title: 'Account — Neuly', noindex: true },
  '/admin': { title: 'Admin — Neuly', noindex: true },
  '/recruiting-console': { title: 'Recruiting Console — Neuly', noindex: true },
  '/reset-password': { title: 'Reset Your Password — Neuly', noindex: true }
};

const SHARED_DATASET: AppPage = { title: 'Shared Dataset — Neuly', noindex: true };

/** The app page at a path, or undefined when the app has no such page */
export function appPageFor(path: string): AppPage | undefined {
  const clean = path.replace(/\/+$/, '') || '/';
  if (/^\/datasets\/shared\/[^/]+$/.test(clean)) return SHARED_DATASET;
  return Object.hasOwn(APP_PAGES, clean) ? APP_PAGES[clean] : undefined;
}

const escapeAttr = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PAGE_META = /<!--page-meta-->[\s\S]*?<!--\/page-meta-->/;

/** Fill the shell's page-specific <head> block for one route */
export function renderShell(shell: string, path: string, page: AppPage): string {
  const title = escapeAttr(page.title);
  const description = page.description && escapeAttr(page.description);
  const url = escapeAttr(`${siteUrl()}${path.replace(/\/+$/, '') || '/'}`);
  const tags = [
    `<title>${title}</title>`,
    description && `<meta name="description" content="${description}">`,
    page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    `<meta property="og:title" content="${title}">`,
    description && `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url}">`
  ].filter(Boolean);
  return shell.replace(PAGE_META, () => tags.join('\n  '));
}
