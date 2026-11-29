import { quoteOrder } from '@/lib/fees';
import { isFriend, newEntryId, pickReply, threadFor, withMessage } from '@/lib/social';
import { Accounts, balanceOf, type Entry } from '@/lib/ledger';
import { startOfDay } from '@/sim/engine';
import { ME, type Draw, type World } from '@/sim/types';
import { onSimEvents, useApp } from '@/store';
import type { Thread } from '@/store/user';

import type {
  AdminService,
  DrawService,
  DrawsSnapshot,
  PlatformSnapshot,
  Transaction,
  UserService,
  WalletService,
  WalletSnapshot,
} from '../types';

const subscribe = (listener: () => void) => useApp.subscribe(listener);
const latency = () => new Promise<void>((r) => setTimeout(r, 220 + Math.random() * 260));

function memo<T>(compute: (w: World) => T, keys: (w: World) => unknown[]): () => T {
  let lastKeys: unknown[] | null = null;
  let last: T;
  return () => {
    const w = useApp.getState().world;
    const k = keys(w);
    if (!lastKeys || k.some((v, i) => v !== lastKeys![i])) {
      last = compute(w);
      lastKeys = k;
    }
    return last;
  };
}

const drawsSnapshot = memo<DrawsSnapshot>(
  (w) => ({ now: w.now, draws: w.draws, shows: w.shows, creators: w.creators, chat: w.chat }),
  (w) => [w.now, w.draws, w.shows, w.creators, w.chat],
);

export const draws: DrawService = {
  subscribe,
  getSnapshot: drawsSnapshot,
  onEvents: onSimEvents,
  watch: (roomId) => useApp.getState().focus(roomId),
  buyTickets: async (drawId, quantity) => {
    useApp.getState().buy(drawId, quantity);
  },
  createListing: async (input) => {
    await latency();
    return useApp.getState().createListing(input);
  },
  createShow: async (title, items, opts) => {
    await latency();
    return useApp.getState().createShow(title, items, opts);
  },
  moveItem: (showId, drawId, direction) => useApp.getState().moveItem(showId, drawId, direction),
  setNextCountdown: (showId, on) => useApp.getState().setNextCountdown(showId, on),
  postChat: async (roomId, text) => {
    useApp.getState().chat(roomId, text);
  },
  confirmDelivery: async (drawId) => {
    await latency();
    useApp.getState().confirmDelivery(drawId);
  },
};

function transactionsFor(ledger: readonly Entry[], drawMap: Record<string, Draw>): Transaction[] {
  const out = new Map<string, Transaction>();
  for (const e of ledger) {
    if (e.from !== Accounts.me && e.to !== Accounts.me) continue;
    const title = e.drawId ? (drawMap[e.drawId]?.item.title ?? 'Draw') : 'Funds added';
    if (e.kind === 'ticket' || e.kind === 'fee_hold') {
      const key = `t-${e.drawId}-${e.ts}`;
      const t = out.get(key) ?? {
        id: key,
        kind: 'tickets' as const,
        ts: e.ts,
        amount: 0,
        fees: 0,
        title,
        drawId: e.drawId,
        quantity: 0,
      };
      t.amount -= e.amount;
      if (e.kind === 'fee_hold') t.fees += e.amount;
      else {
        const d = e.drawId ? drawMap[e.drawId] : undefined;
        t.quantity = d
          ? d.holders
              .filter((h) => h.buyer === ME && h.at === e.ts)
              .reduce((sum, h) => sum + h.count, 0)
          : t.quantity;
      }
      out.set(key, t);
    } else if (e.kind === 'refund') {
      out.set(e.id, {
        id: e.id,
        kind: 'refund',
        ts: e.ts,
        amount: e.amount,
        fees: 0,
        title,
        drawId: e.drawId,
      });
    } else if (e.kind === 'payout') {
      out.set(e.id, {
        id: e.id,
        kind: 'payout',
        ts: e.ts,
        amount: e.amount,
        fees: 0,
        title,
        drawId: e.drawId,
      });
    } else if (e.kind === 'cashout') {
      out.set(e.id, {
        id: e.id,
        kind: 'cashout',
        ts: e.ts,
        amount: -e.amount,
        fees: 0,
        title: 'Cash out to your bank',
      });
    } else if (e.kind === 'topup') {
      out.set(e.id, {
        id: e.id,
        kind: 'topup',
        ts: e.ts,
        amount: e.amount,
        fees: 0,
        title: e.memo ?? 'Demo coins added',
      });
    }
  }
  for (const d of Object.values(drawMap)) {
    if (d.winner === ME && d.completedAt) {
      out.set(`w-${d.id}`, {
        id: `w-${d.id}`,
        kind: 'win',
        ts: d.completedAt,
        amount: 0,
        fees: 0,
        title: d.item.title,
        drawId: d.id,
      });
    }
  }
  return [...out.values()].sort((a, b) => b.ts - a.ts);
}

const walletSnapshot = memo<WalletSnapshot>(
  (w) => {
    const today = startOfDay(w.now);
    let spentToday = 0;
    for (const e of w.ledger) {
      if (e.from === Accounts.me && e.ts >= today && (e.kind === 'ticket' || e.kind === 'fee_hold'))
        spentToday += e.amount;
    }
    return {
      balance: balanceOf(w.ledger, Accounts.me),
      spentToday,
      transactions: transactionsFor(w.ledger, w.draws),
    };
  },
  (w) => [w.ledger, w.draws],
);

export const wallet: WalletService = {
  subscribe,
  getSnapshot: walletSnapshot,
  quote: (price, qty, opts) => quoteOrder(price, qty, opts),
  addFunds: async (amount) => {
    await latency();
    useApp.getState().topUp(amount);
  },
  cashOut: async (amount) => {
    await new Promise((r) => setTimeout(r, 900));
    useApp.getState().cashOut(amount);
  },
};

let lastUser = useApp.getState().user;
export const user: UserService = {
  subscribe,
  getSnapshot: () => {
    const u = useApp.getState().user;
    if (u !== lastUser) lastUser = u;
    return lastUser;
  },
  isReady: () => useApp.getState().hydrated,
  update: async (patch) => useApp.getState().updateUser(patch),
  applyAsSeller: async (app) => {
    await latency();
    useApp.getState().applySeller(app);
    setTimeout(() => useApp.getState().setCreatorStatus(ME, 'approved'), 6000);
  },
  openThread: (personId, name) => {
    const u = useApp.getState().user;
    const existing = threadFor(u.threads, personId);
    if (existing) return existing.id;
    const id = `t-${personId}-${Date.now().toString(36)}`;
    const thread: Thread = {
      id,
      personId,
      name,
      status: 'open',
      messages: [],
      unread: 0,
      updatedAt: Date.now(),
    };
    useApp.getState().updateUser({ threads: [thread, ...u.threads] });
    return id;
  },
  sendMessage: (threadId, text) => {
    const body = text.trim();
    if (!body) return;
    const u = useApp.getState().user;
    const thread = u.threads.find((t) => t.id === threadId);
    if (!thread) return;
    const firstContact = thread.messages.length === 0 && !isFriend(u.friends, thread.personId);
    const sent: Thread = {
      ...withMessage(thread, { id: newEntryId(), from: 'me', text: body, ts: Date.now() }),
      status:
        thread.status === 'request-in' ? 'open' : firstContact ? 'request-out' : thread.status,
    };
    const patch = (t: Thread) =>
      useApp.getState().updateUser({
        threads: [t, ...useApp.getState().user.threads.filter((x) => x.id !== t.id)],
      });
    patch(sent);
    setTimeout(
      () => {
        const current = useApp.getState().user.threads.find((t) => t.id === threadId);
        if (!current) return;
        const reply = {
          id: newEntryId(),
          from: 'them' as const,
          text: pickReply(current),
          ts: Date.now(),
        };
        patch({ ...withMessage(current, reply, 1), status: 'open' });
      },
      firstContact ? 4500 : 2200,
    );
  },
  acceptRequest: (threadId) => {
    const u = useApp.getState().user;
    useApp.getState().updateUser({
      threads: u.threads.map((t) => (t.id === threadId ? { ...t, status: 'open' } : t)),
    });
  },
  deleteThread: (threadId) => {
    const u = useApp.getState().user;
    useApp.getState().updateUser({ threads: u.threads.filter((t) => t.id !== threadId) });
  },
  markRead: (threadId) => {
    const u = useApp.getState().user;
    if (!u.threads.some((t) => t.id === threadId && t.unread > 0)) return;
    useApp.getState().updateUser({
      threads: u.threads.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)),
    });
  },
  addFriend: (personId, name) => {
    const u = useApp.getState().user;
    if (u.friends.some((f) => f.id === personId)) return;
    useApp.getState().updateUser({
      friends: [...u.friends, { id: personId, name, status: 'pending', since: Date.now() }],
    });
    setTimeout(() => {
      const now = useApp.getState().user;
      useApp.getState().updateUser({
        friends: now.friends.map((f) =>
          f.id === personId ? { ...f, status: 'friends', since: Date.now() } : f,
        ),
      });
    }, 4000);
  },
  removeFriend: (personId) => {
    const u = useApp.getState().user;
    useApp.getState().updateUser({ friends: u.friends.filter((f) => f.id !== personId) });
  },
  verifyIdentity: async () => {
    await new Promise((r) => setTimeout(r, 2200));
    const u = useApp.getState().user;
    const born = u.birthdate ? new Date(u.birthdate).getTime() : 0;
    const adult = !born || Date.now() - born >= 18 * 365.25 * 86_400_000;
    if (adult) useApp.getState().updateUser({ idVerifiedAt: Date.now() });
    return { adult };
  },
  trackUsage: (seconds) => useApp.getState().trackUsage(seconds),
  markWatched: (showId) => useApp.getState().markWatched(showId),
  resetDemo: async () => useApp.getState().resetDemo(),
};

const platformSnapshot = memo<PlatformSnapshot>(
  (w) => {
    let ticketSales = 0;
    let paidToSellers = 0;
    const dayMap = new Map<number, { sales: number; revenue: number }>();
    for (const e of w.ledger) {
      const day = startOfDay(e.ts);
      const bucket = dayMap.get(day) ?? { sales: 0, revenue: 0 };
      if (e.kind === 'ticket') {
        ticketSales += e.amount;
        bucket.sales += e.amount;
      } else if (e.kind === 'buyer_fee' || e.kind === 'seller_fee') {
        bucket.revenue += e.amount;
      } else if (e.kind === 'payout') {
        paidToSellers += e.amount;
      }
      dayMap.set(day, bucket);
    }
    const sellerFees = balanceOf(w.ledger, Accounts.sellerFees);
    const buyerFees = balanceOf(w.ledger, Accounts.buyerFees);
    let held = 0;
    for (const e of w.ledger) {
      if (e.to.startsWith('hold:')) held += e.amount;
      if (e.from.startsWith('hold:')) held -= e.amount;
    }
    const list = Object.values(w.draws);
    const liveShows = Object.values(w.shows).filter((x) => x.status === 'live');
    const live = list.filter(
      (d) => d.status === 'live' || d.status === 'closing' || d.status === 'drawing',
    );
    const creators = Object.values(w.creators).filter((c) => c.id !== ME);
    return {
      now: w.now,
      speed: w.speed,
      ticketSales,
      sellerFees,
      buyerFees,
      revenue: sellerFees + buyerFees,
      held,
      paidToSellers,
      drawsCompleted: w.dayStats.reduce((s, d) => s + d.draws, 0),
      liveDraws: live.length,
      liveShows: liveShows.length,
      viewers:
        liveShows.reduce((sum, x) => sum + x.viewers, 0) +
        live.filter((d) => !d.showId).reduce((sum, d) => sum + d.viewers, 0),
      daily: w.dayStats.map((d) => ({
        day: d.day,
        draws: d.draws,
        sales: dayMap.get(d.day)?.sales ?? 0,
        revenue: dayMap.get(d.day)?.revenue ?? 0,
      })),
      pending: creators
        .filter((c) => c.status === 'pending')
        .sort((a, b) => (b.appliedAt ?? 0) - (a.appliedAt ?? 0)),
      reviewed: creators.filter((c) => c.status !== 'pending' && c.appliedAt != null),
    };
  },
  (w) => [w.ledger, w.draws, w.shows, w.creators, w.dayStats, w.speed],
);

export const admin: AdminService = {
  subscribe,
  getSnapshot: platformSnapshot,
  setSpeed: (speed) => useApp.getState().setSpeed(speed),
  setCreatorStatus: async (id, status) => {
    await latency();
    useApp.getState().setCreatorStatus(id, status);
  },
};
