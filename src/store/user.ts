import type { CurrencyCode } from '@config/currencies';

import type { Category } from '@/sim/types';
import type { Appearance } from '@/theme/provider';

export type Goal = 'win' | 'sell' | 'both';

export type SaferPlay = {
  dailyLimit: number | null;
  screenMinutes: number | null;
  coolOffUntil: number | null;
  selfExcluded: boolean;
  reminders: boolean;
};

export type SavedCard = {
  id: string;
  brand: 'Visa' | 'Mastercard' | 'Amex' | 'Card';
  last4: string;
  expMonth: number;
  expYear: number;
  name: string;
};

export type SellerApplication = {
  tiktok: string;
  instagram: string;
  youtube: string;
  fullName: string;
  sellAnything: boolean;
  categories: Category[];
  about: string;
  appliedAt: number;
};

export type ChatEntry = { id: string; from: 'me' | 'them'; text: string; ts: number };

export type ThreadStatus = 'open' | 'request-in' | 'request-out';

export type Thread = {
  id: string;
  personId: string;
  name: string;
  status: ThreadStatus;
  messages: ChatEntry[];
  unread: number;
  updatedAt: number;
};

export type Friend = { id: string; name: string; status: 'pending' | 'friends'; since: number };

const seededAt = Date.now();

export const seedThreads: Thread[] = [
  {
    id: 't-mila',
    personId: 'mila.k',
    name: 'mila.k',
    status: 'request-in',
    unread: 1,
    updatedAt: seededAt - 40 * 60_000,
    messages: [
      {
        id: 'm1',
        from: 'them',
        text: 'Hey! We were in the same sneaker show. Do you collect Retro 5s too?',
        ts: seededAt - 40 * 60_000,
      },
    ],
  },
  {
    id: 't-noor',
    personId: 'noor.collects',
    name: 'noor.collects',
    status: 'request-in',
    unread: 1,
    updatedAt: seededAt - 3 * 3_600_000,
    messages: [
      {
        id: 'm1',
        from: 'them',
        text: 'Hi, are you into graded cards? Always looking for people to trade with.',
        ts: seededAt - 3 * 3_600_000,
      },
    ],
  },
];

export type UserProfile = {
  onboarded: boolean;
  ageConfirmed: boolean;
  birthdate: string | null;
  name: string;
  photo: string | null;
  interests: Category[];
  goal: Goal;
  appearance: Appearance;
  country: string | null;
  currency: CurrencyCode;
  follows: string[];
  saferPlay: SaferPlay;
  cards: SavedCard[];
  defaultCardId: string | null;
  seller: SellerApplication | null;
  idVerifiedAt: number | null;
  usage: { day: number; seconds: number };
  streak: { days: number; lastDay: number | null; best: number };
  watched: string[];
  hearts: number;
  seenDraws: string[];
  celebrated: string[];
  seenLiveGuide: boolean;
  seenHomeTip: boolean;
  threads: Thread[];
  friends: Friend[];
};

export const defaultUser: UserProfile = {
  onboarded: false,
  ageConfirmed: false,
  birthdate: null,
  name: '',
  photo: null,
  interests: [],
  goal: 'win',
  appearance: 'dark',
  country: null,
  currency: 'EUR',
  follows: [],
  saferPlay: {
    dailyLimit: null,
    screenMinutes: null,
    coolOffUntil: null,
    selfExcluded: false,
    reminders: false,
  },
  cards: [],
  defaultCardId: null,
  seller: null,
  idVerifiedAt: null,
  usage: { day: 0, seconds: 0 },
  streak: { days: 0, lastDay: null, best: 0 },
  watched: [],
  hearts: 0,
  seenDraws: [],
  celebrated: [],
  seenLiveGuide: false,
  seenHomeTip: false,
  threads: seedThreads,
  friends: [],
};

export { economics } from '@config/economics';
