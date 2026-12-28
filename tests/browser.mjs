// Opens every built page in Chromium and checks the things a type check can't:
// console errors, dead internal links, sideways scrolling and that the shaders run.
//   pnpm build && pnpm test            (once: pnpm exec playwright install chromium)
//   SCREENSHOTS=some/folder pnpm test  also saves screenshots
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, fileFor, open as openPage } from './open.mjs';

const SHOTS = process.env.SCREENSHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };
const open = (path, options) => openPage(path, options, (problem) => failures.push(problem));

const pages = readdirSync(DIST, { recursive: true })
  .filter((file) => file.endsWith('.html') && file !== '404.html') // a standalone page, checked separately
  .map((file) => `/${file.replace(/index\.html$/, '')}`);

const desktop = { viewport: { width: 1280, height: 800 } };
const phone = { viewport: { width: 360, height: 740 }, hasTouch: true };

for (const path of pages) {
  for (const [size, options] of Object.entries({ desktop, phone })) {
    for (const colorScheme of ['dark', 'light']) {
      const page = await open(path, { ...options, colorScheme });
      const label = `${path} (${size}, ${colorScheme})`;
      const result = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        h1: document.querySelectorAll('h1').length,
        theme: document.documentElement.dataset.theme,
        links: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
      }));
      check(result.overflow <= 0, `${label}: scrolls sideways by ${result.overflow}px`);
      check(result.h1 === 1, `${label}: has ${result.h1} h1 elements`);
      check(result.theme === colorScheme, `${label}: opened in ${result.theme} theme`);
      for (const link of result.links) check(fileFor(link), `${label}: dead link ${link}`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `${path.replace(/\W+/g, '_')}${size}-${colorScheme}.png`), fullPage: path !== '/' || size === 'phone' });
      await page.context().browser().close();
    }
  }
}

// --- 404 page: a standalone title card ---
{
  const page = await open('/404.html', desktop);
  await page.waitForTimeout(2500); // let the text type out
  check(await page.locator('.card').isVisible(), '404: card is not visible');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, '404.png') });
  const loaded = await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((font) => font.load()));
    return [...document.fonts].filter((font) => font.status === 'loaded').length;
  });
  check(loaded === 2, `404: ${loaded} of 2 fonts load`);
  await page.keyboard.press('Tab');
  check(await page.locator('.home').evaluate((link) => link === document.activeElement), '404: no keyboard link home');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, '404-focus.png') });
  await page.locator('.card').click();
  await page.waitForURL('**/');
  check(await page.locator('h1').isVisible(), '404: click does not lead home');
  await page.context().browser().close();
}

// --- Home page effect ---
const frame = (page) => page.locator('.demo canvas').screenshot();
{
  const page = await open('/', desktop);
  check(await page.locator('.demo.is-running').count(), 'demo: did not start');
  const effect = page.locator('[data-control="effect"]');
  const pause = page.locator('[data-control="pause"]');
  check(await effect.textContent() === 'Torus', 'demo: should open on the torus');

  const icon = () => page.evaluate(() => document.querySelector('link[rel="icon"]').href);
  await page.waitForTimeout(600);
  const spinning = await icon();
  await page.waitForTimeout(300);
  check(spinning.startsWith('data:image/png') && spinning !== await icon(), 'favicon: does not move');

  await pause.click();
  const stopped = await icon();
  const still = await frame(page);
  await page.waitForTimeout(300);
  check(still.equals(await frame(page)), 'demo: keeps moving when paused');
  check(stopped === await icon(), 'favicon: keeps moving when paused');
  if (SHOTS) await page.screenshot({ path: join(SHOTS, 'torus.png') });
  await effect.click();
  check(await effect.textContent() === 'Tunnel', 'demo: switch did not show the tunnel');
  const tunnelIcon = await icon();
  check(stopped !== tunnelIcon, 'favicon: does not follow the effect');
  if (SHOTS) for (const [name, url] of Object.entries({ torus: stopped, tunnel: tunnelIcon })) {
    writeFileSync(join(SHOTS, `icon-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  if (SHOTS) await page.screenshot({ path: join(SHOTS, 'tunnel.png') });
  await pause.click();
  await page.waitForTimeout(300);
  check(!still.equals(await frame(page)), 'demo: does not resume');

  await page.locator('.theme-toggle').click();
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.reload();
  check(await page.evaluate(() => document.documentElement.dataset.theme) === theme, 'theme: choice is not remembered');
  await page.context().browser().close();
}
{
  const page = await open('/', { ...desktop, reducedMotion: 'reduce' });
  check(await page.locator('[data-control="pause"]').textContent() === 'Play', 'reduced motion: animation is not paused');
  await page.context().browser().close();
}
{
  const page = await open('/', { ...desktop, javaScriptEnabled: false });
  check(await page.locator('h1').isVisible(), 'no JavaScript: heading is not visible');
  await page.context().browser().close();
}

if (failures.length) {
  console.error([...new Set(failures)].map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${pages.length} pages and the home page effect`);
