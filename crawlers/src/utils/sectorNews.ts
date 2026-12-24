import type { NewsItem } from '../models/types.js';

/**
 * Diversified companies tracked because they sponsor a relevant trial
 * (mostly ketamine/esketamine). Almost everything written about them is
 * unrelated to this sector, so their name alone does not make a headline
 * relevant, and their routine SEC filings are not sector news.
 */
const DIVERSIFIED = /\b(?:astra\s?zeneca|johnson (?:&|and) johnson|janssen|novartis|pfizer|merck|eli lilly|abbvie|allergan|otsuka|takeda|bayer|glaxo\s?smith\s?kline|gsk|roche|genentech|sanofi|bristol[- ]myers|boehringer|gilead|amgen|biogen|teva|viatris|hikma|baxter|fresenius)\b/i;

const PSYCHEDELIC_HEADLINE = /psychedelic|hallucinogen|entheogen|plant medicine|natural medicine|magic mushroom|microdos/i;

export function isDiversifiedCompany(name: string): boolean {
  return DIVERSIFIED.test(name);
}

/** Is this item about the sector, or only about a company that touches it? */
export function isSectorNews(item: Pick<NewsItem, 'title' | 'category' | 'companies' | 'substances'>): boolean {
  if (PSYCHEDELIC_HEADLINE.test(item.title)) return true;
  if ((item.companies ?? []).some(name => !isDiversifiedCompany(name))) return true;
  // Filings carry the company's substances, not the document's
  return item.category !== 'SEC Filing' && (item.substances?.length ?? 0) > 0;
}
