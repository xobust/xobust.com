// Opens a page from dist/ in Chromium by answering its requests from disk, so no web server is needed.
import { chromium } from 'playwright';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

export const DIST = new URL('../dist/', import.meta.url).pathname;
const ORIGIN = 'https://xobust.test';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.woff2': 'font/woff2', '.png': 'image/png' };

export function fileFor(path) {
  let file = join(DIST, decodeURIComponent(path));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  return existsSync(file) ? file : null;
}

/** Each page gets its own browser, so this also works with CHROMIUM_ARGS=--single-process. */
export async function open(path, options, onProblem = console.error) {
  const browser = await chromium.launch({ args: process.env.CHROMIUM_ARGS?.split(' ') });
  const context = await browser.newContext(options);
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) { onProblem(`${path}: external request to ${url.origin}`); return route.abort(); }
    const file = fileFor(url.pathname);
    if (!file) return route.fulfill({ status: 404, body: 'missing' });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? 'application/octet-stream' });
  });
  const page = await context.newPage();
  page.on('console', (message) => { if (message.type() === 'error') onProblem(`${path}: ${message.text()}`); });
  page.on('pageerror', (error) => onProblem(`${path}: ${error.message}`));
  await page.goto(ORIGIN + path, { waitUntil: 'load' });
  if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready);
  return page;
}
