import { buyerNames, chatLines, hostLines, itemTemplates, seedCreators } from '@/data/seed';
import { buildPublicInput, hashSeed, pickWinningTicket } from '@/lib/fair';
import { applyRate, projectDraw, quoteOrder } from '@/lib/fees';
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
  type SimEvent,
  type World,
} from './types';

export const WORLD_VERSION = 3;
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const DAY = 24 * 60 * MINUTE;

export const CLOSING_REAL_MS = 5 * SECOND;
export const DRAWING_REAL_MS = 7 * SECOND;
export const SHIPPING_MS = 45 * SECOND;
export const DELIVERED_MS = 25 * SECOND;

const TARGET_LIVE = 6;
const TARGET_SCHEDULED = 4;
const KEEP_FINISHED = 14;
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
  for (const h of draw.holders) {
    if (ticket >= h.first && ticket < h.first + h.count) return h.buyer;
  }
  return undefined;
}

export function ticketsOf(draw: Draw, buyer: string): number {
  let n = 0;
  for (const h of draw.holders) if (h.buyer === buyer) n += h.count;
  return n;
}

export function involvesMe(draw: Draw): boolean {
  return draw.creatorId === ME || draw.holders.some((h) => h.buyer === ME);
}

export function isSettled(draw: Draw): boolean {
  return (
    draw.status === 'refunded' || (draw.status === 'complete' && draw.delivery?.stage === 'paid')
  );
}

function quantityRoll(rng: Rng): number {
  return rng.weighted([
    [1, 46],
    [2, 24],
    [3, 10],
    [5, 12],
    [10, 6],
    [20, 2],
  ] as const);
}

function recordPurchase(
  draw: Draw,
  ledger: Entry[],
  buyer: string,
  quantity: number,
  now: number,
): { draw: Draw; ledger: Entry[] } {
  const quote = quoteOrder(draw.ticketPrice, quantity);
  const from = buyer === ME ? Accounts.me : Accounts.crowd;
  const hold = Accounts.escrow(draw.id);
  const next: Entry[] = [
    makeEntry({ ts: now, from, to: hold, amount: quote.subtotal, kind: 'ticket', drawId: draw.id }),
  ];
  if (quote.fees > 0) {
    next.push(
      makeEntry({ ts: now, from, to: hold, amount: quote.fees, kind: 'fee_hold', drawId: draw.id }),
    );
  }
  const holder = { buyer, first: draw.ticketsSold + 1, count: quantity, at: now };
  return {
    draw: { ...draw, ticketsSold: draw.ticketsSold + quantity, holders: [...draw.holders, holder] },
    ledger: ledger.concat(next),
  };
}

function seedHistory(now: number, rng: Rng): { ledger: Entry[]; dayStats: DayStat[] } {
  const ledger: Entry[] = [];
  const dayStats: DayStat[] = [];
  const today = startOfDay(now);
  const dayFraction = Math.max(0.05, (now - today) / DAY);
  for (let d = 29; d >= 0; d--) {
    const dayStart = today - d * DAY;
    const growth = Math.pow(1.042, 29 - d);
    const weekday = new Date(dayStart).getDay();
    const weekend = weekday === 0 || weekday === 6 ? 1.22 : 1;
    const noise = 0.9 + rng.next() * 0.2;
    let draws = Math.round(38 * growth * weekend * noise);
    if (d === 0) draws = Math.max(1, Math.round(draws * dayFraction));
    const avgRaised = 1150 + rng.int(0, 450);
    const raised = draws * avgRaised * 100;
    const p = projectDraw(100, raised / 100);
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

type NewDrawInput = {
  creatorId: string;
  title: string;
  detail: string;
  category: Category;
  value: Cents;
  images: ImageRef[];
  ticketPrice: Cents;
  totalTickets: number;
  minTickets: number | null;
  ifNotSoldOut: 'refund' | 'run';
  startsAt: number;
  endsAt: number;
  heat: number;
};

function buildDraw(input: NewDrawInput, now: number, newSeed: SeedFn): Draw {
  const serverSeed = newSeed();
  return {
    id: newId('d', now),
    creatorId: input.creatorId,
    item: {
      title: input.title,
      detail: input.detail,
      category: input.category,
      value: input.value,
      images: input.images,
    },
    ticketPrice: input.ticketPrice,
    totalTickets: input.totalTickets,
    ticketsSold: 0,
    minTickets: input.minTickets,
    ifNotSoldOut: input.ifNotSoldOut,
    createdAt: now,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    status: input.startsAt <= now ? 'live' : 'scheduled',
    viewers: 0,
    heat: input.heat,
    seedHash: hashSeed(serverSeed),
    serverSeed,
    holders: [],
  };
}

function drawFromTemplate(
  world: Pick<World, 'nextTemplate'>,
  now: number,
  startsAt: number,
  rng: Rng,
  newSeed: SeedFn,
): { draw: Draw; nextTemplate: number } {
  const index = world.nextTemplate % itemTemplates.length;
  const t = itemTemplates[index]!;
  const draw = buildDraw(
    {
      creatorId: t.creatorId,
      title: t.title,
      detail: t.detail,
      category: t.category,
      value: t.value,
      images: [{ kind: 'art', art: t.art }],
      ticketPrice: t.ticketPrice,
      totalTickets: t.totalTickets,
      minTickets: null,
      ifNotSoldOut: 'run',
      startsAt,
      endsAt: startsAt + rng.int(18, 40) * MINUTE,
      heat: 0.7 + rng.next() * 0.8,
    },
    now,
    newSeed,
  );
  draw.viewers = draw.status === 'live' ? rng.int(120, 900) : rng.int(30, 160);
  return { draw, nextTemplate: index + 1 };
}

function prefill(draw: Draw, ledger: Entry[], fraction: number, now: number, rng: Rng) {
  let d = draw;
  let l = ledger;
  const target = Math.floor(d.totalTickets * fraction);
  while (d.ticketsSold < target) {
    const qty = Math.min(quantityRoll(rng), target - d.ticketsSold);
    const at = now - rng.int(1, 600) * SECOND;
    ({ draw: d, ledger: l } = recordPurchase(d, l, rng.pick(buyerNames), qty, at));
  }
  return { draw: d, ledger: l };
}

export function createWorld(
  now: number,
  rng: Rng,
  newSeed: SeedFn,
  opts: { winForMe?: boolean } = {},
): World {
  const { ledger: history, dayStats } = seedHistory(now, rng);
  let ledger = history;
  const draws: Record<string, Draw> = {};
  let nextTemplate = 0;

  for (let i = 0; i < TARGET_LIVE; i++) {
    const made = drawFromTemplate(
      { nextTemplate },
      now,
      now - rng.int(2, 15) * MINUTE,
      rng,
      newSeed,
    );
    nextTemplate = made.nextTemplate;
    const fraction = [0.88, 0.71, 0.63, 0.52, 0.45, 0.34][i]!;
    const filled = prefill(made.draw, ledger, fraction, now, rng);
    ledger = filled.ledger;
    draws[filled.draw.id] = { ...filled.draw, endsAt: now + rng.int(12, 30) * MINUTE };
  }
  const offsets = [1.5, 4, 7, 12];
  for (let i = 0; i < TARGET_SCHEDULED; i++) {
    const made = drawFromTemplate({ nextTemplate }, now, now + offsets[i]! * MINUTE, rng, newSeed);
    nextTemplate = made.nextTemplate;
    draws[made.draw.id] = made.draw;
  }
  for (let i = 0; i < 3; i++) {
    const made = drawFromTemplate(
      { nextTemplate },
      now - (i + 1) * 40 * MINUTE,
      now - (i + 1) * 40 * MINUTE,
      rng,
      newSeed,
    );
    nextTemplate = made.nextTemplate;
    const filled = prefill(made.draw, ledger, 1, now - (i + 1) * 30 * MINUTE, rng);
    ledger = filled.ledger;
    const closedAt = now - (i + 1) * 30 * MINUTE;
    let toFinish: Draw = settleWinner({ ...filled.draw, status: 'drawing', closedAt }, closedAt);
    if (i === 0 && opts.winForMe) {
      const gift = giveWinToMe(toFinish, ledger);
      toFinish = gift.draw;
      ledger = gift.ledger;
    }
    const finished = finishDraw(toFinish, ledger, closedAt + DRAWING_REAL_MS);
    ledger = finished.ledger;
    let draw = finished.draw;
    const stage = i === 0 ? 'shipping' : i === 1 ? 'delivered' : 'paid';
    if (stage === 'shipping' && draw.winner === ME) {
      draw = { ...draw, delivery: { ...draw.delivery!, nextAt: now + MINUTE } };
    }
    if (stage !== 'shipping') {
      draw = {
        ...draw,
        delivery: {
          stage: 'delivered',
          nextAt: now,
          history: [...draw.delivery!.history, { stage: 'delivered', at: closedAt + 10 * MINUTE }],
        },
      };
    }
    if (stage === 'paid') {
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
    creators: seedCreators(now),
    ledger,
    chat: {},
    dayStats,
    focusedDrawId: null,
    nextTemplate,
    completedLive: 0,
  };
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

function settleWinner(draw: Draw, closedAt: number): Draw {
  const publicInput = buildPublicInput(draw.id, draw.ticketsSold, closedAt);
  const { ticket } = pickWinningTicket(draw.serverSeed, publicInput, draw.ticketsSold);
  return { ...draw, publicInput, winningTicket: ticket, winner: holderOf(draw, ticket) };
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

function pushChat(chat: World['chat'], msg: Omit<ChatMessage, 'id'>): World['chat'] {
  const list = chat[msg.drawId] ?? [];
  const next = [
    ...list,
    { ...msg, id: `${msg.ts}-${list.length}-${Math.floor(Math.random() * 1e6)}` },
  ];
  return { ...chat, [msg.drawId]: next.slice(-CHAT_LIMIT) };
}

function bumpToday(dayStats: DayStat[], now: number): DayStat[] {
  const today = startOfDay(now);
  const last = dayStats[dayStats.length - 1];
  if (last && last.day === today)
    return [...dayStats.slice(0, -1), { day: today, draws: last.draws + 1 }];
  return [...dayStats.slice(-29), { day: today, draws: 1 }];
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
  const draws: Record<string, Draw> = {};

  for (const original of Object.values(world.draws)) {
    let draw = original;
    const focused = world.focusedDrawId === draw.id;

    if (draw.status === 'scheduled' && now >= draw.startsAt) {
      draw = { ...draw, status: 'live', viewers: Math.max(draw.viewers, rng.int(80, 240)) };
      events.push({ type: 'live', drawId: draw.id });
    }

    if (draw.status === 'live') {
      const remaining = draw.totalTickets - draw.ticketsSold;
      const perSecond = Math.max(0.8, draw.totalTickets / 210) * draw.heat * (focused ? 1.5 : 1);
      const expectedPurchases = (perSecond * dtSec) / 2.6;
      let purchases = 0;
      let left = expectedPurchases;
      while (left > 0) {
        if (rng.next() < Math.min(left, 1)) purchases++;
        left -= 1;
      }
      for (let i = 0; i < purchases && draw.ticketsSold < draw.totalTickets; i++) {
        const buyer = rng.pick(buyerNames);
        const qty = Math.min(quantityRoll(rng), draw.totalTickets - draw.ticketsSold);
        ({ draw, ledger } = recordPurchase(draw, ledger, buyer, qty, now));
        events.push({ type: 'purchase', drawId: draw.id, buyer, quantity: qty });
        if (focused) {
          chat = pushChat(chat, {
            drawId: draw.id,
            user: buyer,
            text: `bought ${qty} ticket${qty > 1 ? 's' : ''}`,
            ts: now,
            kind: 'purchase',
          });
        }
      }
      const drift = Math.round((rng.next() - 0.45) * 12 * Math.max(1, dtSec));
      draw = { ...draw, viewers: Math.max(40, draw.viewers + drift) };

      if (remaining > 0 && draw.ticketsSold >= draw.totalTickets) {
        draw = {
          ...draw,
          status: 'closing',
          closedAt: now,
          phaseEndsAt: now + CLOSING_REAL_MS * world.speed,
        };
        events.push({ type: 'soldout', drawId: draw.id });
        chat = pushChat(chat, {
          drawId: draw.id,
          user: 'Kismo',
          text: 'Sold out. The draw starts in 5 seconds.',
          ts: now,
          kind: 'system',
        });
      } else if (now >= draw.endsAt) {
        const meetsMinimum = draw.minTickets == null || draw.ticketsSold >= draw.minTickets;
        if (draw.ifNotSoldOut === 'run' && meetsMinimum && draw.ticketsSold > 0) {
          draw = {
            ...draw,
            status: 'closing',
            closedAt: now,
            phaseEndsAt: now + CLOSING_REAL_MS * world.speed,
          };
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
      chat = pushChat(chat, {
        drawId: draw.id,
        user: 'Kismo',
        text: `Ticket #${draw.winningTicket} wins. Congrats ${draw.winner === ME ? 'to you' : draw.winner}!`,
        ts: now,
        kind: 'system',
      });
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

    if (
      focused &&
      (draw.status === 'live' || draw.status === 'closing') &&
      rng.chance(Math.min(0.9, 0.55 * (realDtMs / SECOND)))
    ) {
      const lines = rng.chance(0.4) ? chatLines[draw.item.category] : chatLines.any;
      chat = pushChat(chat, {
        drawId: draw.id,
        user: rng.pick(buyerNames),
        text: rng.pick(lines),
        ts: now,
        kind: 'chat',
      });
      if (draw.creatorId !== ME && rng.chance(0.12)) {
        const host = world.creators[draw.creatorId];
        chat = pushChat(chat, {
          drawId: draw.id,
          user: host?.handle ?? 'host',
          text: rng.pick(hostLines[draw.item.category]),
          ts: now,
          kind: 'host',
        });
      }
    }

    draws[draw.id] = draw;
  }

  let nextTemplate = world.nextTemplate;
  const list = Object.values(draws);
  const live = list.filter((d) => d.status === 'live' && d.creatorId !== ME).length;
  const scheduled = list.filter((d) => d.status === 'scheduled').length;
  if (live + scheduled < TARGET_LIVE + TARGET_SCHEDULED) {
    const lastStart = Math.max(
      now,
      ...list.filter((d) => d.status === 'scheduled').map((d) => d.startsAt),
    );
    const made = drawFromTemplate(
      { nextTemplate },
      now,
      lastStart + rng.int(2, 5) * MINUTE,
      rng,
      newSeed,
    );
    nextTemplate = made.nextTemplate;
    draws[made.draw.id] = made.draw;
  }

  const finished = Object.values(draws)
    .filter((d) => isSettled(d) && !involvesMe(d))
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const removed = new Set<string>();
  for (const d of finished.slice(KEEP_FINISHED)) {
    removed.add(d.id);
    delete draws[d.id];
  }
  if (removed.size > 0) {
    const nextChat = { ...chat };
    for (const id of removed) delete nextChat[id];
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
    world: { ...world, now, draws, ledger, chat, dayStats, nextTemplate, completedLive },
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
): TickResult {
  const draw = world.draws[drawId];
  if (!draw)
    throw new ActionError('This draw is no longer here.', 'Go back and pick another draw.');
  if (draw.creatorId === ME)
    throw new ActionError('This is your own draw.', 'Share it with friends instead.');
  if (draw.status !== 'live')
    throw new ActionError('Ticket sales have closed.', 'Watch the draw or pick another one.');
  const left = draw.totalTickets - draw.ticketsSold;
  if (quantity > left)
    throw new ActionError(
      `Only ${left} ticket${left === 1 ? '' : 's'} left.`,
      `Pick ${left} or fewer.`,
    );
  const quote = quoteOrder(draw.ticketPrice, quantity);
  const balance = balanceOf(world.ledger, Accounts.me);
  if (quote.total > balance)
    throw new ActionError(
      'Not enough coins for this.',
      'Add demo coins in your wallet, or pick fewer tickets.',
    );

  const now = world.now;
  let { draw: next, ledger } = recordPurchase(draw, world.ledger, ME, quantity, now);
  const events: SimEvent[] = [{ type: 'purchase', drawId, buyer: ME, quantity }];
  let chat = pushChat(world.chat, {
    drawId,
    user: displayName,
    text: `bought ${quantity} ticket${quantity > 1 ? 's' : ''}`,
    ts: now,
    kind: 'purchase',
  });
  if (next.ticketsSold >= next.totalTickets) {
    next = {
      ...next,
      status: 'closing',
      closedAt: now,
      phaseEndsAt: now + CLOSING_REAL_MS * world.speed,
    };
    events.push({ type: 'soldout', drawId });
    chat = pushChat(chat, {
      drawId,
      user: 'Kismo',
      text: 'Sold out. The draw starts in 5 seconds.',
      ts: now,
      kind: 'system',
    });
  }
  return { world: { ...world, ledger, chat, draws: { ...world.draws, [drawId]: next } }, events };
}

export type CreateDrawInput = {
  title: string;
  detail: string;
  category: Category;
  value: Cents;
  images: ImageRef[];
  ticketPrice: Cents;
  totalTickets: number;
  minTickets: number | null;
  ifNotSoldOut: 'refund' | 'run';
  durationMinutes: number;
};

export function validateDraw(
  input: Partial<CreateDrawInput>,
): { field: keyof CreateDrawInput; message: string } | null {
  if (!input.title || input.title.trim().length < 3)
    return { field: 'title', message: 'Add an item name (at least 3 letters).' };
  if (!input.images || input.images.length === 0)
    return { field: 'images', message: 'Add at least one photo.' };
  if (!input.category) return { field: 'category', message: 'Pick a category.' };
  if (!input.value || input.value < 100)
    return { field: 'value', message: 'Add what the item is worth.' };
  if (!input.ticketPrice || input.ticketPrice < 100)
    return { field: 'ticketPrice', message: 'Set a ticket price of at least 1 coin.' };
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

export function createDraw(
  world: World,
  input: CreateDrawInput,
  me: Creator,
  newSeed: SeedFn,
): { world: World; drawId: string } {
  const problem = validateDraw(input);
  if (problem) throw new ActionError(problem.message, problem.message);
  const now = world.now;
  const draw = buildDraw(
    {
      ...input,
      creatorId: ME,
      startsAt: now,
      endsAt: now + input.durationMinutes * MINUTE,
      heat: 1.6,
    },
    now,
    newSeed,
  );
  draw.viewers = 64;
  const chat = pushChat(world.chat, {
    drawId: draw.id,
    user: 'Kismo',
    text: 'You’re live. Viewers are joining.',
    ts: now,
    kind: 'system',
  });
  return {
    world: {
      ...world,
      chat,
      creators: { ...world.creators, [ME]: me },
      draws: { ...world.draws, [draw.id]: draw },
    },
    drawId: draw.id,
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
        memo: 'Demo coins',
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
  const c = world.creators[creatorId];
  if (!c) return world;
  return {
    ...world,
    creators: {
      ...world.creators,
      [creatorId]: { ...c, status, verified: status === 'approved' ? c.verified : false },
    },
  };
}

export function postChat(world: World, drawId: string, user: string, text: string): World {
  return {
    ...world,
    chat: pushChat(world.chat, { drawId, user, text, ts: world.now, kind: 'chat' }),
  };
}
