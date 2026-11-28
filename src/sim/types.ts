import type { Entry } from '@/lib/ledger';
import type { Cents } from '@/lib/money';

export type Category = 'sneakers' | 'watches' | 'cards' | 'fashion' | 'tech';

export type ArtKey =
  | 'watch-diver'
  | 'watch-chrono'
  | 'watch-dress'
  | 'sneaker-high'
  | 'sneaker-low'
  | 'sneaker-runner'
  | 'slab'
  | 'booster'
  | 'hoodie'
  | 'bag'
  | 'jacket'
  | 'headphones'
  | 'camera'
  | 'console';

export type ImageRef = { kind: 'art'; art: ArtKey } | { kind: 'uri'; uri: string };

export type CreatorStatus = 'approved' | 'pending' | 'rejected';

export type Creator = {
  id: string;
  name: string;
  handle: string;
  city: string;
  bio: string;
  categories: Category[];
  verified: boolean;
  rating: number;
  ratingCount: number;
  followers: number;
  status: CreatorStatus;
  joinedAt: number;
  appliedAt?: number;
  pastDraws: number;
};

export type DrawStatus = 'scheduled' | 'live' | 'closing' | 'drawing' | 'complete' | 'refunded';

export type DeliveryStage = 'shipping' | 'delivered' | 'paid';

export type Holder = { buyer: string; first: number; count: number; at: number };

export type Item = {
  title: string;
  detail: string;
  category: Category;
  value: Cents;
  images: ImageRef[];
};

export type Draw = {
  id: string;
  creatorId: string;
  item: Item;
  ticketPrice: Cents;
  totalTickets: number;
  ticketsSold: number;
  minTickets: number | null;
  ifNotSoldOut: 'refund' | 'run';
  createdAt: number;
  startsAt: number;
  endsAt: number;
  status: DrawStatus;
  viewers: number;
  heat: number;
  seedHash: string;
  serverSeed: string;
  holders: Holder[];
  closedAt?: number;
  phaseEndsAt?: number;
  publicInput?: string;
  winningTicket?: number;
  winner?: string;
  delivery?: {
    stage: DeliveryStage;
    history: { stage: DeliveryStage; at: number }[];
    nextAt: number;
  };
  completedAt?: number;
};

export type ChatKind = 'chat' | 'purchase' | 'host' | 'system';

export type ChatMessage = {
  id: string;
  drawId: string;
  user: string;
  text: string;
  ts: number;
  kind: ChatKind;
};

export type DayStat = { day: number; draws: number };

export type World = {
  version: number;
  now: number;
  speed: number;
  draws: Record<string, Draw>;
  creators: Record<string, Creator>;
  ledger: Entry[];
  chat: Record<string, ChatMessage[]>;
  dayStats: DayStat[];
  focusedDrawId: string | null;
  nextTemplate: number;
  completedLive: number;
};

export type SimEvent =
  | { type: 'purchase'; drawId: string; buyer: string; quantity: number }
  | { type: 'soldout'; drawId: string }
  | { type: 'winner'; drawId: string; winner: string; ticket: number }
  | { type: 'refunded'; drawId: string }
  | { type: 'delivery'; drawId: string; stage: DeliveryStage }
  | { type: 'live'; drawId: string };

export const ME = 'me';
