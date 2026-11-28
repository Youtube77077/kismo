import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const base = process.env.BASE_URL ?? 'http://localhost:8081';
const out = process.env.OUT_DIR ?? 'screenshots';
const scale = Number(process.env.SCALE ?? 2);
const only = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function scrollBy(page, dy) {
  await page.evaluate((amount) => {
    const els = [...document.querySelectorAll('div')].filter((el) => {
      const s = getComputedStyle(el);
      return (
        (s.overflowY === 'auto' || s.overflowY === 'scroll') &&
        el.scrollHeight > el.clientHeight + 10 &&
        el.clientHeight > 300
      );
    });
    els.sort((a, b) => b.clientHeight - a.clientHeight);
    if (els[0]) els[0].scrollBy(0, amount);
  }, dy);
}

async function newPage(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: scale,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  return { ctx, page };
}

async function shot(page, name) {
  await page.screenshot({ path: join(out, `${name}.png`) });
  console.log('saved', name);
}

async function clickText(page, text) {
  await page.getByText(text, { exact: true }).first().click();
}

const flows = {
  async onboarding(browser) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/onboarding`);
    await wait(2500);
    await shot(page, '01-intro-1');
    await page.getByTestId('onboarding-next').click();
    await wait(900);
    await shot(page, '02-intro-2');
    await page.getByTestId('onboarding-next').click();
    await wait(900);
    await shot(page, '03-intro-3');
    await page.getByTestId('onboarding-next').click();
    await wait(700);
    await shot(page, '04-age-gate');
    await clickText(page, 'I’m 18 or older'.replace('I’m', 'I confirm I’m'));
    await page.getByTestId('onboarding-continue').click();
    await wait(600);
    await clickText(page, 'Watches');
    await clickText(page, 'Sneakers');
    await clickText(page, 'Cards');
    await wait(300);
    await shot(page, '05-interests');
    await page.getByTestId('onboarding-continue').click();
    await wait(600);
    await clickText(page, 'A bit of both');
    await shot(page, '06-goal');
    await page.getByTestId('onboarding-continue').click();
    await wait(600);
    await page.getByLabel('Your first name').fill('Alex');
    await shot(page, '07-name');
    await page.getByTestId('onboarding-continue').click();
    await wait(900);
    await shot(page, '08-all-set');
    await page.getByTestId('onboarding-continue').click();
    await wait(1500);
    await shot(page, '09-home');
    await scrollBy(page, 900);
    await wait(800);
    await shot(page, '10-home-scrolled');
    await scrollBy(page, 2600);
    await wait(800);
    await shot(page, '11-home-soon');
    await ctx.close();
  },
  async route(browser, path, name, { delay = 2000, actions } = {}) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/demo?to=${encodeURIComponent(path)}`);
    await wait(delay);
    if (actions) await actions(page);
    await shot(page, name);
    await ctx.close();
  },
};

const browser = await chromium.launch();
try {
  if (!only.length || only.includes('onboarding')) await flows.onboarding(browser);
  const routes = (process.env.ROUTES ?? '').split(',').filter(Boolean);
  for (const r of routes) {
    const [path, name] = r.split('=');
    await flows.route(browser, path, name);
  }
} finally {
  await browser.close();
}
