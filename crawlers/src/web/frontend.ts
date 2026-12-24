import { createHash } from 'crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { transform } from 'esbuild';
import { logger } from '../utils/logger.js';
import { APP_PAGES } from './appPages.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
/** <repo>/web — the frontend source (index.html shell, src/*.jsx, vendor/) */
export const WEB_SRC = join(__dirname, '..', '..', '..', 'web');

export interface BuiltFrontend {
  /** Directory to serve statically */
  dir: string;
  /** The HTML shell (SPA fallback) */
  index: string;
  /** Public path of the compiled bundle, e.g. /assets/app.3f9c1a2b.js */
  appJs: string;
  bytes: number;
}

/**
 * Compile the frontend: web/src/*.jsx are concatenated in filename order
 * (they share one scope, like the single script they were split from),
 * compiled from JSX and minified into one fingerprinted bundle.
 *
 * This replaces compiling JSX in the browser with Babel on every page load
 * — a ~2.8 MB compiler download plus a few hundred milliseconds of work on
 * each visit — with a one-off sub-second step at server start.
 */
export async function buildFrontend(options: { srcDir?: string; outDir?: string; minify?: boolean } = {}): Promise<BuiltFrontend> {
  const srcDir = options.srcDir ?? WEB_SRC;
  const outDir = options.outDir ?? join(srcDir, 'dist');
  const started = Date.now();

  const parts = readdirSync(join(srcDir, 'src')).filter(f => f.endsWith('.jsx')).sort();
  if (parts.length === 0) throw new Error(`No frontend sources in ${join(srcDir, 'src')}`);
  const source = parts.map(f => `// ---- ${f} ----\n${readFileSync(join(srcDir, 'src', f), 'utf-8')}`).join('\n');

  const result = await transform(source, {
    loader: 'jsx',
    jsx: 'transform',
    format: 'iife',
    target: 'es2019',
    minify: options.minify ?? true,
    legalComments: 'none',
    define: { APP_PAGES: JSON.stringify(APP_PAGES) },
    sourcefile: 'app.jsx'
  });
  for (const warning of result.warnings) logger.warn(`[frontend] ${warning.text}`);

  const hash = createHash('sha256').update(result.code).digest('hex').slice(0, 10);
  const appJs = `/assets/app.${hash}.js`;

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'assets'), { recursive: true });
  writeFileSync(join(outDir, 'assets', `app.${hash}.js`), result.code);
  if (existsSync(join(srcDir, 'vendor'))) cpSync(join(srcDir, 'vendor'), join(outDir, 'vendor'), { recursive: true });
  if (existsSync(join(srcDir, 'public'))) cpSync(join(srcDir, 'public'), outDir, { recursive: true });

  const shell = readFileSync(join(srcDir, 'index.html'), 'utf-8');
  if (!shell.includes('%APP_JS%')) throw new Error('web/index.html is missing the %APP_JS% placeholder');
  const index = join(outDir, 'index.html');
  writeFileSync(index, shell.replace(/%APP_JS%/g, appJs));

  logger.info(`[frontend] Built ${parts.length} source files → ${appJs} (${Math.round(result.code.length / 1024)} KB) in ${Date.now() - started}ms`);
  return { dir: outDir, index, appJs, bytes: result.code.length };
}

/**
 * Build the frontend for serving. Returns null (API-only mode) when this
 * checkout has no web/ directory; a broken build is fatal, so a syntax
 * error fails the deploy instead of shipping a blank page.
 */
export async function webRoot(): Promise<BuiltFrontend | null> {
  if (!existsSync(join(WEB_SRC, 'index.html'))) {
    logger.warn(`[frontend] ${WEB_SRC} not found — serving the API only`);
    return null;
  }
  return buildFrontend();
}

// `npm run build:web`
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildFrontend().catch(error => {
    logger.error(`[frontend] Build failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  });
}
