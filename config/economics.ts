export const economics = {
  currency: 'EUR',
  sellerRate: 0.04,
  buyerRate: 0.005,
  maxShare: 0.1,
  maxSpend: 25_000,
  volumeTiers: [
    { minQuantity: 5, rate: 0.02 },
    { minQuantity: 10, rate: 0.04 },
    { minQuantity: 20, rate: 0.05 },
  ],
  startingBalance: 10_000,
} as const;

export type Economics = typeof economics;
