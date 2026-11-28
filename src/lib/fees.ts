import { economics } from '@config/economics';

import type { Cents } from './money';

function toBasisPoints(rate: number): number {
  return Math.round(rate * 10_000);
}

export function applyRate(amount: Cents, rate: number): Cents {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('amount must be whole cents');
  return Math.floor((amount * toBasisPoints(rate) + 5_000) / 10_000);
}

export type OrderQuote = {
  quantity: number;
  ticketPrice: Cents;
  subtotal: Cents;
  fees: Cents;
  total: Cents;
};

export function quoteOrder(
  ticketPrice: Cents,
  quantity: number,
  buyerRate: number = economics.buyerRate,
): OrderQuote {
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('quantity must be at least 1');
  const subtotal = ticketPrice * quantity;
  const fees = applyRate(subtotal, buyerRate);
  return { quantity, ticketPrice, subtotal, fees, total: subtotal + fees };
}

export type SellerSettlement = {
  gross: Cents;
  sellerFee: Cents;
  payout: Cents;
};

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
