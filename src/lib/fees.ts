import { rates } from '@config/currencies';
import { economics } from '@config/economics';

import type { Cents } from './money';

function toBasisPoints(rate: number): number {
  return Math.round(rate * 10_000);
}

export function applyRate(amount: Cents, rate: number): Cents {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('amount must be whole cents');
  return Math.floor((amount * toBasisPoints(rate) + 5_000) / 10_000);
}

type Tier = { readonly minQuantity: number; readonly rate: number };

export function volumeRate(
  quantity: number,
  tiers: readonly Tier[] = economics.volumeTiers,
): number {
  let rate = 0;
  for (const t of tiers) if (quantity >= t.minQuantity) rate = Math.max(rate, t.rate);
  return rate;
}

export type OrderQuote = {
  quantity: number;
  ticketPrice: Cents;
  listTotal: Cents;
  discount: Cents;
  discountRate: number;
  subtotal: Cents;
  fees: Cents;
  fx: Cents;
  total: Cents;
};

type FeeRule = {
  readonly low: number;
  readonly high: number;
  readonly stepAt: number;
  readonly stepCurrency: string;
};

export function feePerTicket(ticketPrice: Cents, rule: FeeRule = economics.buyerFee): Cents {
  const stepRate = rates[rule.stepCurrency as keyof typeof rates] ?? 1;
  const priceInStep = Math.round(ticketPrice * stepRate);
  return priceInStep <= rule.stepAt ? rule.low : rule.high;
}

export function quoteOrder(
  ticketPrice: Cents,
  quantity: number,
  opts: { tiers?: readonly Tier[]; crossCurrency?: boolean } = {},
): OrderQuote {
  const tiers = opts.tiers ?? economics.volumeTiers;
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('quantity must be at least 1');
  const listTotal = ticketPrice * quantity;
  const discountRate = volumeRate(quantity, tiers);
  const discount = applyRate(listTotal, discountRate);
  const subtotal = listTotal - discount;
  const fees = feePerTicket(ticketPrice) * quantity;
  const fx = opts.crossCurrency ? applyRate(subtotal + fees, economics.fxMargin) : 0;
  return {
    quantity,
    ticketPrice,
    listTotal,
    discount,
    discountRate,
    subtotal,
    fees,
    fx,
    total: subtotal + fees + fx,
  };
}

export function maxTicketsPerPerson(
  ticketPrice: Cents,
  totalTickets: number,
  limits: { maxShare: number; maxSpend: Cents } = economics,
): number {
  const byShare = Math.max(1, Math.floor(totalTickets * limits.maxShare));
  const bySpend = Math.max(1, Math.floor(limits.maxSpend / Math.max(1, ticketPrice)));
  return Math.min(byShare, bySpend);
}

export type SellerSettlement = { gross: Cents; sellerFee: Cents; payout: Cents };

export function settleSeller(
  gross: Cents,
  sellerRate: number = economics.sellerRate,
): SellerSettlement {
  const sellerFee = applyRate(gross, sellerRate);
  return { gross, sellerFee, payout: gross - sellerFee };
}

export type DrawProjection = {
  raised: Cents;
  sellerFee: Cents;
  buyerFees: Cents;
  platformTotal: Cents;
  sellerReceives: Cents;
};

export function projectDraw(
  ticketPrice: Cents,
  tickets: number,
  sellerRate: number = economics.sellerRate,
): DrawProjection {
  const raised = ticketPrice * tickets;
  const { sellerFee, payout } = settleSeller(raised, sellerRate);
  const buyerFees = feePerTicket(ticketPrice) * tickets;
  return {
    raised,
    sellerFee,
    buyerFees,
    platformTotal: sellerFee + buyerFees,
    sellerReceives: payout,
  };
}

export function allInPrice(ticketPrice: Cents): Cents {
  return ticketPrice + feePerTicket(ticketPrice);
}
