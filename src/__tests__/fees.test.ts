import {
  applyRate,
  maxTicketsPerPerson,
  projectDraw,
  quoteOrder,
  settleSeller,
  volumeRate,
} from '@/lib/fees';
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

  it('adds the buyer fee on top of a single ticket', () => {
    const q = quoteOrder(1000, 1);
    expect(q.discount).toBe(0);
    expect(q.fees).toBe(5);
    expect(q.total).toBe(1005);
  });

  it('sums single-ticket fees to the projection', () => {
    let fees = 0;
    for (let i = 0; i < 200; i++) fees += quoteOrder(1000, 1).fees;
    expect(fees).toBe(projectDraw(1000, 200).buyerFees);
  });

  it('gives slight bulk discounts', () => {
    expect(volumeRate(1)).toBe(0);
    expect(volumeRate(4)).toBe(0);
    expect(volumeRate(5)).toBe(0.02);
    expect(volumeRate(12)).toBe(0.04);
    expect(volumeRate(20)).toBe(0.05);
    const q = quoteOrder(1000, 10);
    expect(q.listTotal).toBe(10_000);
    expect(q.discount).toBe(400);
    expect(q.subtotal).toBe(9_600);
    expect(q.fees).toBe(48);
    expect(q.total).toBe(9_648);
  });

  it('caps tickets per person at 10% or the spend cap, whichever is lower', () => {
    expect(maxTicketsPerPerson(1000, 200)).toBe(20);
    expect(maxTicketsPerPerson(5000, 200)).toBe(5);
    expect(maxTicketsPerPerson(100, 30)).toBe(3);
    expect(maxTicketsPerPerson(100, 5)).toBe(1);
  });

  it('rounds half up on whole cents without float drift', () => {
    expect(applyRate(300, 0.005)).toBe(2);
    expect(applyRate(99, 0.005)).toBe(0);
    expect(applyRate(12_345, 0.04)).toBe(494);
  });

  it('keeps settlement whole', () => {
    const s = settleSeller(123_457);
    expect(s.sellerFee + s.payout).toBe(123_457);
  });

  it('rejects bad input', () => {
    expect(() => quoteOrder(1000, 0)).toThrow();
    expect(() => applyRate(10.5, 0.04)).toThrow();
  });
});
