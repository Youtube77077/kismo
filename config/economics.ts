export const economics = {
  baseCurrency: 'EUR',
  sellerRate: 0.08,
  buyerFee: { low: 50, high: 150, stepAt: 1500, stepCurrency: 'USD' },
  fxMargin: 0.015,
  video: { defaultQuality: '480p', pauseInBackground: true, liveTiles: false },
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
