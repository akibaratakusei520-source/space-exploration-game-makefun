// Starlight Cartographer — deterministic seeded random numbers.
// One clear job: reproducible randomness so a fixed seed rebuilds the same sector.

/** Mulberry32: a small, fast seeded PRNG with a full 32-bit period. */
export function createRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Integer in [min, max] inclusive. */
export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

/** Pick one element of an array. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Fisher-Yates shuffle that returns a new array, leaving the input alone. */
export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Chance check: true with probability p (0..1). */
export function chance(rng, p) {
  return rng() < p;
}

/** Weighted pick: pairs of [weight, value]; weights need not sum to 1. */
export function pickWeighted(rng, pairs) {
  const total = pairs.reduce((sum, [w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [weight, value] of pairs) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return pairs[pairs.length - 1][1];
}

/** A stable hash of a short string, for deriving per-body seeds. */
export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
