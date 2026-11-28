import type { Cents } from './money';

export type EntryKind =
  'topup' | 'ticket' | 'fee_hold' | 'buyer_fee' | 'seller_fee' | 'payout' | 'refund' | 'cashout';

export type Entry = {
  id: string;
  ts: number;
  from: string;
  to: string;
  amount: Cents;
  kind: EntryKind;
  drawId?: string;
  memo?: string;
};

export const Accounts = {
  me: 'user:me',
  mint: 'demo:mint',
  bank: 'bank:payouts',
  crowd: 'crowd:buyers',
  sellerFees: 'platform:seller',
  buyerFees: 'platform:buyer',
  escrow: (drawId: string) => `hold:${drawId}`,
  seller: (creatorId: string) => (creatorId === 'me' ? 'user:me' : `seller:${creatorId}`),
} as const;

let counter = 0;
export function entryId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function makeEntry(e: Omit<Entry, 'id'>): Entry {
  if (!Number.isInteger(e.amount) || e.amount <= 0)
    throw new Error('entry amount must be positive cents');
  if (e.from === e.to) throw new Error('entry must move between two accounts');
  return { ...e, id: entryId() };
}

export function balanceOf(entries: readonly Entry[], account: string): Cents {
  let sum = 0;
  for (const e of entries) {
    if (e.to === account) sum += e.amount;
    if (e.from === account) sum -= e.amount;
  }
  return sum;
}

export function balancesByPrefix(entries: readonly Entry[], prefix: string): Cents {
  let sum = 0;
  for (const e of entries) {
    if (e.to.startsWith(prefix)) sum += e.amount;
    if (e.from.startsWith(prefix)) sum -= e.amount;
  }
  return sum;
}

export function trialBalance(entries: readonly Entry[]): Cents {
  const totals = new Map<string, number>();
  for (const e of entries) {
    totals.set(e.to, (totals.get(e.to) ?? 0) + e.amount);
    totals.set(e.from, (totals.get(e.from) ?? 0) - e.amount);
  }
  let sum = 0;
  for (const v of totals.values()) sum += v;
  return sum;
}

export function compactLedger(
  entries: readonly Entry[],
  keep: (e: Entry) => boolean,
  bucketMs: number,
): Entry[] {
  const kept: Entry[] = [];
  const merged = new Map<string, Entry>();
  for (const e of entries) {
    if (keep(e)) {
      kept.push(e);
      continue;
    }
    const bucket = Math.floor(e.ts / bucketMs) * bucketMs;
    const key = `${e.from}|${e.to}|${e.kind}|${bucket}`;
    const existing = merged.get(key);
    if (existing) existing.amount += e.amount;
    else
      merged.set(key, {
        id: `c-${key}`,
        ts: bucket,
        from: e.from,
        to: e.to,
        kind: e.kind,
        amount: e.amount,
      });
  }
  return [...merged.values(), ...kept].sort((a, b) => a.ts - b.ts);
}
