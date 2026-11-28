import type { Category } from '@/sim/types';
import type { Appearance } from '@/theme/provider';

export type Goal = 'win' | 'sell' | 'both';

export type SaferPlay = {
  dailyLimit: number | null;
  coolOffUntil: number | null;
  selfExcluded: boolean;
  reminders: boolean;
};

export type UserProfile = {
  onboarded: boolean;
  ageConfirmed: boolean;
  name: string;
  interests: Category[];
  goal: Goal;
  appearance: Appearance;
  follows: string[];
  saferPlay: SaferPlay;
  seenDraws: string[];
  celebrated: string[];
};

export const defaultUser: UserProfile = {
  onboarded: false,
  ageConfirmed: false,
  name: '',
  interests: [],
  goal: 'win',
  appearance: 'dark',
  follows: [],
  saferPlay: { dailyLimit: null, coolOffUntil: null, selfExcluded: false, reminders: true },
  seenDraws: [],
  celebrated: [],
};

export { economics } from '@config/economics';
