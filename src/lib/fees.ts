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
  total: Cents;
};

export function quoteOrder(
  ticketPrice: Cents,
  quantity: number,
  rates: { buyerRate: number; volumeTiers: readonly Tier[] } = economics,
): OrderQuote {
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('quantity must be at least 1');
  const listTotal = ticketPrice * quantity;
  const discountRate = volumeRate(quantity, rates.volumeTiers);
  const discount = applyRate(listTotal, discountRate);
  const subtotal = listTotal - discount;
  const fees = applyRate(subtotal, rates.buyerRate);
  return {
    quantity,
    ticketPrice,
    listTotal,
    discount,
    discountRate,
    subtotal,
    fees,
    total: subtotal + fees,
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
  rates: { sellerRate: number; buyerRate: number } = economics,
): DrawProjection {
  const raised = ticketPrice * tickets;
  const { sellerFee, payout } = settleSeller(raised, rates.sellerRate);
  const buyerFees = applyRate(raised, rates.buyerRate);
  return {
    raised,
    sellerFee,
    buyerFees,
    platformTotal: sellerFee + buyerFees,
    sellerReceives: payout,
  };
}
