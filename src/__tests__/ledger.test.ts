import { Accounts, balanceOf, compactLedger, makeEntry, trialBalance } from '@/lib/ledger';

describe('ledger', () => {
  const entries = [
    makeEntry({ ts: 1, from: Accounts.mint, to: Accounts.me, amount: 100_000, kind: 'topup' }),
    makeEntry({
      ts: 2,
      from: Accounts.me,
      to: 'hold:d1',
      amount: 1_000,
      kind: 'ticket',
      drawId: 'd1',
    }),
    makeEntry({
      ts: 3,
      from: Accounts.me,
      to: 'hold:d1',
      amount: 5,
      kind: 'fee_hold',
      drawId: 'd1',
    }),
    makeEntry({
      ts: 4,
      from: 'hold:d1',
      to: Accounts.me,
      amount: 1_005,
      kind: 'refund',
      drawId: 'd1',
    }),
  ];

  it('derives balances from entries', () => {
    expect(balanceOf(entries, Accounts.me)).toBe(100_000);
    expect(balanceOf(entries, 'hold:d1')).toBe(0);
  });

  it('always balances', () => {
    expect(trialBalance(entries)).toBe(0);
  });

  it('rejects invalid entries', () => {
    expect(() => makeEntry({ ts: 1, from: 'a', to: 'b', amount: 0, kind: 'topup' })).toThrow();
    expect(() => makeEntry({ ts: 1, from: 'a', to: 'a', amount: 5, kind: 'topup' })).toThrow();
    expect(() => makeEntry({ ts: 1, from: 'a', to: 'b', amount: 1.5, kind: 'topup' })).toThrow();
  });

  it('compacts without changing balances', () => {
    const many = Array.from({ length: 50 }, (_, i) =>
      makeEntry({
        ts: i * 1000,
        from: Accounts.crowd,
        to: 'hold:x',
        amount: 100 + i,
        kind: 'ticket',
        drawId: 'x',
      }),
    );
    const all = [...entries, ...many];
    const compacted = compactLedger(
      all,
      (e) => e.to === Accounts.me || e.from === Accounts.me,
      60_000,
    );
    expect(compacted.length).toBeLessThan(all.length);
    expect(balanceOf(compacted, 'hold:x')).toBe(balanceOf(all, 'hold:x'));
    expect(balanceOf(compacted, Accounts.me)).toBe(balanceOf(all, Accounts.me));
    expect(trialBalance(compacted)).toBe(0);
  });
});
