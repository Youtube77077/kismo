import {
  applyRate,
  feePerTicket,
  maxTicketsPerPerson,
  projectDraw,
  quoteOrder,
  settleSeller,
  volumeRate,
} from '@/lib/fees';
import { convert, formatIn, fromCurrency } from '@/lib/money';
import { economics } from '@config/economics';

describe('fees', () => {
  it('reads the configured rates', () => {
    expect(economics.sellerRate).toBe(0.08);
    expect(economics.buyerFee.low).toBe(50);
    expect(economics.buyerFee.high).toBe(150);
    expect(economics.fxMargin).toBe(0.015);
  });

  it('charges 50 cents up to $15 per ticket and 1.50 above', () => {
    expect(feePerTicket(1000)).toBe(50);
    expect(feePerTicket(1388)).toBe(50);
    expect(feePerTicket(1389)).toBe(50);
    expect(feePerTicket(1400)).toBe(150);
    expect(feePerTicket(2500)).toBe(150);
  });

  it('matches the 200 x 10 example with the flat buyer fee', () => {
    const p = projectDraw(1000, 200);
    expect(p.raised).toBe(200_000);
    expect(p.sellerFee).toBe(16_000);
    expect(p.buyerFees).toBe(10_000);
    expect(p.platformTotal).toBe(26_000);
    expect(p.sellerReceives).toBe(184_000);
  });

  it('adds the buyer fee to every ticket', () => {
    expect(quoteOrder(1000, 1)).toMatchObject({ subtotal: 1000, fees: 50, total: 1050 });
    expect(quoteOrder(2000, 3)).toMatchObject({ subtotal: 6000, fees: 450, total: 6450 });
  });

  it('adds 1.5% currency exchange only when currencies differ', () => {
    expect(quoteOrder(2500, 1).fx).toBe(0);
    expect(quoteOrder(2500, 1, { crossCurrency: true })).toMatchObject({
      subtotal: 2500,
      fees: 150,
      fx: 40,
      total: 2690,
    });
  });

  it('gives slight bulk discounts on the ticket part only', () => {
    expect(volumeRate(4)).toBe(0);
    expect(volumeRate(5)).toBe(0.02);
    expect(volumeRate(12)).toBe(0.04);
    expect(volumeRate(20)).toBe(0.05);
    const q = quoteOrder(1000, 10);
    expect(q.discount).toBe(400);
    expect(q.subtotal).toBe(9_600);
    expect(q.fees).toBe(500);
    expect(q.total).toBe(10_100);
  });

  it('caps tickets per person at 10% or the spend cap, whichever is lower', () => {
    expect(maxTicketsPerPerson(1000, 200)).toBe(20);
    expect(maxTicketsPerPerson(5000, 200)).toBe(5);
    expect(maxTicketsPerPerson(100, 30)).toBe(3);
  });

  it('rounds half up on whole cents without float drift', () => {
    expect(applyRate(300, 0.005)).toBe(2);
    expect(applyRate(12_345, 0.04)).toBe(494);
  });

  it('keeps settlement whole', () => {
    const s = settleSeller(123_457);
    expect(s.sellerFee + s.payout).toBe(123_457);
  });

  it('rejects bad input', () => {
    expect(() => quoteOrder(1000, 0)).toThrow();
  });
});

describe('currency conversion', () => {
  it('converts the base price for each viewer', () => {
    expect(convert(1000, 'EUR')).toBe(10);
    expect(convert(1000, 'GBP')).toBeCloseTo(8.5);
    expect(convert(1000, 'USD')).toBeCloseTo(10.8);
  });

  it('turns a seller price in pounds into the base currency', () => {
    expect(fromCurrency(8.5, 'GBP')).toBe(1000);
    expect(fromCurrency(10.8, 'USD')).toBe(1000);
  });

  it('formats in the viewer currency', () => {
    expect(formatIn(1050, 'EUR')).toMatch(/10\.50/);
    expect(formatIn(1000, 'JPY')).toMatch(/1,620/);
  });
});
