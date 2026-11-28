import { applyRate, projectDraw, quoteOrder, settleSeller } from '@/lib/fees';
import { economics } from '@config/economics';

describe('fees', () => {
  it('reads the configured rates', () => {
    expect(economics.sellerRate).toBe(0.04);
    expect(economics.buyerRate).toBe(0.005);
  });

  it('matches the 200 x 10 example', () => {
    const p = projectDraw(1000, 200);
    expect(p.raised).toBe(200_000);
    expect(p.sellerFee).toBe(8_000);
    expect(p.buyerFees).toBe(1_000);
    expect(p.platformTotal).toBe(9_000);
    expect(p.sellerReceives).toBe(192_000);
  });

  it('adds the buyer fee on top of each order', () => {
    const q = quoteOrder(1000, 1);
    expect(q).toEqual({ quantity: 1, ticketPrice: 1000, subtotal: 1000, fees: 5, total: 1005 });
    expect(quoteOrder(1000, 10).total).toBe(10_050);
  });

  it('sums single-ticket fees to the same total as the projection', () => {
    let fees = 0;
    for (let i = 0; i < 200; i++) fees += quoteOrder(1000, 1).fees;
    expect(fees).toBe(projectDraw(1000, 200).buyerFees);
  });

  it('rounds half up on whole cents without float drift', () => {
    expect(applyRate(300, 0.005)).toBe(2);
    expect(applyRate(100, 0.005)).toBe(1);
    expect(applyRate(99, 0.005)).toBe(0);
    expect(applyRate(12_345, 0.04)).toBe(494);
  });

  it('keeps settlement whole', () => {
    const s = settleSeller(123_457);
    expect(s.sellerFee + s.payout).toBe(123_457);
  });

  it('honours custom rates', () => {
    const p = projectDraw(500, 100, { sellerRate: 0.1, buyerRate: 0.01 });
    expect(p.sellerFee).toBe(5_000);
    expect(p.buyerFees).toBe(500);
  });

  it('rejects bad input', () => {
    expect(() => quoteOrder(1000, 0)).toThrow();
    expect(() => applyRate(10.5, 0.04)).toThrow();
  });
});
