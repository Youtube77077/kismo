import {
  buildPublicInput,
  hashSeed,
  pickWinningTicket,
  seedFromBytes,
  verifyDraw,
} from '@/lib/fair';

const seed = 'a3f1c2d4e5b60718293a4b5c6d7e8f90112233445566778899aabbccddeeff00';

describe('provably fair draw', () => {
  it('hashes with SHA-256 (known vector)', () => {
    expect(hashSeed('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('builds the seed from random bytes', () => {
    const s = seedFromBytes(new Uint8Array(32).fill(255));
    expect(s).toHaveLength(64);
    expect(() => seedFromBytes(new Uint8Array(4))).toThrow();
  });

  it('is deterministic', () => {
    const input = buildPublicInput('d1', 200, 1_700_000_000_000);
    const a = pickWinningTicket(seed, input, 200);
    const b = pickWinningTicket(seed, input, 200);
    expect(a).toEqual(b);
    expect(a.ticket).toBeGreaterThanOrEqual(1);
    expect(a.ticket).toBeLessThanOrEqual(200);
  });

  it('changes when any input changes', () => {
    const results = new Set<number>();
    for (let i = 0; i < 20; i++) {
      results.add(
        pickWinningTicket(seed, buildPublicInput('d1', 200, 1_700_000_000_000 + i), 200).ticket,
      );
    }
    expect(results.size).toBeGreaterThan(10);
  });

  it('spreads winners evenly', () => {
    const counts = new Array(10).fill(0);
    for (let i = 0; i < 5000; i++) {
      const { ticket } = pickWinningTicket(`seed-${i}`, 'x:10:0', 10);
      counts[ticket - 1]++;
    }
    for (const c of counts) {
      expect(c).toBeGreaterThan(400);
      expect(c).toBeLessThan(600);
    }
  });

  it('verifies a genuine draw', () => {
    const publicInput = buildPublicInput('d9', 150, 123);
    const { ticket } = pickWinningTicket(seed, publicInput, 150);
    const v = verifyDraw({
      serverSeed: seed,
      seedHash: hashSeed(seed),
      publicInput,
      ticketCount: 150,
      winningTicket: ticket,
    });
    expect(v.valid).toBe(true);
  });

  it('catches a swapped seed or ticket', () => {
    const publicInput = buildPublicInput('d9', 150, 123);
    const { ticket } = pickWinningTicket(seed, publicInput, 150);
    const wrongSeed = verifyDraw({
      serverSeed: seed + '0',
      seedHash: hashSeed(seed),
      publicInput,
      ticketCount: 150,
      winningTicket: ticket,
    });
    expect(wrongSeed.hashMatches).toBe(false);
    const wrongTicket = verifyDraw({
      serverSeed: seed,
      seedHash: hashSeed(seed),
      publicInput,
      ticketCount: 150,
      winningTicket: (ticket % 150) + 1,
    });
    expect(wrongTicket.ticketMatches).toBe(false);
    expect(wrongTicket.valid).toBe(false);
  });
});
