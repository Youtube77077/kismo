import { Accounts, balanceOf, balancesByPrefix, trialBalance } from '@/lib/ledger';
import { hashSeed, verifyDraw } from '@/lib/fair';
import { createRng } from '@/lib/rng';
import {
  ActionError,
  buyTickets,
  confirmDelivery,
  createDraw,
  createWorld,
  holderOf,
  tick,
  topUp,
  validateDraw,
} from '@/sim/engine';
import type { Creator, World } from '@/sim/types';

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
};

describe('simulator', () => {
  it('seeds a lively, balanced world', () => {
    const w = createWorld(NOW, createRng(1), seedFn);
    const draws = Object.values(w.draws);
    expect(draws.filter((d) => d.status === 'live').length).toBeGreaterThanOrEqual(5);
    expect(draws.filter((d) => d.status === 'scheduled').length).toBeGreaterThanOrEqual(3);
    expect(draws.filter((d) => d.status === 'complete').length).toBe(3);
    expect(trialBalance(w.ledger)).toBe(0);
    expect(Object.values(w.creators).filter((c) => c.status === 'pending').length).toBe(4);
    for (const d of draws) expect(d.seedHash).toBe(hashSeed(d.serverSeed));
  });

  it('sells tickets, runs fair draws and keeps the ledger balanced over a long run', () => {
    let w = createWorld(NOW, createRng(2), seedFn);
    w = { ...w, speed: 4 };
    const result = run(w, 600, createRng(3));
    w = result.world;
    const types = new Set(result.events.map((e) => e.type));
    expect(types.has('purchase')).toBe(true);
    expect(types.has('soldout')).toBe(true);
    expect(types.has('winner')).toBe(true);
    expect(types.has('delivery')).toBe(true);
    expect(trialBalance(w.ledger)).toBe(0);
    for (const d of Object.values(w.draws)) {
      expect(d.ticketsSold).toBeLessThanOrEqual(d.totalTickets);
      const sold = d.holders.reduce((s, h) => s + h.count, 0);
      expect(sold).toBe(d.ticketsSold);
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
        if (d.delivery?.stage === 'paid')
          expect(balanceOf(w.ledger, Accounts.escrow(d.id))).toBe(0);
      }
    }
    expect(balancesByPrefix(w.ledger, 'platform:')).toBeGreaterThan(0);
  });

  it('lets the user buy, charges the fee and refuses overspending', () => {
    let w = topUp(createWorld(NOW, createRng(4), seedFn), 100_000);
    const live = Object.values(w.draws).find(
      (d) => d.status === 'live' && d.totalTickets - d.ticketsSold >= 5,
    )!;
    const before = balanceOf(w.ledger, Accounts.me);
    w = buyTickets(w, live.id, 5, 'You').world;
    const cost = live.ticketPrice * 5;
    const fee = Math.floor((cost * 50 + 5000) / 10000);
    expect(balanceOf(w.ledger, Accounts.me)).toBe(before - cost - fee);
    expect(w.draws[live.id]!.holders.at(-1)).toMatchObject({ buyer: 'me', count: 5 });
    expect(() => buyTickets(w, live.id, 10_000, 'You')).toThrow(ActionError);
    const poor = { ...w, ledger: w.ledger.filter((e) => e.kind !== 'topup') };
    expect(() => buyTickets(poor, live.id, 1, 'You')).toThrow(/Not enough coins/);
  });

  it('refunds everyone when the seller chose refund and it did not sell out', () => {
    let w = topUp(createWorld(NOW, createRng(5), seedFn), 100_000);
    const made = createDraw(
      w,
      {
        title: 'Test lamp',
        detail: '',
        category: 'tech',
        value: 10_000,
        images: [{ kind: 'art', art: 'camera' }],
        ticketPrice: 100,
        totalTickets: 5000,
        minTickets: 4000,
        ifNotSoldOut: 'refund',
        durationMinutes: 1,
      },
      me,
      seedFn,
    );
    w = made.world;
    const r = run(w, 90, createRng(6));
    const d = r.world.draws[made.drawId]!;
    expect(d.status).toBe('refunded');
    expect(balanceOf(r.world.ledger, Accounts.escrow(d.id))).toBe(0);
    expect(trialBalance(r.world.ledger)).toBe(0);
  });

  it('pays the seller only after delivery', () => {
    const w0 = createWorld(NOW, createRng(8), seedFn);
    const made = createDraw(
      w0,
      {
        title: 'Small run',
        detail: '',
        category: 'tech',
        value: 10_000,
        images: [{ kind: 'art', art: 'camera' }],
        ticketPrice: 1000,
        totalTickets: 20,
        minTickets: null,
        ifNotSoldOut: 'run',
        durationMinutes: 30,
      },
      me,
      seedFn,
    );
    let w = run(made.world, 60, createRng(9)).world;
    let d = w.draws[made.drawId]!;
    expect(d.status).toBe('complete');
    expect(d.delivery?.stage).not.toBe('paid');
    const before = balanceOf(w.ledger, Accounts.me);
    w = confirmDelivery(w, d.id);
    d = w.draws[made.drawId]!;
    expect(d.delivery?.stage).toBe('paid');
    expect(balanceOf(w.ledger, Accounts.me) - before).toBe(20_000 - 800);
  });

  it('explains what is missing in the create form', () => {
    expect(validateDraw({})?.field).toBe('title');
    expect(
      validateDraw({
        title: 'Watch',
        images: [{ kind: 'art', art: 'watch-diver' }],
        category: 'watches',
        value: 50000,
        ticketPrice: 1000,
        totalTickets: 5,
      })?.message,
    ).toMatch(/at least 10/);
  });
});

describe('seeded demo win', () => {
  it('gives the user one past win paid from their own balance and keeps it fair', () => {
    const w = createWorld(NOW, createRng(12), seedFn, { winForMe: true });
    const won = Object.values(w.draws).find((d) => d.winner === 'me');
    expect(won).toBeDefined();
    expect(holderOf(won!, won!.winningTicket!)).toBe('me');
    const v = verifyDraw({
      serverSeed: won!.serverSeed,
      seedHash: won!.seedHash,
      publicInput: won!.publicInput!,
      ticketCount: won!.ticketsSold,
      winningTicket: won!.winningTicket!,
    });
    expect(v.valid).toBe(true);
    expect(balanceOf(w.ledger, Accounts.me)).toBeLessThan(0);
    expect(trialBalance(w.ledger)).toBe(0);
  });
});

describe('stress run', () => {
  it('survives a long, fast session with many random user actions', () => {
    const rng = createRng(99);
    let w: World = {
      ...topUp(createWorld(NOW, createRng(98), seedFn, { winForMe: true }), 500_000),
      speed: 20,
    };
    let bought = 0;
    let refused = 0;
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
            refused++;
          }
        }
      }
      if (i % 500 === 0) w = topUp(w, 50_000);
      if (i === 100) {
        w = createDraw(
          w,
          {
            title: 'Stress lamp',
            detail: '',
            category: 'tech',
            value: 20_000,
            images: [{ kind: 'art', art: 'camera' }],
            ticketPrice: 200,
            totalTickets: 100,
            minTickets: null,
            ifNotSoldOut: 'run',
            durationMinutes: 15,
          },
          me,
          seedFn,
        ).world;
      }
    }
    expect(bought).toBeGreaterThan(200);
    expect(refused).toBeGreaterThanOrEqual(0);
    expect(trialBalance(w.ledger)).toBe(0);
    expect(balanceOf(w.ledger, Accounts.me)).toBeGreaterThanOrEqual(0);
    for (const d of Object.values(w.draws)) {
      expect(d.holders.reduce((s, h) => s + h.count, 0)).toBe(d.ticketsSold);
      if (d.status === 'complete') {
        expect(
          verifyDraw({
            serverSeed: d.serverSeed,
            seedHash: d.seedHash,
            publicInput: d.publicInput!,
            ticketCount: d.ticketsSold,
            winningTicket: d.winningTicket!,
          }).valid,
        ).toBe(true);
      }
    }
    expect(w.ledger.length).toBeLessThan(6000);
  });
});
