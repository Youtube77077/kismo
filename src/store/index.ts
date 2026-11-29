import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { seedFromBytes } from '@/lib/fair';
import { Accounts, balanceOf, makeEntry } from '@/lib/ledger';
import { createRng } from '@/lib/rng';
import * as engine from '@/sim/engine';
import { ME, type Creator, type SimEvent, type World } from '@/sim/types';

import { storage } from './storage';
import { defaultUser, economics, type SellerApplication, type UserProfile } from './user';

export const newSeed = () => seedFromBytes(Crypto.getRandomBytes(32));

const HOUR_MS = 3_600_000;
const rng = createRng((Date.now() ^ 0x5f3759df) >>> 0);

function freshWorld(now = Date.now()): World {
  const world = engine.createWorld(now, rng, newSeed, { winForMe: true });
  return {
    ...world,
    ledger: world.ledger.concat(
      makeEntry({
        ts: now - 2 * HOUR_MS,
        from: Accounts.mint,
        to: Accounts.me,
        amount: economics.startingBalance,
        kind: 'topup',
        memo: 'Welcome balance',
      }),
    ),
  };
}

type Listener = (events: SimEvent[]) => void;
const listeners = new Set<Listener>();
export function onSimEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function emit(events: SimEvent[]) {
  if (events.length === 0) return;
  for (const l of listeners) l(events);
}

export type AppState = {
  hydrated: boolean;
  world: World;
  user: UserProfile;
  setHydrated: () => void;
  step: (realDtMs: number) => void;
  setSpeed: (speed: number) => void;
  focus: (roomId: string | null) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  buy: (drawId: string, quantity: number) => void;
  createListing: (input: engine.CreateDrawInput) => string;
  createShow: (
    title: string,
    items: engine.CreateDrawInput[],
    opts?: { nextCountdown?: boolean },
  ) => string;
  moveItem: (showId: string, drawId: string, direction: -1 | 1) => void;
  setNextCountdown: (showId: string, on: boolean) => void;
  topUp: (amount: number) => void;
  confirmDelivery: (drawId: string) => void;
  setCreatorStatus: (id: string, status: Creator['status']) => void;
  chat: (roomId: string, text: string) => void;
  applySeller: (app: Omit<SellerApplication, 'appliedAt'>) => void;
  cashOut: (amount: number) => void;
  trackUsage: (seconds: number) => void;
  markWatched: (showId: string) => void;
  resetDemo: () => void;
};

export function dayIndex(ts: number): number {
  const d = new Date(ts);
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86_400_000);
}

export function displayName(user: UserProfile): string {
  return user.name.trim() || 'You';
}

function meAsCreator(user: UserProfile, now: number): Creator {
  return {
    id: ME,
    name: displayName(user),
    handle: (user.name.trim() || 'you').toLowerCase().replace(/[^a-z0-9]+/g, ''),
    city: '',
    bio: 'New on Kismo.',
    categories: user.interests.length ? user.interests : ['tech'],
    verified: false,
    rating: 0,
    ratingCount: 0,
    followers: 0,
    status: 'approved',
    joinedAt: now,
    pastDraws: 0,
    linked: [],
    currency: user.currency,
  };
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      world: freshWorld(),
      user: defaultUser,
      setHydrated: () => set({ hydrated: true }),
      step: (realDtMs) => {
        const { world, events } = engine.tick(get().world, realDtMs, rng, newSeed);
        set({ world });
        emit(events);
      },
      setSpeed: (speed) => set((s) => ({ world: { ...s.world, speed } })),
      focus: (roomId) => set((s) => ({ world: { ...s.world, focusedId: roomId } })),
      updateUser: (patch) => set((s) => ({ user: { ...s.user, ...patch } })),
      buy: (drawId, quantity) => {
        const { world: w0, user } = get();
        const draw = w0.draws[drawId];
        const sellerCurrency = draw ? (w0.creators[draw.creatorId]?.currency ?? 'EUR') : 'EUR';
        const { world, events } = engine.buyTickets(w0, drawId, quantity, displayName(user), {
          crossCurrency: sellerCurrency !== user.currency,
        });
        set({ world });
        emit(events);
      },
      createListing: (input) => {
        const { world, user } = get();
        const result = engine.createListing(
          world,
          input,
          world.creators[ME] ?? meAsCreator(user, world.now),
          newSeed,
        );
        set({ world: result.world });
        return result.drawId;
      },
      createShow: (title, items, opts) => {
        const { world, user } = get();
        const result = engine.createShow(
          world,
          title,
          items,
          world.creators[ME] ?? meAsCreator(user, world.now),
          newSeed,
          opts,
        );
        set({ world: result.world });
        return result.showId;
      },
      moveItem: (showId, drawId, direction) =>
        set((s) => ({ world: engine.moveQueuedItem(s.world, showId, drawId, direction) })),
      setNextCountdown: (showId, on) =>
        set((s) => ({ world: engine.setNextCountdown(s.world, showId, on) })),
      topUp: (amount) => set((s) => ({ world: engine.topUp(s.world, amount) })),
      confirmDelivery: (drawId) => set((s) => ({ world: engine.confirmDelivery(s.world, drawId) })),
      setCreatorStatus: (id, status) =>
        set((s) => ({ world: engine.setCreatorStatus(s.world, id, status) })),
      chat: (drawId, text) =>
        set((s) => ({ world: engine.postChat(s.world, drawId, displayName(s.user), text) })),
      applySeller: (app) =>
        set((s) => {
          const now = s.world.now;
          const social = [app.tiktok, app.instagram, app.youtube].find((h) => h.trim());
          const handle =
            (social ?? app.fullName)
              .replace(/^@/, '')
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9._]/g, '') || 'newseller';
          const me: Creator = {
            ...meAsCreator(s.user, now),
            name: app.fullName.trim(),
            handle,
            bio: app.about.trim() || 'New seller on Kismo.',
            categories: app.categories.length ? app.categories : s.user.interests,
            status: 'pending',
            appliedAt: now,
          };
          return {
            user: { ...s.user, seller: { ...app, appliedAt: now } },
            world: { ...s.world, creators: { ...s.world.creators, [ME]: me } },
          };
        }),
      cashOut: (amount) => {
        const { world } = get();
        if (amount <= 0 || amount > balanceOf(world.ledger, Accounts.me))
          throw new Error('Not enough balance');
        set({
          world: {
            ...world,
            ledger: world.ledger.concat(
              makeEntry({
                ts: world.now,
                from: Accounts.me,
                to: Accounts.bank,
                amount,
                kind: 'cashout',
                memo: 'Cash out',
              }),
            ),
          },
        });
      },
      trackUsage: (seconds) =>
        set((s) => {
          const today = dayIndex(Date.now());
          const usage =
            s.user.usage.day === today
              ? { day: today, seconds: s.user.usage.seconds + seconds }
              : { day: today, seconds };
          return { user: { ...s.user, usage } };
        }),
      markWatched: (showId) =>
        set((s) => {
          const today = dayIndex(Date.now());
          const st = s.user.streak;
          const days = st.lastDay === today ? st.days : st.lastDay === today - 1 ? st.days + 1 : 1;
          const watched = s.user.watched.includes(showId)
            ? s.user.watched
            : [...s.user.watched, showId].slice(-200);
          return {
            user: {
              ...s.user,
              watched,
              streak: { days, lastDay: today, best: Math.max(st.best, days) },
            },
          };
        }),
      resetDemo: () =>
        set((s) => ({
          world: freshWorld(),
          user: { ...defaultUser, appearance: s.user.appearance },
        })),
    }),
    {
      name: 'kismo-demo',
      version: engine.WORLD_VERSION,
      storage,
      partialize: (s) => ({ user: s.user, world: { ...s.world, chat: {}, focusedId: null } }),
      migrate: () => ({ user: defaultUser, world: freshWorld() }) as unknown as AppState,
      merge: (persisted, current) => {
        const p = persisted as Partial<AppState> | undefined;
        if (!p?.world || p.world.version !== engine.WORLD_VERSION) return current;
        const now = Date.now();
        return {
          ...current,
          user: {
            ...defaultUser,
            ...p.user,
            saferPlay: { ...defaultUser.saferPlay, ...p.user?.saferPlay },
            usage: { ...defaultUser.usage, ...p.user?.usage },
            streak: { ...defaultUser.streak, ...p.user?.streak },
          },
          world: { ...p.world, now: Math.max(p.world.now, now), chat: {}, focusedId: null },
        };
      },
      onRehydrateStorage: () => (state) => state?.setHydrated(),
    },
  ),
);

export { engine };
