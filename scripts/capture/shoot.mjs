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
    ...(process.env.VIDEO_DIR
      ? { recordVideo: { dir: process.env.VIDEO_DIR, size: { width: 390, height: 844 } } }
      : {}),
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
  async room(browser) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/demo?to=${encodeURIComponent('/home')}&speed=3`);
    await wait(2500);
    await page
      .getByTestId('draw-card')
      .nth(Number(process.env.CARD ?? 2))
      .click();
    await wait(3500);
    await shot(page, '20-room-live');
    const buy = page.getByTestId('buy-ticket');
    if (await buy.count()) {
      await buy.click();
      await wait(700);
      await page.getByLabel('5 tickets').click();
      await wait(300);
      await shot(page, '21-room-buy-sheet');
      await page.getByTestId('confirm-buy').click();
      await wait(1400);
      await shot(page, '22-room-bought');
    }
    for (let i = 0; i < 120; i++) {
      const text = await page.locator('body').innerText();
      if (text.includes('The draw starts in')) {
        await shot(page, '23-room-sold-out');
        break;
      }
      await wait(500);
    }
    for (let i = 0; i < 40; i++) {
      const text = await page.locator('body').innerText();
      if (text.includes('DRAWING FROM')) {
        await wait(2200);
        await shot(page, '24-room-drawing');
        break;
      }
      await wait(250);
    }
    for (let i = 0; i < 60; i++) {
      const text = await page.locator('body').innerText();
      if (text.includes('WINNING TICKET') || text.includes('YOU WON')) {
        await wait(600);
        await shot(page, '25-room-winner');
        break;
      }
      await wait(250);
    }
    await ctx.close();
  },
  async seller(browser) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/demo?to=${encodeURIComponent('/create')}&speed=2`);
    await wait(2500);
    await shot(page, '30-create-empty');
    await page.getByTestId('go-live').click();
    await wait(500);
    await shot(page, '31-create-error');
    await page.getByLabel('Demo image watch diver').click();
    await page.getByLabel('Item name').fill('Green-dial diver, 40mm');
    await clickText(page, 'Watches');
    await page.getByLabel('Item value in coins').fill('780');
    await page.getByLabel('Ticket price in coins').fill('5');
    await clickText(page, '200 tickets');
    await wait(500);
    await scrollBy(page, 700);
    await wait(500);
    await shot(page, '32-create-earnings');
    await page.getByTestId('go-live').click();
    await wait(4000);
    await shot(page, '33-host-room');
    await ctx.close();
    await flows.route(browser, '/creator/lena', '34-creator-profile');
    await flows.route(browser, '/creator/lena', '35-creator-profile-scrolled', {
      actions: (p) => scrollBy(p, 700).then(() => wait(600)),
    });
  },
  async money(browser) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/demo?to=${encodeURIComponent('/home')}`);
    await wait(2500);
    await page.getByTestId('draw-card').nth(3).click();
    await wait(2000);
    await page.getByTestId('buy-ticket').click();
    await wait(600);
    await page.getByLabel('10 tickets').click();
    await page.getByTestId('confirm-buy').click();
    await wait(1500);
    await page.getByTestId('room-close').click();
    await wait(1200);
    await page.getByTestId('tab-tickets').click();
    await wait(1200);
    await shot(page, '40-tickets-active');
    await page.getByTestId('tickets-wins').click();
    await wait(800);
    await shot(page, '41-tickets-wins');
    await page.getByLabel(/Open$/).first().click();
    await wait(1500);
    await shot(page, '42-win-detail');
    await scrollBy(page, 600);
    await wait(600);
    await shot(page, '43-win-timeline');
    await page.goBack();
    await wait(800);
    await page.getByTestId('tab-wallet').click();
    await wait(1500);
    await shot(page, '44-wallet');
    await page.getByTestId('add-coins').click();
    await wait(800);
    await shot(page, '45-wallet-add');
    await page.getByTestId('confirm-add-coins').click();
    await wait(1500);
    await shot(page, '46-wallet-added');
    await ctx.close();
  },
  async admin(browser) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/demo?to=${encodeURIComponent('/admin')}&speed=5`);
    await wait(3000);
    await shot(page, '50-admin-dashboard');
    await scrollBy(page, 640);
    await wait(700);
    await shot(page, '51-admin-chart');
    await scrollBy(page, 700);
    await wait(700);
    await shot(page, '52-admin-approvals');
    await page.getByText('Approve', { exact: true }).first().click();
    await wait(1200);
    await shot(page, '53-admin-approved');
    await ctx.close();
  },
  async verify(browser) {
    const { ctx, page } = await newPage(browser);
    await page.goto(`${base}/demo?to=${encodeURIComponent('/tickets')}`);
    await wait(2500);
    await page.getByTestId('tickets-wins').click();
    await wait(600);
    await page.getByLabel(/Open$/).first().click();
    await wait(1200);
    await page.getByLabel('Verify this draw').last().click();
    await wait(1500);
    await shot(page, '60-verify-proof');
    await page.getByTestId('run-verify').click();
    await wait(1600);
    await scrollBy(page, 2000);
    await wait(700);
    await shot(page, '61-verify-result');
    await ctx.close();
    await flows.route(browser, '/more', '62-more');
    await flows.route(browser, '/safer-play', '63-safer-play');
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
  if (only.includes('room')) await flows.room(browser);
  if (only.includes('seller')) await flows.seller(browser);
  if (only.includes('money')) await flows.money(browser);
  if (only.includes('admin')) await flows.admin(browser);
  if (only.includes('verify')) await flows.verify(browser);
  const routes = (process.env.ROUTES ?? '').split(',').filter(Boolean);
  for (const r of routes) {
    const [path, name] = r.split('=');
    await flows.route(browser, path, name);
  }
} finally {
  await browser.close();
}
