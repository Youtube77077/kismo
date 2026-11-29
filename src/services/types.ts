import type { OrderQuote } from '@/lib/fees';
import type { Cents } from '@/lib/money';
import type { CreateDrawInput } from '@/sim/engine';
import type { ChatMessage, Creator, DayStat, Draw, Show, SimEvent } from '@/sim/types';
import type { SellerApplication, UserProfile } from '@/store/user';

export type Unsubscribe = () => void;

export type DrawsSnapshot = {
  now: number;
  draws: Record<string, Draw>;
  shows: Record<string, Show>;
  creators: Record<string, Creator>;
  chat: Record<string, ChatMessage[]>;
};

export interface DrawService {
  subscribe(listener: () => void): Unsubscribe;
  getSnapshot(): DrawsSnapshot;
  onEvents(listener: (events: SimEvent[]) => void): Unsubscribe;
  watch(roomId: string | null): void;
  buyTickets(drawId: string, quantity: number): Promise<void>;
  createListing(input: CreateDrawInput): Promise<string>;
  createShow(
    title: string,
    items: CreateDrawInput[],
    opts?: { nextCountdown?: boolean },
  ): Promise<string>;
  moveItem(showId: string, drawId: string, direction: -1 | 1): void;
  setNextCountdown(showId: string, on: boolean): void;
  postChat(roomId: string, text: string): Promise<void>;
  confirmDelivery(drawId: string): Promise<void>;
}

export type TransactionKind = 'tickets' | 'refund' | 'topup' | 'payout' | 'win' | 'cashout';

export type Transaction = {
  id: string;
  kind: TransactionKind;
  ts: number;
  amount: Cents;
  fees: Cents;
  title: string;
  drawId?: string;
  quantity?: number;
};

export type WalletSnapshot = {
  balance: Cents;
  spentToday: Cents;
  transactions: Transaction[];
};

export interface WalletService {
  subscribe(listener: () => void): Unsubscribe;
  getSnapshot(): WalletSnapshot;
  quote(ticketPrice: Cents, quantity: number, opts?: { crossCurrency?: boolean }): OrderQuote;
  addFunds(amount: Cents): Promise<void>;
  cashOut(amount: Cents): Promise<void>;
}

export interface UserService {
  subscribe(listener: () => void): Unsubscribe;
  getSnapshot(): UserProfile;
  isReady(): boolean;
  update(patch: Partial<UserProfile>): Promise<void>;
  applyAsSeller(app: Omit<SellerApplication, 'appliedAt'>): Promise<void>;
  openThread(personId: string, name: string): string;
  sendMessage(threadId: string, text: string): void;
  acceptRequest(threadId: string): void;
  deleteThread(threadId: string): void;
  markRead(threadId: string): void;
  addFriend(personId: string, name: string): void;
  removeFriend(personId: string): void;
  verifyIdentity(): Promise<{ adult: boolean }>;
  trackUsage(seconds: number): void;
  markWatched(showId: string): void;
  resetDemo(): Promise<void>;
}

export type PlatformSnapshot = {
  now: number;
  speed: number;
  ticketSales: Cents;
  sellerFees: Cents;
  buyerFees: Cents;
  revenue: Cents;
  held: Cents;
  paidToSellers: Cents;
  drawsCompleted: number;
  liveDraws: number;
  liveShows: number;
  viewers: number;
  daily: { day: number; sales: Cents; revenue: Cents; draws: number }[];
  pending: Creator[];
  reviewed: Creator[];
};

export interface AdminService {
  subscribe(listener: () => void): Unsubscribe;
  getSnapshot(): PlatformSnapshot;
  setSpeed(speed: number): void;
  setCreatorStatus(id: string, status: Creator['status']): Promise<void>;
}

export type { DayStat };
