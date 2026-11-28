import type { PhotoKey } from '@/data/photos';

import type { Entry } from '@/lib/ledger';
import type { Cents } from '@/lib/money';

import type { CategoryId } from '@/data/categories';

export type Category = CategoryId;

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
  | 'console'
  | 'lamp'
  | 'perfume'
  | 'skateboard'
  | 'figure'
  | 'vinyl'
  | 'print'
  | 'ring'
  | 'sunglasses'
  | 'guitar'
  | 'comic'
  | 'chair'
  | 'jersey';

export type ImageRef =
  { kind: 'art'; art: ArtKey } | { kind: 'photo'; photo: PhotoKey } | { kind: 'uri'; uri: string };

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
  linked: string[];
  currency?: string;
};

export type DrawStatus =
  'scheduled' | 'queued' | 'live' | 'closing' | 'drawing' | 'complete' | 'refunded';

export type DeliveryStage = 'shipping' | 'delivered' | 'paid';

export type SaleTimer = { kind: 'quiet' | 'fixed'; seconds: number };

export type Holder = { buyer: string; first: number; count: number; at: number };

export type Item = {
  title: string;
  detail: string;
  category: Category;
  sub: string;
  value: Cents;
  images: ImageRef[];
};

export type ShowStatus = 'scheduled' | 'live' | 'ended';

export type Show = {
  id: string;
  creatorId: string;
  title: string;
  status: ShowStatus;
  startsAt: number;
  endedAt?: number;
  advanceAt?: number;
  viewers: number;
  heat: number;
  drawIds: string[];
  nextCountdown: boolean;
};

export type Draw = {
  id: string;
  creatorId: string;
  showId: string | null;
  item: Item;
  ticketPrice: Cents;
  totalTickets: number;
  openEnded?: boolean;
  ticketsSold: number;
  minTickets: number | null;
  ifNotSoldOut: 'refund' | 'run';
  timer: SaleTimer | null;
  lastSaleAt?: number;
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
  roomId: string;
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
  shows: Record<string, Show>;
  creators: Record<string, Creator>;
  ledger: Entry[];
  chat: Record<string, ChatMessage[]>;
  dayStats: DayStat[];
  focusedId: string | null;
  nextTemplate: number;
  nextShowCreator: number;
  completedLive: number;
};

export type SimEvent =
  | { type: 'purchase'; drawId: string; buyer: string; quantity: number }
  | { type: 'soldout'; drawId: string }
  | { type: 'winner'; drawId: string; winner: string; ticket: number }
  | { type: 'refunded'; drawId: string }
  | { type: 'delivery'; drawId: string; stage: DeliveryStage }
  | { type: 'live'; drawId: string }
  | { type: 'next-item'; drawId: string; showId: string };

export const ME = 'me';
