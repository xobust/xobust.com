// Regenerates public/og.png, the picture shown when the site is shared.
//   pnpm build && node tests/social-image.mjs
import { writeFileSync } from 'node:fs';
import { open } from './open.mjs';

const page = await open('/', { viewport: { width: 1200, height: 630 }, colorScheme: 'dark', reducedMotion: 'reduce' });
await page.addStyleTag({ content: `
  .nav, .controls, .button { display: none !important; }
  .demo { height: 630px !important; }
  .content { padding-bottom: 64px !important; }` });
await page.locator('.headline').evaluate((heading) => { heading.textContent = 'Alexander Westberg'; });
await page.locator('.lede').evaluate((lede) => { lede.textContent = 'Backend engineer in Stockholm'; });
await page.waitForTimeout(300);
writeFileSync(new URL('../public/og.png', import.meta.url), await page.screenshot());
await page.context().browser().close();
