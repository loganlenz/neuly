import { describe, expect, it } from 'vitest';
import { XMLParser } from 'fast-xml-parser';
import { DiffEngine } from '../core/DiffEngine.js';
import { removalScope } from '../orchestrator.js';
import type { CareProvider, CrawledData, JobPosting, ResearchPaper } from '../models/types.js';
import { isSectorNews } from '../utils/sectorNews.js';
import { isPsychedelicText } from '../utils/substances.js';
import { stripMarkup } from '../utils/text.js';
import { CareCrawler } from './CareCrawler.js';
import { PubMedCrawler } from './PubMedCrawler.js';

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

describe('PubMed records', () => {
  it('parses an article with numeric ids, markup and attributed keywords', () => {
    const crawler = new PubMedCrawler();
    const parser = (crawler as unknown as { parser?: XMLParser; xmlParser?: XMLParser });
    const xml = `<PubmedArticle><MedlineCitation><PMID Version="1">38000001</PMID><Article>
      <Journal><Title>J Test</Title><JournalIssue><PubDate><Year>2024</Year></PubDate></JournalIssue></Journal>
      <ArticleTitle>Effects of <i>Psilocybe</i> psilocybin &amp; 5-HT<sub>2A</sub> binding (p&lt;0.05)</ArticleTitle>
      <Abstract><AbstractText Label="METHODS">A <b>trial</b>.</AbstractText></Abstract>
      <AuthorList><Author><LastName>Doe</LastName><ForeName>J</ForeName></Author></AuthorList>
      <PublicationTypeList><PublicationType UI="D016428">Journal Article</PublicationType></PublicationTypeList></Article>
      <KeywordList><Keyword MajorTopicYN="N">psilocybin</Keyword></KeywordList></MedlineCitation></PubmedArticle>`;
    const article = (parser.parser ?? parser.xmlParser)!.parse(xml).PubmedArticle;
    const paper = crawler.transform(article) as ResearchPaper;
    expect(paper.pmid).toBe('38000001');
    expect(paper.title).toBe('Effects of Psilocybe psilocybin & 5-HT2A binding (p<0.05)');
    expect(paper.abstract).toContain('A trial.');
    expect(paper.keywords).toEqual(['psilocybin']);
    expect(paper.substances).toContain('Psilocybin');
  });
});

describe('stripMarkup', () => {
  it('removes publisher tags, decodes entities and keeps comparisons', () => {
    expect(stripMarkup('<h4>Background</h4>LSD<sup>25</sup> in <i>n</i> = 5, p<0.05 &amp; q>1 &#8211; end')).toBe('Background LSD25 in n = 5, p<0.05 & q>1 – end');
  });
});

describe('isPsychedelicText', () => {
  it('keeps field papers that name no substance and drops the rest', () => {
    expect(isPsychedelicText('Research on psychedelics moves into the mainstream')).toBe(true);
    expect(isPsychedelicText('Vasovagal syncope in children')).toBe(false);
  });
});

describe('isSectorNews', () => {
  const item = (title: string, companies: string[] = [], substances: string[] = [], category = 'News') =>
    isSectorNews({ title, companies, substances, category } as Parameters<typeof isSectorNews>[0]);

  it('drops headlines that are only about a diversified drug maker', () => {
    expect(item('AstraZeneca raises full-year guidance', ['AstraZeneca'])).toBe(false);
    expect(item('Current report (8-K)', ['Johnson & Johnson'], ['Ketamine'], 'SEC Filing')).toBe(false);
  });
  it('keeps them when the item is about the sector', () => {
    expect(item('Johnson & Johnson esketamine approved as monotherapy', ['Johnson & Johnson'], ['Ketamine'])).toBe(true);
    expect(item('COMPASS Pathways names new CFO', ['COMPASS Pathways'])).toBe(true);
    expect(item('States weigh psychedelic therapy bills')).toBe(true);
  });
});

describe('change events for papers', () => {
  const paper = (publicationDate: string) => ({ id: 'p1', title: 'T', authors: [], substances: ['LSD'], publicationDate, crawledAt: daysAgo(0) }) as unknown as ResearchPaper;
  it('announces new papers, not the back catalogue', () => {
    const engine = new DiffEngine();
    expect(engine.diff('research_papers', [], [paper(daysAgo(10).slice(0, 10))])).toHaveLength(1);
    expect(engine.diff('research_papers', [], [paper('2009-05-01')])).toHaveLength(0);
  });
});

describe('job removals', () => {
  const job = (source: string, seen: string) => ({ id: source, title: 'R', company: 'C', source, crawledAt: seen }) as unknown as JobPosting;
  const stats = { total: 0, successful: 0, failed: 1, duration: 0 };
  const scope = removalScope({ success: false, coveredSources: new Set(['Lever - A']), stats }) as (i: CrawledData) => boolean;

  it('removes only where the board answered, or after two weeks unseen', () => {
    expect(scope(job('Lever - A', daysAgo(1)))).toBe(true);
    expect(scope(job('Lever - B', daysAgo(1)))).toBe(false);
    expect(scope(job('Lever - B', daysAgo(20)))).toBe(true);
  });
  it('is all-or-nothing for crawls without per-source coverage', () => {
    expect(removalScope({ success: true, stats })).toBe(true);
    expect(removalScope({ success: false, stats })).toBe(false);
  });
});

describe('Oregon licensees', () => {
  const transform = (record: Record<string, unknown>) =>
    (new CareCrawler() as unknown as { transformOregon(r: unknown): CareProvider | null }).transformOregon(record);
  const base = { licenseType: 'Service Center', licenseName: 'Test Center', licenseNumber: 'SC-1', directoryWebsite: 'https://test.example', directoryPhone: '555-0100', directoryEmail: 'a@test.example' };

  it('publishes contact details only with the licensee’s consent', () => {
    const quiet = JSON.stringify(transform({ ...base, directoryConsentWebsite: false }));
    expect(quiet).toContain('Test Center');
    expect(quiet).not.toMatch(/test\.example|555-0100/);
    const open = JSON.stringify(transform({ ...base, directoryConsentWebsite: true, directoryConsentPhone: true }));
    expect(open).toMatch(/test\.example/);
    expect(open).toMatch(/555-0100/);
    expect(open).not.toMatch(/a@test/);
  });
});
