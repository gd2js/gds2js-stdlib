import { GD_CMP_EPSILON, gdTAU } from "./math.ts";

const PCG_MASK64 = (1n << 64n) - 1n;

const PCG_MULTIPLIER = 6364136223846793005n;

const PCG_DEFAULT_INC = 1442695040888963407n;

let pcgState = 0n;

const pcgInc = ((PCG_DEFAULT_INC << 1n) | 1n) & PCG_MASK64;

function pcgNextUint32(): number {
  const oldState = pcgState;
  pcgState = (oldState * PCG_MULTIPLIER + pcgInc) & PCG_MASK64;
  const xorshifted = Number((((oldState >> 18n) ^ oldState) >> 27n) & 0xffffffffn);
  const rotation = Number((oldState >> 59n) & 0x1fn);
  return ((xorshifted >>> rotation) | (xorshifted << ((-rotation) & 31))) >>> 0;
}

export function gdSeed(value: number): void {
  const seed = BigInt(Math.trunc(value)) & PCG_MASK64;
  pcgState = 0n;
  pcgNextUint32();
  pcgState = (pcgState + seed) & PCG_MASK64;
  pcgNextUint32();
}

export function gdRandomize(): void {
  const mixed = Math.floor(Math.random() * 9007199254740991) + Date.now();
  gdSeed(mixed % 9007199254740991);
}

export function gdRandi(): number {
  return pcgNextUint32();
}

export function gdRandf(): number {
  return Math.fround(pcgNextUint32() / 4294967295);
}

export function gdRandd(): number {
  const protoExpOffset = pcgNextUint32();
  if (protoExpOffset === 0) return 0;
  const significand = (BigInt(pcgNextUint32()) << 32n) | BigInt(pcgNextUint32()) | 0x8000000000000001n;
  return Number(significand) * Math.pow(2, -64 - Math.clz32(protoExpOffset));
}

export function gdRandiRange(from: number, to: number): number {
  if (from === to) return from;
  const lower = Math.min(from, to);
  const upper = Math.max(from, to);
  const diff = (upper - lower) >>> 0;
  if (diff === 0xffffffff) return pcgNextUint32() + lower;
  const bound = diff + 1;
  const threshold = ((-bound) >>> 0) % bound;
  for (;;) {
    const value = pcgNextUint32();
    if (value >= threshold) return (value % bound) + lower;
  }
}

export function gdRandfRange(from: number, to: number): number {
  return gdRandd() * (to - from) + from;
}

export function gdRandfn(mean: number, deviation: number): number {
  let first = gdRandd();
  if (first < GD_CMP_EPSILON) first += GD_CMP_EPSILON;
  return mean + deviation * (Math.cos(gdTAU * gdRandd()) * Math.sqrt(-2 * Math.log(first)));
}
