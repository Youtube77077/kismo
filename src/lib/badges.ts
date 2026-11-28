import {
  Eye,
  Flame,
  HeartHandshake,
  Medal,
  Sparkles,
  Store,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';

import type { UserProfile } from '@/store/user';

export type Badge = {
  id: string;
  title: string;
  hint: string;
  icon: LucideIcon;
  earned: boolean;
  progress: number;
};

export function badgesFor(user: UserProfile, wins: number, sellerApproved: boolean): Badge[] {
  const follows = user.follows.filter((f) => f.startsWith('creator:')).length;
  const watched = user.watched.length;
  const best = user.streak.best;
  const b = (
    id: string,
    title: string,
    hint: string,
    icon: LucideIcon,
    value: number,
    target: number,
  ): Badge => ({
    id,
    title,
    hint,
    icon,
    earned: value >= target,
    progress: Math.min(1, value / target),
  });
  return [
    b('first-watch', 'First look', 'Watch your first live show', Eye, watched, 1),
    b('regular', 'Regular', 'Watch 10 different shows', Sparkles, watched, 10),
    b('streak-3', 'On a roll', 'Watch live 3 days in a row', Flame, best, 3),
    b('streak-7', 'Superfan', 'Watch live 7 days in a row', Medal, best, 7),
    b('connector', 'Connector', 'Follow 5 creators', Users, follows, 5),
    b('hearts', 'Big heart', 'Send 50 hearts', HeartHandshake, user.hearts, 50),
    b('winner', 'Winner', 'Win your first draw', Trophy, wins, 1),
    b('seller', 'Shopkeeper', 'Become a seller', Store, sellerApproved ? 1 : 0, 1),
  ];
}
