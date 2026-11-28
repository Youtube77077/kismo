import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

export function seedFromBytes(bytes: Uint8Array): string {
  if (bytes.length < 16) throw new Error('seed needs at least 16 bytes');
  return bytesToHex(bytes);
}

export function hashSeed(serverSeed: string): string {
  return bytesToHex(sha256(utf8ToBytes(serverSeed)));
}

export function buildPublicInput(drawId: string, ticketsSold: number, closedAt: number): string {
  return `${drawId}:${ticketsSold}:${closedAt}`;
}

const RANGE = 0x1_0000_0000;

export function pickWinningTicket(
  serverSeed: string,
  publicInput: string,
  ticketCount: number,
): { ticket: number; round: number } {
  if (!Number.isInteger(ticketCount) || ticketCount < 1) throw new Error('no tickets to draw from');
  const key = utf8ToBytes(serverSeed);
  const limit = RANGE - (RANGE % ticketCount);
  for (let round = 0; round < 64; round++) {
    const digest = hmac(sha256, key, utf8ToBytes(`${publicInput}:${round}`));
    const value = ((digest[0]! << 24) >>> 0) + (digest[1]! << 16) + (digest[2]! << 8) + digest[3]!;
    if (value < limit) return { ticket: (value % ticketCount) + 1, round };
  }
  throw new Error('could not pick a ticket');
}

export type DrawProof = {
  serverSeed: string;
  seedHash: string;
  publicInput: string;
  ticketCount: number;
  winningTicket: number;
};

export type Verification = {
  recomputedHash: string;
  recomputedTicket: number;
  hashMatches: boolean;
  ticketMatches: boolean;
  valid: boolean;
};

export function verifyDraw(proof: DrawProof): Verification {
  const recomputedHash = hashSeed(proof.serverSeed);
  const { ticket } = pickWinningTicket(proof.serverSeed, proof.publicInput, proof.ticketCount);
  const hashMatches = recomputedHash === proof.seedHash.toLowerCase();
  const ticketMatches = ticket === proof.winningTicket;
  return {
    recomputedHash,
    recomputedTicket: ticket,
    hashMatches,
    ticketMatches,
    valid: hashMatches && ticketMatches,
  };
}
