/**
 * Odds that a Solana address (base58 of a 32-byte public key) carries a vanity pattern.
 *
 * Base58 digits are not uniform at the start of an address. A 32-byte value N is encoded as
 * one '1' per leading zero byte followed by the base58 digits of N, so most addresses are 44
 * characters long, and a 44-character address can only start with '2' to 'J' because
 * 58^44 > 2^256. A prefix that starts with a later character only occurs in 43-character
 * addresses, which makes it about 17x rarer than the naive 1 in 58. Prefix odds are therefore
 * computed exactly over the 2^256 key space, treating public keys as uniform 32-byte values.
 * Trailing digits are uniform to within 58^k / 2^256, so suffix odds are 1 in 58 per character.
 */

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

const KEY_BYTES = 32;
const KEY_SPACE = 1n << BigInt(KEY_BYTES * 8);
const B58 = 58n;

/** Every base58 spelling of `pattern` that lowercases to the same text. */
export function caseVariants(pattern: string): string[] {
  let variants = [''];
  for (const ch of pattern) {
    const options = [...new Set([ch.toLowerCase(), ch.toUpperCase()])].filter((c) =>
      BASE58_ALPHABET.includes(c)
    );
    variants = variants.flatMap((v) => options.map((c) => v + c));
  }
  return variants;
}

/** Number of integers in [lo, hi) whose base58 digits (no leading zeros) start with `digits`. */
function countWithLeadingDigits(digits: string, lo: bigint, hi: bigint): bigint {
  let value = 0n;
  for (const ch of digits) {
    value = value * B58 + BigInt(BASE58_ALPHABET.indexOf(ch));
  }

  let count = 0n;
  let scale = 1n; // 58^(L - digits.length) for an encoded length L
  while (value * scale < hi) {
    const start = value * scale > lo ? value * scale : lo;
    const endRaw = (value + 1n) * scale;
    const end = endRaw < hi ? endRaw : hi;
    if (end > start) {
      count += end - start;
    }
    scale *= B58;
  }
  return count;
}

/** Exact count of 32-byte keys whose base58 encoding starts with `prefix` (case-sensitive). */
function keysWithPrefix(prefix: string): bigint {
  const ones = prefix.length - prefix.replace(/^1+/, '').length;
  const rest = prefix.slice(ones);
  if (ones > KEY_BYTES) {
    return 0n;
  }

  // At least `ones` leading zero bytes: N < 2^(8 * (32 - ones)).
  const below = 1n << BigInt(8 * (KEY_BYTES - ones));
  if (rest === '') {
    return below;
  }
  if (ones === KEY_BYTES) {
    return 0n;
  }

  // Exactly `ones` leading zero bytes, then the digits of N must start with `rest`.
  const atLeast = 1n << BigInt(8 * (KEY_BYTES - ones - 1));
  return countWithLeadingDigits(rest, atLeast, below);
}

/** Probability that a random address starts with `prefix`. */
export function prefixProbability(prefix: string, caseInsensitive = false): number {
  if (!prefix) {
    return 1;
  }
  const spellings = caseInsensitive ? caseVariants(prefix) : [prefix];
  const keys = spellings.reduce((sum, p) => sum + keysWithPrefix(p), 0n);
  // Scale before converting so tiny probabilities keep their precision as a Number.
  const SCALE = 10n ** 30n;
  return Number((keys * SCALE) / KEY_SPACE) / 1e30;
}

/** Probability that a random address ends with `suffix`. */
export function suffixProbability(suffix: string, caseInsensitive = false): number {
  if (!suffix) {
    return 1;
  }
  const spellings = caseInsensitive ? caseVariants(suffix).length : 1;
  return spellings / Math.pow(58, suffix.length);
}

/** Expected number of keys to generate before one matches both patterns. */
export function expectedAttempts(opts: {
  prefix?: string;
  suffix?: string;
  caseInsensitive?: boolean;
}): number {
  const p =
    prefixProbability(opts.prefix ?? '', opts.caseInsensitive) *
    suffixProbability(opts.suffix ?? '', opts.caseInsensitive);
  return p > 0 ? 1 / p : Infinity;
}
