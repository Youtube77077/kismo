export const economics = {
  sellerRate: 0.04,
  buyerRate: 0.005,
} as const;

export type Economics = typeof economics;
