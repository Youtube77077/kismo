import {
  buyerNames,
  chatLines,
  hostLines,
  itemTemplates,
  seedCreators,
  showTitles,
  type ItemTemplate,
} from '@/data/seed';
import { buildPublicInput, hashSeed, pickWinningTicket } from '@/lib/fair';
import { applyRate, maxTicketsPerPerson, projectDraw, quoteOrder } from '@/lib/fees';
import { Accounts, balanceOf, compactLedger, makeEntry, type Entry } from '@/lib/ledger';
import type { Cents } from '@/lib/money';
import type { Rng } from '@/lib/rng';
import { economics } from '@config/economics';

import {
  ME,
  type Category,
  type ChatMessage,
  type Creator,
  type DayStat,
  type Draw,
  type ImageRef,
  type SaleTimer,
  type Show,
  type SimEvent,
  type World,
} from './types';

export const WORLD_VERSION = 6;
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const DAY = 24 * 60 * MINUTE;

export const CLOSING_REAL_MS = 5 * SECOND;
export const DRAWING_REAL_MS = 7 * SECOND;
export const REVEAL_REAL_MS = 6 * SECOND;
export const SHIPPING_MS = 45 * SECOND;
export const DELIVERED_MS = 25 * SECOND;

const TARGET_LIVE_SHOWS = 4;
const TARGET_SCHEDULED_SHOWS = 1;
const TARGET_LISTINGS = 3;
const KEEP_FINISHED = 16;
const CHAT_LIMIT = 40;

export type SeedFn = () => string;

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

let idCounter = 0;
function newId(prefix: string, now: number): string {
  idCounter = (idCounter + 1) % 100_000;
  return `${prefix}${now.toString(36)}${idCounter.toString(36)}`;
}

function sum(entries: readonly Entry[], pred: (e: Entry) => boolean): Cents {
  let s = 0;
  for (const e of entries) if (pred(e)) s += e.amount;
  return s;
}

export function holderOf(draw: Draw, ticket: number): string | undefined {
  for (const h of draw.holders) if (ticket >= h.first && ticket < h.first + h.count) return h.buyer;
  return undefined;
}

export function ticketsOf(draw: Draw, buyer: string): number {
  let n = 0;
  for (const h of draw.holders) if (h.buyer === buyer) n += h.count;
  return n;
}

export function ticketRanges(draw: Draw, buyer: string): string[] {
  return draw.holders
    .filter((h) => h.buyer === buyer)
    .map((h) => (h.count === 1 ? `#${h.first}` : `#${h.first}–${h.first + h.count - 1}`));
}

export const OPEN_CAPACITY = 100_000;

/** How many tickets the crowd thinks about when buying: the cap, or a typical size if there is none. */
export function demandSize(draw: Pick<Draw, 'totalTickets' | 'openEnded'>): number {
  return draw.openEnded ? 200 : draw.totalTickets;
}

export function capFor(draw: Pick<Draw, 'ticketPrice' | 'totalTickets'>): number {
  return maxTicketsPerPerson(draw.ticketPrice, draw.totalTickets);
}

export function involvesMe(draw: Draw): boolean {
  return draw.creatorId === ME || draw.holders.some((h) => h.buyer === ME);
}

export function isSettled(draw: Draw): boolean {
  return (
    draw.status === 'refunded' || (draw.status === 'complete' && draw.delivery?.stage === 'paid')
  );
}

export function isFinished(draw: Draw): boolean {
  return draw.status === 'complete' || draw.status === 'refunded';
}

export function currentDrawOf(show: Show, draws: Record<string, Draw>): Draw | undefined {
  for (const id of show.drawIds) {
    const d = draws[id];
    if (d && (d.status === 'live' || d.status === 'closing' || d.status === 'drawing')) return d;
  }
  let lastFinished: Draw | undefined;
  for (const id of show.drawIds) {
    const d = draws[id];
    if (d && isFinished(d)) lastFinished = d;
  }
  if (lastFinished && show.advanceAt != null) return lastFinished;
  for (const id of show.drawIds) {
    const d = draws[id];
    if (d && d.status === 'queued') return d;
  }
  return lastFinished;
}

export function deadlineOf(draw: Draw): number {
  if (!draw.timer) return draw.endsAt;
  if (draw.timer.kind === 'fixed')
    return Math.min(draw.endsAt, draw.startsAt + draw.timer.seconds * SECOND);
  return Math.min(draw.endsAt, (draw.lastSaleAt ?? draw.startsAt) + draw.timer.seconds * SECOND);
}

export function canBuy(draw: Draw, buyer: string, creator: Creator | undefined): boolean {
  if (draw.creatorId === buyer) return false;
  if (creator?.linked.includes(buyer)) return false;
  return true;
}

function quantityRoll(rng: Rng): number {
  return rng.weighted([
    [1, 46],
    [2, 22],
    [3, 10],
    [5, 13],
    [10, 7],
    [20, 2],
  ] as const);
}

function recordPurchase(
  draw: Draw,
  ledger: Entry[],
  buyer: string,
  quantity: number,
  now: number,
  crossCurrency = false,
) {
  const quote = quoteOrder(draw.ticketPrice, quantity, { crossCurrency });
  const from = buyer === ME ? Accounts.me : Accounts.crowd;
  const hold = Accounts.escrow(draw.id);
  const next: Entry[] = [
    makeEntry({ ts: now, from, to: hold, amount: quote.subtotal, kind: 'ticket', drawId: draw.id }),
  ];
  if (quote.fees + quote.fx > 0)
    next.push(
      makeEntry({
        ts: now,
        from,
        to: hold,
        amount: quote.fees + quote.fx,
        kind: 'fee_hold',
        drawId: draw.id,
      }),
    );
  const holder = { buyer, first: draw.ticketsSold + 1, count: quantity, at: now };
  return {
    draw: {
      ...draw,
      ticketsSold: draw.ticketsSold + quantity,
      holders: [...draw.holders, holder],
      lastSaleAt: now,
    },
    ledger: ledger.concat(next),
  };
}

function crowdPurchase(
  draw: Draw,
  creator: Creator | undefined,
  ledger: Entry[],
  now: number,
  rng: Rng,
) {
  const cap = capFor(draw);
  for (let attempt = 0; attempt < 6; attempt++) {
    const buyer = rng.pick(buyerNames);
    if (!canBuy(draw, buyer, creator)) continue;
    const room = cap - ticketsOf(draw, buyer);
    const left = draw.totalTickets - draw.ticketsSold;
    const qty = Math.min(quantityRoll(rng), room, left);
    if (qty <= 0) continue;
    const r = recordPurchase(draw, ledger, buyer, qty, now);
    return { ...r, buyer, qty };
  }
  return null;
}

function seedHistory(now: number, rng: Rng): { ledger: Entry[]; dayStats: DayStat[] } {
  const ledger: Entry[] = [];
  const dayStats: DayStat[] = [];
  const today = startOfDay(now);
  const dayFraction = Math.max(0.05, (now - today) / DAY);
  for (let d = 29; d >= 0; d--) {
    const dayStart = today - d * DAY;
    const growth = Math.pow(1.026, 29 - d);
    const weekday = new Date(dayStart).getDay();
    const weekend = weekday === 0 || weekday === 6 ? 1.22 : 1;
    const noise = 0.9 + rng.next() * 0.2;
    let draws = Math.round(52 * growth * weekend * noise);
    if (d === 0) draws = Math.max(1, Math.round(draws * dayFraction));
    const avgRaised = 1150 + rng.int(0, 450);
    const avgTicket = 650;
    const p = projectDraw(avgTicket, Math.round((draws * avgRaised * 100) / avgTicket));
    const ts = d === 0 ? now - MINUTE : dayStart + 14 * 60 * MINUTE;
    const hold = 'hold:history';
    ledger.push(
      makeEntry({ ts, from: Accounts.crowd, to: hold, amount: p.raised, kind: 'ticket' }),
      makeEntry({ ts, from: Accounts.crowd, to: hold, amount: p.buyerFees, kind: 'fee_hold' }),
      makeEntry({ ts, from: hold, to: Accounts.buyerFees, amount: p.buyerFees, kind: 'buyer_fee' }),
      makeEntry({
        ts,
        from: hold,
        to: Accounts.sellerFees,
        amount: p.sellerFee,
        kind: 'seller_fee',
      }),
      makeEntry({ ts, from: hold, to: 'seller:history', amount: p.sellerReceives, kind: 'payout' }),
    );
    dayStats.push({ day: dayStart, draws });
  }
  return { ledger, dayStats };
}

export type NewItem = {
  title: string;
  detail: string;
  category: Category;
  sub: string;
  value: Cents;
  images: ImageRef[];
  ticketPrice: Cents;
  totalTickets: number;
  openEnded?: boolean;
};

type DrawSpec = NewItem & {
  creatorId: string;
  showId: string | null;
  status: Draw['status'];
  minTickets: number | null;
  ifNotSoldOut: 'refund' | 'run';
  timer: SaleTimer | null;
  startsAt: number;
  endsAt: number;
  heat: number;
};

function buildDraw(spec: DrawSpec, now: number, newSeed: SeedFn): Draw {
  const serverSeed = newSeed();
  return {
    id: newId('d', now),
    creatorId: spec.creatorId,
    showId: spec.showId,
    item: {
      title: spec.title,
      detail: spec.detail,
      category: spec.category,
      sub: spec.sub,
      value: spec.value,
      images: spec.images,
    },
    ticketPrice: spec.ticketPrice,
    totalTickets: spec.openEnded ? OPEN_CAPACITY : spec.totalTickets,
    ...(spec.openEnded ? { openEnded: true } : {}),
    ticketsSold: 0,
    minTickets: spec.minTickets,
    ifNotSoldOut: spec.ifNotSoldOut,
    timer: spec.timer,
    createdAt: now,
    startsAt: spec.startsAt,
    endsAt: spec.endsAt,
    status: spec.status,
    viewers: 0,
    heat: spec.heat,
    seedHash: hashSeed(serverSeed),
    serverSeed,
    holders: [],
  };
}

function itemFromTemplate(t: ItemTemplate): NewItem {
  return {
    title: t.title,
    detail: t.detail,
    category: t.category,
    sub: t.sub,
    value: t.value,
    images: [t.photo ? { kind: 'photo', photo: t.photo } : { kind: 'art', art: t.art }],
    ticketPrice: t.ticketPrice,
    totalTickets: t.totalTickets,
    openEnded: t.openEnded,
  };
}

function prefill(
  draw: Draw,
  creator: Creator | undefined,
  ledger: Entry[],
  fraction: number,
  now: number,
  rng: Rng,
) {
  let d = draw;
  let l = ledger;
  const target = Math.floor(demandSize(d) * fraction);
  let guard = 0;
  while (d.ticketsSold < target && guard++ < 2000) {
    const r = crowdPurchase(d, creator, l, now - rng.int(1, 600) * SECOND, rng);
    if (!r) continue;
    d = r.draw;
    l = r.ledger;
  }
  return { draw: d, ledger: l };
}

const listingTemplates = itemTemplates.filter((x) => !(x.creatorId in showTitles));

function makeListing(
  world: Pick<World, 'nextTemplate'>,
  now: number,
  rng: Rng,
  newSeed: SeedFn,
  busy: Set<string> = new Set(),
) {
  let index = world.nextTemplate % listingTemplates.length;
  for (let i = 0; i < listingTemplates.length; i++) {
    const candidate = (world.nextTemplate + i) % listingTemplates.length;
    if (!busy.has(listingTemplates[candidate]!.title)) {
      index = candidate;
      break;
    }
  }
  const t = listingTemplates[index]!;
  const draw = buildDraw(
    {
      ...itemFromTemplate(t),
      creatorId: t.creatorId,
      showId: null,
      status: 'live',
      minTickets: null,
      ifNotSoldOut: 'run',
      timer: null,
      startsAt: now,
      endsAt: now + rng.int(25, 90) * MINUTE,
      heat: 0.5 + rng.next() * 0.6,
    },
    now,
    newSeed,
  );
  draw.viewers = rng.int(20, 140);
  return { draw, nextTemplate: index + 1 };
}

function makeShow(
  creatorId: string,
  startsAt: number,
  now: number,
  rng: Rng,
  newSeed: SeedFn,
): { show: Show; draws: Draw[] } {
  const own = itemTemplates.filter((x) => x.creatorId === creatorId);
  const count = Math.max(1, Math.min(own.length, rng.int(2, 4)));
  const start = rng.int(0, Math.max(0, own.length - 1));
  const picked = Array.from({ length: count }, (_, i) => own[(start + i) % own.length]!);
  const showId = newId('s', now);
  const live = startsAt <= now;
  const draws = picked.map((t, i) =>
    buildDraw(
      {
        ...itemFromTemplate(t),
        creatorId,
        showId,
        status: live && i === 0 ? 'live' : 'queued',
        minTickets: null,
        ifNotSoldOut: 'run',
        timer: t.openEnded
          ? { kind: 'fixed', seconds: rng.pick([180, 300]) }
          : rng.chance(0.5)
            ? { kind: 'quiet', seconds: 60 }
            : { kind: 'fixed', seconds: rng.pick([180, 300, 420]) },
        startsAt: live && i === 0 ? now : startsAt,
        endsAt: (live && i === 0 ? now : startsAt) + rng.int(12, 20) * MINUTE,
        heat: 0.9 + rng.next() * 0.7,
      },
      now,
      newSeed,
    ),
  );
  const show: Show = {
    id: showId,
    creatorId,
    title: rng.pick(showTitles[creatorId] ?? ['Live now']),
    status: live ? 'live' : 'scheduled',
    startsAt,
    viewers: live ? rng.int(140, 1200) : rng.int(30, 220),
    heat: 0.9 + rng.next() * 0.6,
    drawIds: draws.map((d) => d.id),
    nextCountdown: rng.chance(0.8),
  };
  return { show, draws };
}

const showCreators = Object.keys(showTitles);

function settleWinner(draw: Draw, closedAt: number): Draw {
  const publicInput = buildPublicInput(draw.id, draw.ticketsSold, closedAt);
  const { ticket } = pickWinningTicket(draw.serverSeed, publicInput, draw.ticketsSold);
  return { ...draw, publicInput, winningTicket: ticket, winner: holderOf(draw, ticket) };
}

function giveWinToMe(draw: Draw, ledger: Entry[]): { draw: Draw; ledger: Entry[] } {
  const index = draw.holders.findIndex(
    (h) =>
      draw.winningTicket != null &&
      draw.winningTicket >= h.first &&
      draw.winningTicket < h.first + h.count,
  );
  const holder = draw.holders[index];
  if (!holder) return { draw, ledger };
  const quote = quoteOrder(draw.ticketPrice, holder.count);
  let ticketDone = false;
  let feeDone = false;
  const next = ledger.map((e) => {
    if (e.drawId !== draw.id || e.from !== Accounts.crowd || e.ts !== holder.at) return e;
    if (!ticketDone && e.kind === 'ticket' && e.amount === quote.subtotal) {
      ticketDone = true;
      return { ...e, from: Accounts.me };
    }
    if (!feeDone && e.kind === 'fee_hold' && e.amount === quote.fees) {
      feeDone = true;
      return { ...e, from: Accounts.me };
    }
    return e;
  });
  const holders = draw.holders.map((h, i) => (i === index ? { ...h, buyer: ME } : h));
  return { draw: { ...draw, holders, winner: ME }, ledger: next };
}

function finishDraw(draw: Draw, ledger: Entry[], now: number): { draw: Draw; ledger: Entry[] } {
  const withWinner = draw.winningTicket ? draw : settleWinner(draw, draw.closedAt ?? now);
  const hold = Accounts.escrow(draw.id);
  const raised = sum(ledger, (e) => e.drawId === draw.id && e.kind === 'ticket');
  const heldFees = sum(ledger, (e) => e.drawId === draw.id && e.kind === 'fee_hold');
  const sellerFee = applyRate(raised, economics.sellerRate);
  const next: Entry[] = [];
  if (heldFees > 0)
    next.push(
      makeEntry({
        ts: now,
        from: hold,
        to: Accounts.buyerFees,
        amount: heldFees,
        kind: 'buyer_fee',
        drawId: draw.id,
      }),
    );
  if (sellerFee > 0)
    next.push(
      makeEntry({
        ts: now,
        from: hold,
        to: Accounts.sellerFees,
        amount: sellerFee,
        kind: 'seller_fee',
        drawId: draw.id,
      }),
    );
  return {
    draw: {
      ...withWinner,
      status: 'complete',
      completedAt: now,
      phaseEndsAt: undefined,
      delivery: {
        stage: 'shipping',
        nextAt: now + SHIPPING_MS,
        history: [{ stage: 'shipping', at: now }],
      },
    },
    ledger: ledger.concat(next),
  };
}

function payOut(draw: Draw, ledger: Entry[], now: number): { draw: Draw; ledger: Entry[] } {
  const hold = Accounts.escrow(draw.id);
  const remaining = balanceOf(ledger, hold);
  const next =
    remaining > 0
      ? [
          makeEntry({
            ts: now,
            from: hold,
            to: Accounts.seller(draw.creatorId),
            amount: remaining,
            kind: 'payout',
            drawId: draw.id,
          }),
        ]
      : [];
  const history = [...(draw.delivery?.history ?? []), { stage: 'paid' as const, at: now }];
  return {
    draw: { ...draw, delivery: { stage: 'paid', nextAt: Number.POSITIVE_INFINITY, history } },
    ledger: ledger.concat(next),
  };
}

function refundDraw(draw: Draw, ledger: Entry[], now: number): { draw: Draw; ledger: Entry[] } {
  const hold = Accounts.escrow(draw.id);
  const owed = new Map<string, number>();
  for (const e of ledger) {
    if (e.drawId !== draw.id) continue;
    if (e.to === hold) owed.set(e.from, (owed.get(e.from) ?? 0) + e.amount);
    if (e.from === hold) owed.set(e.to, (owed.get(e.to) ?? 0) - e.amount);
  }
  const next: Entry[] = [];
  for (const [account, amount] of owed) {
    if (amount > 0)
      next.push(
        makeEntry({ ts: now, from: hold, to: account, amount, kind: 'refund', drawId: draw.id }),
      );
  }
  return { draw: { ...draw, status: 'refunded', completedAt: now }, ledger: ledger.concat(next) };
}

export function createWorld(
  now: number,
  rng: Rng,
  newSeed: SeedFn,
  opts: { winForMe?: boolean } = {},
): World {
  const creators = seedCreators(now);
  const { ledger: history, dayStats } = seedHistory(now, rng);
  let ledger = history;
  const draws: Record<string, Draw> = {};
  const shows: Record<string, Show> = {};
  let nextTemplate = 0;
  let nextShowCreator = 0;

  const fills = [0.82, 0.64, 0.55, 0.46, 0.38, 0.3];
  for (let i = 0; i < TARGET_LIVE_SHOWS; i++) {
    const creatorId = showCreators[nextShowCreator++ % showCreators.length]!;
    const { show, draws: items } = makeShow(
      creatorId,
      now - rng.int(3, 20) * MINUTE,
      now,
      rng,
      newSeed,
    );
    for (const [j, d] of items.entries()) {
      if (j === 0) {
        const filled = prefill(d, creators[creatorId], ledger, fills[i]!, now, rng);
        ledger = filled.ledger;
        draws[d.id] = { ...filled.draw, startsAt: now, lastSaleAt: now };
      } else draws[d.id] = d;
    }
    shows[show.id] = show;
  }
  const offsets = [2, 6, 11];
  for (let i = 0; i < TARGET_SCHEDULED_SHOWS; i++) {
    const creatorId = showCreators[nextShowCreator++ % showCreators.length]!;
    const { show, draws: items } = makeShow(
      creatorId,
      now + offsets[i]! * MINUTE,
      now,
      rng,
      newSeed,
    );
    for (const d of items) draws[d.id] = d;
    shows[show.id] = show;
  }
  for (let i = 0; i < TARGET_LISTINGS; i++) {
    const made = makeListing({ nextTemplate }, now, rng, newSeed);
    nextTemplate = made.nextTemplate;
    const filled = prefill(
      made.draw,
      creators[made.draw.creatorId],
      ledger,
      0.2 + rng.next() * 0.7,
      now,
      rng,
    );
    ledger = filled.ledger;
    draws[filled.draw.id] = { ...filled.draw, endsAt: now + rng.int(15, 80) * MINUTE };
  }
  for (let i = 0; i < 3; i++) {
    const made = makeListing({ nextTemplate }, now - (i + 1) * 40 * MINUTE, rng, newSeed);
    nextTemplate = made.nextTemplate;
    const closedAt = now - (i + 1) * 30 * MINUTE;
    const filled = prefill(made.draw, creators[made.draw.creatorId], ledger, 1, closedAt, rng);
    ledger = filled.ledger;
    if (filled.draw.ticketsSold === 0) continue;
    let toFinish: Draw = settleWinner({ ...filled.draw, status: 'drawing', closedAt }, closedAt);
    if (i === 0 && opts.winForMe) {
      const gift = giveWinToMe(toFinish, ledger);
      toFinish = gift.draw;
      ledger = gift.ledger;
    }
    const finished = finishDraw(toFinish, ledger, closedAt + DRAWING_REAL_MS);
    ledger = finished.ledger;
    let draw = finished.draw;
    if (i === 0 && draw.winner === ME)
      draw = { ...draw, delivery: { ...draw.delivery!, nextAt: now + MINUTE } };
    if (i > 0) {
      draw = {
        ...draw,
        delivery: {
          stage: 'delivered',
          nextAt: now,
          history: [...draw.delivery!.history, { stage: 'delivered', at: closedAt + 10 * MINUTE }],
        },
      };
    }
    if (i === 2) {
      const paid = payOut(draw, ledger, closedAt + 20 * MINUTE);
      draw = paid.draw;
      ledger = paid.ledger;
    }
    draws[draw.id] = draw;
  }

  return {
    version: WORLD_VERSION,
    now,
    speed: 1,
    draws,
    shows,
    creators,
    ledger,
    chat: {},
    dayStats,
    focusedId: null,
    nextTemplate,
    nextShowCreator,
    completedLive: 0,
  };
}

function pushChat(chat: World['chat'], msg: Omit<ChatMessage, 'id'>): World['chat'] {
  const list = chat[msg.roomId] ?? [];
  const next = [
    ...list,
    { ...msg, id: `${msg.ts}-${list.length}-${Math.floor(Math.random() * 1e6)}` },
  ];
  return { ...chat, [msg.roomId]: next.slice(-CHAT_LIMIT) };
}

function bumpToday(dayStats: DayStat[], now: number): DayStat[] {
  const today = startOfDay(now);
  const last = dayStats[dayStats.length - 1];
  if (last && last.day === today)
    return [...dayStats.slice(0, -1), { day: today, draws: last.draws + 1 }];
  return [...dayStats.slice(-29), { day: today, draws: 1 }];
}

export function roomOf(draw: Draw): string {
  return draw.showId ?? draw.id;
}

function closeSales(draw: Draw, now: number, speed: number): Draw {
  return { ...draw, status: 'closing', closedAt: now, phaseEndsAt: now + CLOSING_REAL_MS * speed };
}

export type TickResult = { world: World; events: SimEvent[] };

export function tick(world: World, realDtMs: number, rng: Rng, newSeed: SeedFn): TickResult {
  const dt = Math.min(realDtMs, 5 * SECOND) * world.speed;
  const now = world.now + dt;
  const dtSec = dt / SECOND;
  const events: SimEvent[] = [];
  let ledger = world.ledger;
  let chat = world.chat;
  let dayStats = world.dayStats;
  let completedLive = world.completedLive;
  const draws: Record<string, Draw> = { ...world.draws };
  const shows: Record<string, Show> = { ...world.shows };

  for (const id of Object.keys(draws)) {
    let draw = draws[id]!;
    const room = roomOf(draw);
    const focused = world.focusedId === room;
    const creator = world.creators[draw.creatorId];

    if (draw.status === 'live') {
      const remaining = draw.totalTickets - draw.ticketsSold;
      const size = demandSize(draw);
      const base = draw.showId ? Math.max(0.8, size / 150) : Math.max(0.15, size / 900);
      const perSecond = base * draw.heat * (focused ? 1.4 : 1);
      let left = (perSecond * dtSec) / 2.6;
      let purchases = 0;
      while (left > 0) {
        if (rng.next() < Math.min(left, 1)) purchases++;
        left -= 1;
      }
      for (let i = 0; i < purchases && draw.ticketsSold < draw.totalTickets; i++) {
        const r = crowdPurchase(draw, creator, ledger, now, rng);
        if (!r) break;
        draw = r.draw;
        ledger = r.ledger;
        events.push({ type: 'purchase', drawId: draw.id, buyer: r.buyer, quantity: r.qty });
        if (focused) {
          chat = pushChat(chat, {
            roomId: room,
            user: r.buyer,
            text: `bought ${r.qty} ticket${r.qty > 1 ? 's' : ''}`,
            ts: now,
            kind: 'purchase',
          });
        }
      }
      if (remaining > 0 && draw.ticketsSold >= draw.totalTickets) {
        draw = closeSales(draw, now, world.speed);
        events.push({ type: 'soldout', drawId: draw.id });
        if (draw.showId)
          chat = pushChat(chat, {
            roomId: room,
            user: 'Kismo',
            text: 'Sold out. The draw starts in 5 seconds.',
            ts: now,
            kind: 'system',
          });
      } else if (now >= deadlineOf(draw)) {
        const meetsMinimum = draw.minTickets == null || draw.ticketsSold >= draw.minTickets;
        if (draw.ifNotSoldOut === 'run' && meetsMinimum && draw.ticketsSold > 0) {
          draw = closeSales(draw, now, world.speed);
          events.push({ type: 'soldout', drawId: draw.id });
        } else {
          ({ draw, ledger } = refundDraw(draw, ledger, now));
          events.push({ type: 'refunded', drawId: draw.id });
        }
      }
    } else if (draw.status === 'closing' && now >= (draw.phaseEndsAt ?? 0)) {
      draw = {
        ...settleWinner(draw, draw.closedAt ?? now),
        status: 'drawing',
        phaseEndsAt: now + DRAWING_REAL_MS * world.speed,
      };
    } else if (draw.status === 'drawing' && now >= (draw.phaseEndsAt ?? 0)) {
      ({ draw, ledger } = finishDraw(draw, ledger, now));
      completedLive += 1;
      dayStats = bumpToday(dayStats, now);
      events.push({
        type: 'winner',
        drawId: draw.id,
        winner: draw.winner ?? '',
        ticket: draw.winningTicket ?? 0,
      });
      if (draw.showId) {
        chat = pushChat(chat, {
          roomId: room,
          user: 'Kismo',
          text: `Ticket #${draw.winningTicket} wins. Congrats ${draw.winner === ME ? 'to you' : draw.winner}!`,
          ts: now,
          kind: 'system',
        });
      }
    } else if (draw.status === 'complete' && draw.delivery && now >= draw.delivery.nextAt) {
      if (draw.delivery.stage === 'shipping') {
        draw = {
          ...draw,
          delivery: {
            stage: 'delivered',
            nextAt: now + (draw.winner === ME ? 2 * MINUTE : DELIVERED_MS),
            history: [...draw.delivery.history, { stage: 'delivered', at: now }],
          },
        };
        events.push({ type: 'delivery', drawId: draw.id, stage: 'delivered' });
      } else if (draw.delivery.stage === 'delivered') {
        ({ draw, ledger } = payOut(draw, ledger, now));
        events.push({ type: 'delivery', drawId: draw.id, stage: 'paid' });
      }
    }
    draws[id] = draw;
  }

  for (const sid of Object.keys(shows)) {
    let show = shows[sid]!;
    const focused = world.focusedId === sid;
    if (show.status === 'scheduled' && now >= show.startsAt) {
      show = { ...show, status: 'live', viewers: Math.max(show.viewers, rng.int(120, 300)) };
      const first = show.drawIds.map((x) => draws[x]).find((d) => d?.status === 'queued');
      if (first) {
        draws[first.id] = {
          ...first,
          status: 'live',
          startsAt: now,
          lastSaleAt: undefined,
          endsAt: now + 15 * MINUTE,
        };
        events.push({ type: 'live', drawId: first.id });
      }
    }
    if (show.status === 'live') {
      const active = show.drawIds
        .map((x) => draws[x])
        .find(
          (d) => d && (d.status === 'live' || d.status === 'closing' || d.status === 'drawing'),
        );
      if (!active) {
        if (show.advanceAt == null)
          show = { ...show, advanceAt: now + REVEAL_REAL_MS * world.speed };
        else if (now >= show.advanceAt) {
          const next = show.drawIds.map((x) => draws[x]).find((d) => d?.status === 'queued');
          if (next) {
            draws[next.id] = {
              ...next,
              status: 'live',
              startsAt: now,
              lastSaleAt: undefined,
              endsAt: now + 15 * MINUTE,
            };
            events.push({ type: 'next-item', drawId: next.id, showId: show.id });
            chat = pushChat(chat, {
              roomId: sid,
              user: 'Kismo',
              text: `Up next: ${next.item.title}`,
              ts: now,
              kind: 'system',
            });
            show = { ...show, advanceAt: undefined };
          } else {
            show = { ...show, status: 'ended', endedAt: now, advanceAt: undefined };
          }
        }
      }
      const drift = Math.round((rng.next() - 0.45) * 14 * Math.max(1, dtSec));
      show = { ...show, viewers: Math.max(60, show.viewers + drift) };
      if (
        focused &&
        active &&
        (active.status === 'live' || active.status === 'closing') &&
        rng.chance(Math.min(0.9, 0.55 * (realDtMs / SECOND)))
      ) {
        const cat = active.item.category;
        const lines = rng.chance(0.4) ? chatLines[cat] : chatLines.any;
        chat = pushChat(chat, {
          roomId: sid,
          user: rng.pick(buyerNames),
          text: rng.pick(lines),
          ts: now,
          kind: 'chat',
        });
        if (show.creatorId !== ME && rng.chance(0.12)) {
          const host = world.creators[show.creatorId];
          chat = pushChat(chat, {
            roomId: sid,
            user: host?.handle ?? 'host',
            text: rng.pick(hostLines[cat]),
            ts: now,
            kind: 'host',
          });
        }
      }
    }
    shows[sid] = show;
  }

  let nextTemplate = world.nextTemplate;
  let nextShowCreator = world.nextShowCreator;
  const showList = Object.values(shows);
  const liveShows = showList.filter((s) => s.status === 'live' && s.creatorId !== ME).length;
  const scheduledShows = showList.filter((s) => s.status === 'scheduled');
  if (liveShows + scheduledShows.length < TARGET_LIVE_SHOWS + TARGET_SCHEDULED_SHOWS) {
    const busy = new Set(showList.filter((s) => s.status !== 'ended').map((s) => s.creatorId));
    let creatorId = showCreators[nextShowCreator % showCreators.length]!;
    for (let i = 0; i < showCreators.length && busy.has(creatorId); i++) {
      nextShowCreator++;
      creatorId = showCreators[nextShowCreator % showCreators.length]!;
    }
    nextShowCreator++;
    const lastStart = Math.max(now, ...scheduledShows.map((s) => s.startsAt));
    const made = makeShow(creatorId, lastStart + rng.int(2, 5) * MINUTE, now, rng, newSeed);
    shows[made.show.id] = made.show;
    for (const d of made.draws) draws[d.id] = d;
  }
  const liveListings = Object.values(draws).filter(
    (d) => d.showId == null && d.status === 'live' && d.creatorId !== ME,
  ).length;
  if (liveListings < TARGET_LISTINGS) {
    const busyTitles = new Set(
      Object.values(draws)
        .filter((d) => d.showId == null && d.status === 'live')
        .map((d) => d.item.title),
    );
    const made = makeListing({ nextTemplate }, now, rng, newSeed, busyTitles);
    nextTemplate = made.nextTemplate;
    draws[made.draw.id] = made.draw;
  }

  for (const s of Object.values(shows)) {
    if (s.status === 'ended' && s.creatorId !== ME && now - (s.endedAt ?? now) > 2 * MINUTE) {
      const mine = s.drawIds.some((x) => draws[x] && involvesMe(draws[x]!));
      if (!mine) delete shows[s.id];
    }
  }
  const finished = Object.values(draws)
    .filter((d) => isSettled(d) && !involvesMe(d) && !(d.showId && shows[d.showId]))
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  for (const d of finished.slice(KEEP_FINISHED)) delete draws[d.id];
  for (const s of Object.values(shows)) {
    if (s.drawIds.some((x) => !draws[x]))
      shows[s.id] = { ...s, drawIds: s.drawIds.filter((x) => draws[x]) };
  }
  if (Object.keys(chat).some((room) => !shows[room] && !draws[room])) {
    const nextChat: World['chat'] = {};
    for (const [room, list] of Object.entries(chat))
      if (shows[room] || draws[room]) nextChat[room] = list;
    chat = nextChat;
  }

  if (ledger.length > 4000) {
    ledger = compactLedger(
      ledger,
      (e) =>
        e.from === Accounts.me ||
        e.to === Accounts.me ||
        (e.drawId != null && draws[e.drawId] != null && !isSettled(draws[e.drawId]!)),
      DAY / 24,
    );
  }

  return {
    world: {
      ...world,
      now,
      draws,
      shows,
      ledger,
      chat,
      dayStats,
      nextTemplate,
      nextShowCreator,
      completedLive,
    },
    events,
  };
}

export class ActionError extends Error {
  constructor(
    message: string,
    public readonly fix: string,
  ) {
    super(message);
  }
}

export function buyTickets(
  world: World,
  drawId: string,
  quantity: number,
  displayName: string,
  opts: { crossCurrency?: boolean } = {},
): TickResult {
  const draw = world.draws[drawId];
  if (!draw)
    throw new ActionError('This draw is no longer here.', 'Go back and pick another draw.');
  if (draw.creatorId === ME)
    throw new ActionError(
      'This is your own draw.',
      'Sellers can’t buy tickets in their own draws.',
    );
  if (draw.status !== 'live')
    throw new ActionError('Ticket sales have closed.', 'Watch the draw or pick another one.');
  const left = draw.totalTickets - draw.ticketsSold;
  if (quantity > left)
    throw new ActionError(
      `Only ${left} ticket${left === 1 ? '' : 's'} left.`,
      `Pick ${left} or fewer.`,
    );
  const cap = capFor(draw);
  const held = ticketsOf(draw, ME);
  if (held + quantity > cap) {
    const room = Math.max(0, cap - held);
    throw new ActionError(
      `You can have up to ${cap} tickets in this draw.`,
      room > 0
        ? `You have ${held}. You can add ${room} more.`
        : 'You’ve reached the limit for this draw.',
    );
  }
  const quote = quoteOrder(draw.ticketPrice, quantity, { crossCurrency: opts.crossCurrency });
  const balance = balanceOf(world.ledger, Accounts.me);
  if (quote.total > balance)
    throw new ActionError(
      'Not enough balance for this.',
      'Add funds in your profile, or pick fewer tickets.',
    );

  const now = world.now;
  const room = roomOf(draw);
  const purchased = recordPurchase(draw, world.ledger, ME, quantity, now, opts.crossCurrency);
  let next: Draw = purchased.draw;
  const ledger = purchased.ledger;
  const events: SimEvent[] = [{ type: 'purchase', drawId, buyer: ME, quantity }];
  let chat = draw.showId
    ? pushChat(world.chat, {
        roomId: room,
        user: displayName,
        text: `bought ${quantity} ticket${quantity > 1 ? 's' : ''}`,
        ts: now,
        kind: 'purchase',
      })
    : world.chat;
  if (next.ticketsSold >= next.totalTickets) {
    next = closeSales(next, now, world.speed);
    events.push({ type: 'soldout', drawId });
    if (draw.showId)
      chat = pushChat(chat, {
        roomId: room,
        user: 'Kismo',
        text: 'Sold out. The draw starts in 5 seconds.',
        ts: now,
        kind: 'system',
      });
  }
  return { world: { ...world, ledger, chat, draws: { ...world.draws, [drawId]: next } }, events };
}

export type CreateDrawInput = NewItem & {
  minTickets: number | null;
  ifNotSoldOut: 'refund' | 'run';
  durationMinutes: number;
  timer?: SaleTimer | null;
};

export function validateDraw(
  input: Partial<CreateDrawInput>,
): { field: keyof CreateDrawInput; message: string } | null {
  if (!input.title || input.title.trim().length < 3)
    return { field: 'title', message: 'Add an item name (at least 3 letters).' };
  if (!input.images || input.images.length === 0)
    return { field: 'images', message: 'Add at least one photo.' };
  if (!input.category) return { field: 'category', message: 'Pick a category.' };
  if (!input.sub || input.sub === input.category)
    return { field: 'category', message: 'Pick what kind of item it is, too.' };
  if (!input.value || input.value < 100)
    return { field: 'value', message: 'Add what the item is worth.' };
  if (!input.ticketPrice || input.ticketPrice < 100)
    return { field: 'ticketPrice', message: 'Set a ticket price of at least 1.' };
  if (input.openEnded) {
    if (input.timer && input.timer.kind !== 'fixed')
      return {
        field: 'timer',
        message: 'With no ticket limit, pick a time limit so the draw knows when to end.',
      };
    return null;
  }
  if (!input.totalTickets || input.totalTickets < 10)
    return { field: 'totalTickets', message: 'Offer at least 10 tickets.' };
  if (input.totalTickets > 5000)
    return { field: 'totalTickets', message: 'Keep it to 5,000 tickets or fewer.' };
  if (input.minTickets != null && (input.minTickets < 1 || input.minTickets > input.totalTickets)) {
    return {
      field: 'minTickets',
      message: 'The minimum must be between 1 and the number of tickets.',
    };
  }
  return null;
}

function draftDraw(
  input: CreateDrawInput,
  showId: string | null,
  status: Draw['status'],
  now: number,
  newSeed: SeedFn,
): Draw {
  const problem = validateDraw(input);
  if (problem) throw new ActionError(problem.message, problem.message);
  const draw = buildDraw(
    {
      ...input,
      sub: input.sub,
      timer: input.timer ?? null,
      creatorId: ME,
      showId,
      status,
      startsAt: now,
      endsAt: now + input.durationMinutes * MINUTE,
      heat: showId ? 1.6 : 2.4,
    },
    now,
    newSeed,
  );
  draw.viewers = 40;
  return draw;
}

export function createListing(
  world: World,
  input: CreateDrawInput,
  me: Creator,
  newSeed: SeedFn,
): { world: World; drawId: string } {
  const draw = draftDraw(input, null, 'live', world.now, newSeed);
  return {
    world: {
      ...world,
      creators: { ...world.creators, [ME]: me },
      draws: { ...world.draws, [draw.id]: draw },
    },
    drawId: draw.id,
  };
}

export function createShow(
  world: World,
  title: string,
  items: CreateDrawInput[],
  me: Creator,
  newSeed: SeedFn,
  opts: { nextCountdown?: boolean } = {},
): { world: World; showId: string } {
  if (items.length === 0)
    throw new ActionError('Add at least one item.', 'Add an item to your show first.');
  const now = world.now;
  const showId = newId('s', now);
  const drafts = items.map((it, i) =>
    draftDraw(it, showId, i === 0 ? 'live' : 'queued', now, newSeed),
  );
  const show: Show = {
    id: showId,
    creatorId: ME,
    title: title.trim() || `${me.name.split(' ')[0]}’s show`,
    status: 'live',
    startsAt: now,
    viewers: 48,
    heat: 1.4,
    drawIds: drafts.map((d) => d.id),
    nextCountdown: opts.nextCountdown ?? true,
  };
  const draws = { ...world.draws };
  for (const d of drafts) draws[d.id] = d;
  const chat = pushChat(world.chat, {
    roomId: showId,
    user: 'Kismo',
    text: 'You’re live. Viewers are joining.',
    ts: now,
    kind: 'system',
  });
  return {
    world: {
      ...world,
      chat,
      draws,
      shows: { ...world.shows, [showId]: show },
      creators: { ...world.creators, [ME]: me },
    },
    showId,
  };
}

export function topUp(world: World, amount: Cents): World {
  return {
    ...world,
    ledger: world.ledger.concat(
      makeEntry({
        ts: world.now,
        from: Accounts.mint,
        to: Accounts.me,
        amount,
        kind: 'topup',
        memo: 'Funds added',
      }),
    ),
  };
}

export function confirmDelivery(world: World, drawId: string): World {
  const draw = world.draws[drawId];
  if (!draw || draw.status !== 'complete' || !draw.delivery || draw.delivery.stage === 'paid')
    return world;
  let d = draw;
  if (d.delivery!.stage === 'shipping') {
    d = {
      ...d,
      delivery: {
        stage: 'delivered',
        nextAt: world.now,
        history: [...d.delivery!.history, { stage: 'delivered', at: world.now }],
      },
    };
  }
  const paid = payOut(d, world.ledger, world.now);
  return { ...world, ledger: paid.ledger, draws: { ...world.draws, [drawId]: paid.draw } };
}

export function setCreatorStatus(
  world: World,
  creatorId: string,
  status: Creator['status'],
): World {
  const cr = world.creators[creatorId];
  if (!cr) return world;
  return {
    ...world,
    creators: {
      ...world.creators,
      [creatorId]: { ...cr, status, verified: status === 'approved' ? cr.verified : false },
    },
  };
}

export function postChat(world: World, roomId: string, user: string, text: string): World {
  return {
    ...world,
    chat: pushChat(world.chat, { roomId, user, text, ts: world.now, kind: 'chat' }),
  };
}

export function nextItemOf(show: Show, draws: Record<string, Draw>): Draw | undefined {
  return show.drawIds.map((id) => draws[id]).find((d) => d?.status === 'queued');
}

export function nextItemStartsAt(
  show: Show,
  draws: Record<string, Draw>,
  speed: number,
): number | null {
  if (!show.nextCountdown || show.status !== 'live' || !nextItemOf(show, draws)) return null;
  const current = currentDrawOf(show, draws);
  if (!current) return null;
  const tail = REVEAL_REAL_MS * speed;
  if (current.status === 'live') {
    if (current.timer?.kind !== 'fixed') return null;
    return deadlineOf(current) + (CLOSING_REAL_MS + DRAWING_REAL_MS) * speed + tail;
  }
  if (current.status === 'closing')
    return (current.phaseEndsAt ?? 0) + DRAWING_REAL_MS * speed + tail;
  if (current.status === 'drawing') return (current.phaseEndsAt ?? 0) + tail;
  return show.advanceAt ?? null;
}

export function moveQueuedItem(
  world: World,
  showId: string,
  drawId: string,
  direction: -1 | 1,
): World {
  const show = world.shows[showId];
  if (!show || show.creatorId !== ME) return world;
  const ids = [...show.drawIds];
  const i = ids.indexOf(drawId);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= ids.length) return world;
  if (world.draws[ids[i]!]?.status !== 'queued' || world.draws[ids[j]!]?.status !== 'queued')
    return world;
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  return { ...world, shows: { ...world.shows, [showId]: { ...show, drawIds: ids } } };
}

export function setNextCountdown(world: World, showId: string, on: boolean): World {
  const show = world.shows[showId];
  if (!show || show.creatorId !== ME) return world;
  return { ...world, shows: { ...world.shows, [showId]: { ...show, nextCountdown: on } } };
}
