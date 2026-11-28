import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const base = process.env.BASE_URL ?? 'http://localhost:8081';
const out = process.env.OUT_DIR ?? 'screenshots';
const scale = Number(process.env.SCALE ?? 2);
const themes = (process.env.THEMES ?? 'dark').split(',');
mkdirSync(out, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const routes = [
  ['/home', 'home'],
  ['/categories', 'categories'],
  ['/category/shoes', 'category'],
  ['/lives', 'live'],
  ['/activity', 'activity'],
  ['/profile', 'profile'],
  ['/settings/cards', 'cards'],
  ['/settings/currency', 'currency'],
  ['/safer-play', 'advanced-settings'],
  ['/seller/apply', 'become-seller'],
  ['/cashout', 'cash-out'],
  ['/create', 'start-selling'],
  ['/admin', 'admin'],
  ['/creator/lena', 'creator'],
];

const browser = await chromium.launch();

async function open(theme) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: scale,
    isMobile: true,
    hasTouch: true,
    colorScheme: theme,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  return { ctx, page };
}

async function shot(page, name) {
  await page.screenshot({ path: join(out, `${name}.png`) });
  console.log('saved', name);
}

try {
  for (const theme of themes) {
    const t = themes.length > 1 ? `-${theme}` : '';
    {
      const { ctx, page } = await open(theme);
      await page.goto(`${base}/onboarding`);
      await wait(3500);
      await shot(page, `01-welcome${t}`);
      await page.getByTestId('onboarding-start').click();
      await wait(700);
      await page.getByTestId('birthdate-day').click();
      await page.getByTestId('birthdate-day-12').click();
      await page.getByTestId('birthdate-month').click();
      await page.getByTestId('birthdate-month-4').click();
      await page.getByTestId('birthdate-year').click();
      await page.getByTestId('birthdate-year-1996').click();
      await page.getByTestId('age-agree').click();
      await wait(300);
      await shot(page, `02-age${t}`);
      await page.getByTestId('onboarding-continue').click();
      await wait(700);
      await shot(page, `03-country${t}`);
      await page.getByTestId('onboarding-continue').click();
      await wait(700);
      await page.getByTestId('interest-shoes').click();
      await page.getByTestId('interest-music').click();
      await shot(page, `04-interests${t}`);
      await ctx.close();
    }
    let i = 10;
    for (const [route, name] of routes) {
      const { ctx, page } = await open(theme);
      await page.goto(
        `${base}/demo?to=${encodeURIComponent(route)}&theme=${theme}&seller=${route === '/create' ? 1 : 0}`,
      );
      await wait(4000);
      if (route === '/lives') {
        await shot(page, `${i++}-how-it-works${t}`);
        await page.getByTestId('guide-close').first().click();
        await wait(500);
      }
      await shot(page, `${i++}-${name}${t}`);
      if (route === '/lives') {
        await page.getByTestId('buy-ticket-more').first().click();
        await wait(600);
        await shot(page, `${i++}-buy-more${t}`);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
