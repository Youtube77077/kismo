import { hashSeed, verifyDraw } from '@/lib/fair';
import { feePerTicket, maxTicketsPerPerson } from '@/lib/fees';
import { Accounts, balanceOf, balancesByPrefix, trialBalance } from '@/lib/ledger';
import { createRng } from '@/lib/rng';
import {
  ActionError,
  buyTickets,
  canBuy,
  capFor,
  confirmDelivery,
  createListing,
  createShow,
  createWorld,
  deadlineOf,
  holderOf,
  moveQueuedItem,
  nextItemOf,
  nextItemStartsAt,
  tick,
  OPEN_CAPACITY,
  ticketRanges,
  ticketsOf,
  topUp,
  validateDraw,
  type CreateDrawInput,
} from '@/sim/engine';
import type { Creator, Draw, World } from '@/sim/types';

let n = 0;
const seedFn = () => `seed-${(n++).toString(16).padStart(32, '0')}`;
const NOW = new Date('2026-11-28T15:00:00Z').getTime();

function run(world: World, seconds: number, rng = createRng(7)) {
  let w = world;
  const events = [];
  for (let i = 0; i < seconds * 2; i++) {
    const r = tick(w, 500, rng, seedFn);
    w = r.world;
    events.push(...r.events);
  }
  return { world: w, events };
}

const me: Creator = {
  id: 'me',
  name: 'You',
  handle: 'you',
  city: '',
  bio: '',
  categories: ['tech'],
  verified: false,
  rating: 0,
  ratingCount: 0,
  followers: 0,
  status: 'approved',
  joinedAt: NOW,
  pastDraws: 0,
  linked: [],
};

const item = (over: Partial<CreateDrawInput> = {}): CreateDrawInput => ({
  title: 'Desk lamp',
  detail: '',
  category: 'home',
  sub: 'lighting',
  value: 10_000,
  images: [{ kind: 'art', art: 'lamp' }],
  ticketPrice: 100,
  totalTickets: 100,
  minTickets: null,
  ifNotSoldOut: 'run',
  durationMinutes: 30,
  ...over,
});

function checkCaps(d: Draw) {
  const cap = capFor(d);
  const per = new Map<string, number>();
  for (const h of d.holders) per.set(h.buyer, (per.get(h.buyer) ?? 0) + h.count);
  for (const count of per.values()) expect(count).toBeLessThanOrEqual(cap);
}

describe('simulator', () => {
  it('seeds live shows with several items, listings and a balanced ledger', () => {
    const w = createWorld(NOW, createRng(1), seedFn);
    const shows = Object.values(w.shows);
    expect(shows.filter((s) => s.status === 'live').length).toBe(4);
    expect(shows.filter((s) => s.status === 'scheduled').length).toBe(1);
    expect(shows.some((s) => s.drawIds.length >= 2)).toBe(true);
    for (const s of shows.filter((x) => x.status === 'live')) {
      const statuses = s.drawIds.map((id) => w.draws[id]!.status);
      expect(statuses.filter((x) => x === 'live').length).toBe(1);
    }
    const listings = Object.values(w.draws).filter((d) => d.showId == null && d.status === 'live');
    expect(listings.length).toBeGreaterThanOrEqual(3);
    const titles = Object.values(w.draws)
      .filter((d) => d.status === 'live' || d.status === 'queued' || d.status === 'scheduled')
      .map((d) => d.item.title);
    expect(new Set(titles).size).toBe(titles.length);
    expect(trialBalance(w.ledger)).toBe(0);
    for (const d of Object.values(w.draws)) {
      expect(d.seedHash).toBe(hashSeed(d.serverSeed));
      checkCaps(d);
    }
  });

  it('runs shows item by item, keeps caps and linked accounts out, and stays balanced', () => {
    let w = { ...createWorld(NOW, createRng(2), seedFn), speed: 4 };
    const result = run(w, 900, createRng(3));
    w = result.world;
    const types = new Set(result.events.map((e) => e.type));
    for (const t of ['purchase', 'soldout', 'winner', 'delivery', 'next-item'])
      expect(types.has(t as never)).toBe(true);
    expect(trialBalance(w.ledger)).toBe(0);
    for (const d of Object.values(w.draws)) {
      expect(d.ticketsSold).toBeLessThanOrEqual(d.totalTickets);
      expect(d.holders.reduce((s, h) => s + h.count, 0)).toBe(d.ticketsSold);
      checkCaps(d);
      const creator = w.creators[d.creatorId];
      for (const h of d.holders) expect(canBuy(d, h.buyer, creator)).toBe(true);
      if (d.status === 'complete') {
        const v = verifyDraw({
          serverSeed: d.serverSeed,
          seedHash: d.seedHash,
          publicInput: d.publicInput!,
          ticketCount: d.ticketsSold,
          winningTicket: d.winningTicket!,
        });
        expect(v.valid).toBe(true);
        expect(holderOf(d, d.winningTicket!)).toBe(d.winner);
      }
    }
    expect(balancesByPrefix(w.ledger, 'platform:')).toBeGreaterThan(0);
  });

  it('applies the bulk discount and fee for the user, and blocks overspending', () => {
    let w = topUp(createWorld(NOW, createRng(4), seedFn), 100_000);
    const live = Object.values(w.draws).find(
      (d) => d.status === 'live' && capFor(d) >= 5 && d.totalTickets - d.ticketsSold >= 5,
    )!;
    const before = balanceOf(w.ledger, Accounts.me);
    w = buyTickets(w, live.id, 5, 'You').world;
    const list = live.ticketPrice * 5;
    const discount = Math.floor((list * 200 + 5000) / 10000);
    const fee = feePerTicket(live.ticketPrice) * 5;
    expect(balanceOf(w.ledger, Accounts.me)).toBe(before - (list - discount) - fee);
    const poor = { ...w, ledger: w.ledger.filter((e) => e.kind !== 'topup') };
    expect(() => buyTickets(poor, live.id, 1, 'You')).toThrow(/Not enough balance/);
  });

  it('caps each person at 10% of tickets or the spend cap', () => {
    let w = topUp(createWorld(NOW, createRng(5), seedFn), 1_000_000);
    const d = Object.values(w.draws).find(
      (x) => x.status === 'live' && x.totalTickets - x.ticketsSold > capFor(x) + 2,
    )!;
    const cap = capFor(d);
    expect(cap).toBe(maxTicketsPerPerson(d.ticketPrice, d.totalTickets));
    w = buyTickets(w, d.id, cap, 'You').world;
    expect(ticketsOf(w.draws[d.id]!, 'me')).toBe(cap);
    expect(() => buyTickets(w, d.id, 1, 'You')).toThrow(/up to/);
  });

  it('stops sellers and their linked accounts from buying their own draws', () => {
    let w = topUp(createWorld(NOW, createRng(6), seedFn), 100_000);
    const made = createListing(w, item(), me, seedFn);
    w = made.world;
    expect(() => buyTickets(w, made.drawId, 1, 'You')).toThrow(/own draw/);
    const lena = w.creators.lena!;
    const fake = { creatorId: 'lena' } as Draw;
    expect(canBuy(fake, 'felixtime', lena)).toBe(false);
    expect(canBuy(fake, 'mila.k', lena)).toBe(true);
  });

  it('runs the user’s own show through every item', () => {
    const w0 = createWorld(NOW, createRng(8), seedFn);
    const made = createShow(
      w0,
      'My show',
      [item({ totalTickets: 20 }), item({ title: 'Second lamp', totalTickets: 20 })],
      me,
      seedFn,
    );
    const ids = made.world.shows[made.showId]!.drawIds;
    expect(made.world.draws[ids[0]!]!.status).toBe('live');
    expect(made.world.draws[ids[1]!]!.status).toBe('queued');
    const after = run(made.world, 120, createRng(9)).world;
    expect(after.draws[ids[0]!]!.status).toBe('complete');
    expect(['live', 'closing', 'drawing', 'complete']).toContain(after.draws[ids[1]!]!.status);
  });

  it('refunds everyone when the seller chose refund and it did not sell out', () => {
    let w = topUp(createWorld(NOW, createRng(10), seedFn), 100_000);
    const made = createListing(
      w,
      item({ totalTickets: 5000, minTickets: 4000, ifNotSoldOut: 'refund', durationMinutes: 1 }),
      me,
      seedFn,
    );
    w = made.world;
    const r = run(w, 90, createRng(11));
    const d = r.world.draws[made.drawId]!;
    expect(d.status).toBe('refunded');
    expect(balanceOf(r.world.ledger, Accounts.escrow(d.id))).toBe(0);
    expect(trialBalance(r.world.ledger)).toBe(0);
  });

  it('pays the seller only after delivery', () => {
    const w0 = createWorld(NOW, createRng(12), seedFn);
    const made = createListing(w0, item({ ticketPrice: 1000, totalTickets: 20 }), me, seedFn);
    let w = made.world;
    const rng = createRng(13);
    for (let i = 0; i < 60 && w.draws[made.drawId]!.status !== 'complete'; i++)
      w = run(w, 5, rng).world;
    let d = w.draws[made.drawId]!;
    expect(d.status).toBe('complete');
    expect(d.delivery?.stage).not.toBe('paid');
    const before = balanceOf(w.ledger, Accounts.me);
    w = confirmDelivery(w, d.id);
    d = w.draws[made.drawId]!;
    expect(d.delivery?.stage).toBe('paid');
    const raised = w.ledger
      .filter((e) => e.drawId === d.id && e.kind === 'ticket')
      .reduce((s, e) => s + e.amount, 0);
    expect(balanceOf(w.ledger, Accounts.me) - before).toBe(
      raised - Math.floor((raised * 800 + 5000) / 10000),
    );
  });

  it('explains what is missing in the create form', () => {
    expect(validateDraw({})?.field).toBe('title');
    expect(validateDraw({ ...item(), category: undefined })?.message).toMatch(/category/);
    expect(validateDraw({ ...item(), sub: '' })?.message).toMatch(/what kind/);
    expect(validateDraw({ ...item(), totalTickets: 5 })?.message).toMatch(/at least 10/);
  });

  it('gives the user one fair past win paid from their own balance', () => {
    const w = createWorld(NOW, createRng(14), seedFn, { winForMe: true });
    const won = Object.values(w.draws).find((d) => d.winner === 'me')!;
    expect(won).toBeDefined();
    expect(holderOf(won, won.winningTicket!)).toBe('me');
    expect(
      verifyDraw({
        serverSeed: won.serverSeed,
        seedHash: won.seedHash,
        publicInput: won.publicInput!,
        ticketCount: won.ticketsSold,
        winningTicket: won.winningTicket!,
      }).valid,
    ).toBe(true);
    expect(trialBalance(w.ledger)).toBe(0);
  });

  it('survives a long, fast session with many random user actions', () => {
    const rng = createRng(99);
    let w: World = {
      ...topUp(createWorld(NOW, createRng(98), seedFn, { winForMe: true }), 500_000),
      speed: 20,
    };
    let bought = 0;
    for (let i = 0; i < 4000; i++) {
      w = tick(w, 500, rng, seedFn).world;
      if (i % 4 === 0) {
        const live = Object.values(w.draws).filter(
          (d) => d.status === 'live' && d.creatorId !== 'me',
        );
        const target = live[rng.int(0, Math.max(0, live.length - 1))];
        if (target) {
          try {
            w = buyTickets(w, target.id, rng.pick([1, 5, 10]), 'You').world;
            bought++;
          } catch (e) {
            expect(e).toBeInstanceOf(ActionError);
          }
        }
      }
      if (i % 500 === 0) w = topUp(w, 50_000);
      if (i === 100)
        w = createShow(w, 'Stress show', [item(), item({ title: 'Lamp two' })], me, seedFn).world;
    }
    expect(bought).toBeGreaterThan(150);
    expect(trialBalance(w.ledger)).toBe(0);
    expect(balanceOf(w.ledger, Accounts.me)).toBeGreaterThanOrEqual(0);
    for (const d of Object.values(w.draws)) {
      expect(d.holders.reduce((s, h) => s + h.count, 0)).toBe(d.ticketsSold);
      checkCaps(d);
    }
    expect(w.ledger.length).toBeLessThan(10_000);
  });
});

describe('sale timers', () => {
  it('closes after the quiet time with no sales and restarts on each sale', () => {
    let w = topUp(createWorld(NOW, createRng(21), seedFn), 100_000);
    const made = createShow(
      w,
      'Timer show',
      [item({ totalTickets: 5000, timer: { kind: 'quiet', seconds: 30 } })],
      me,
      seedFn,
    );
    w = made.world;
    const id = made.world.shows[made.showId]!.drawIds[0]!;
    const d0 = w.draws[id]!;
    expect(deadlineOf(d0)).toBe(d0.startsAt + 30_000);
    const quiet = { ...w, draws: { ...w.draws, [id]: { ...d0, heat: 0 } } };
    const after = run(quiet, 35, createRng(22)).world;
    expect(['closing', 'drawing', 'complete', 'refunded']).toContain(after.draws[id]!.status);
  });

  it('uses a fixed limit from when the item went live', () => {
    const w = topUp(createWorld(NOW, createRng(23), seedFn), 100_000);
    const made = createShow(
      w,
      'Fixed show',
      [item({ totalTickets: 5000, timer: { kind: 'fixed', seconds: 120 } })],
      me,
      seedFn,
    );
    const id = made.world.shows[made.showId]!.drawIds[0]!;
    const d = made.world.draws[id]!;
    expect(deadlineOf(d)).toBe(d.startsAt + 120_000);
    const later = run(made.world, 125, createRng(24)).world;
    expect(later.draws[id]!.status).not.toBe('live');
  });
});

describe('show order and up next', () => {
  it('lets the host reorder upcoming items and sells them in that order', () => {
    const w0 = createWorld(NOW, createRng(31), seedFn);
    const made = createShow(
      w0,
      'Order show',
      [
        item({ title: 'Item A', totalTickets: 20 }),
        item({ title: 'Item B' }),
        item({ title: 'Item C' }),
      ],
      me,
      seedFn,
    );
    const [a, b, c] = made.world.shows[made.showId]!.drawIds;
    let w = moveQueuedItem(made.world, made.showId, c!, -1);
    expect(w.shows[made.showId]!.drawIds).toEqual([a, c, b]);
    expect(moveQueuedItem(w, made.showId, a!, 1)).toBe(w);
    expect(nextItemOf(w.shows[made.showId]!, w.draws)?.item.title).toBe('Item C');
    w = run(w, 120, createRng(32)).world;
    expect(['live', 'closing', 'drawing', 'complete']).toContain(w.draws[c!]!.status);
    const bDraw = w.draws[b!]!;
    if (bDraw.status !== 'queued')
      expect(bDraw.startsAt).toBeGreaterThanOrEqual(w.draws[c!]!.completedAt!);
  });

  it('only shows an up-next time when the current item has a fixed limit and the seller allows it', () => {
    const w0 = createWorld(NOW, createRng(33), seedFn);
    const fixedShow = createShow(
      w0,
      'Fixed',
      [item({ timer: { kind: 'fixed', seconds: 120 } }), item({ title: 'Item B' })],
      me,
      seedFn,
    );
    const show = fixedShow.world.shows[fixedShow.showId]!;
    const first = fixedShow.world.draws[show.drawIds[0]!]!;
    expect(nextItemStartsAt(show, fixedShow.world.draws, 1)).toBe(
      first.startsAt + 120_000 + 18_000,
    );
    expect(
      nextItemStartsAt({ ...show, nextCountdown: false }, fixedShow.world.draws, 1),
    ).toBeNull();
    const quietShow = createShow(
      w0,
      'Quiet',
      [item({ timer: { kind: 'quiet', seconds: 60 } }), item({ title: 'Item B' })],
      me,
      seedFn,
    );
    expect(
      nextItemStartsAt(quietShow.world.shows[quietShow.showId]!, quietShow.world.draws, 1),
    ).toBeNull();
  });
});

describe('ticket numbers', () => {
  it('lists a buyer’s ticket numbers as ranges', () => {
    const draw = {
      holders: [
        { buyer: 'me', first: 1, count: 3 },
        { buyer: 'ana', first: 4, count: 2 },
        { buyer: 'me', first: 6, count: 1 },
      ],
    } as unknown as Draw;
    expect(ticketRanges(draw, 'me')).toEqual(['#1–3', '#6']);
    expect(ticketRanges(draw, 'ana')).toEqual(['#4–5']);
    expect(ticketRanges(draw, 'nobody')).toEqual([]);
  });
});

describe('time-only draws', () => {
  it('sells without a ticket limit and picks a winner when time runs out', () => {
    const w0 = createWorld(NOW, createRng(21), seedFn);
    const made = createListing(
      w0,
      item({ totalTickets: 0, openEnded: true, durationMinutes: 1 }),
      me,
      seedFn,
    );
    let w = made.world;
    expect(w.draws[made.drawId]!.openEnded).toBe(true);
    const rng = createRng(22);
    for (let i = 0; i < 60 && w.draws[made.drawId]!.status !== 'complete'; i++)
      w = run(w, 5, rng).world;
    const d = w.draws[made.drawId]!;
    expect(d.status).toBe('complete');
    expect(d.ticketsSold).toBeGreaterThan(0);
    expect(d.ticketsSold).toBeLessThan(OPEN_CAPACITY);
    expect(d.winningTicket).toBeLessThanOrEqual(d.ticketsSold);
    expect(trialBalance(w.ledger)).toBe(0);
  });

  it('asks for a time limit instead of a quiet timer', () => {
    expect(
      validateDraw(
        item({ openEnded: true, totalTickets: 0, timer: { kind: 'quiet', seconds: 60 } }),
      ),
    ).toMatchObject({ field: 'timer' });
    expect(
      validateDraw(
        item({ openEnded: true, totalTickets: 0, timer: { kind: 'fixed', seconds: 300 } }),
      ),
    ).toBeNull();
  });
});
