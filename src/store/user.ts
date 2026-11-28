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
};

export { economics } from '@config/economics';
