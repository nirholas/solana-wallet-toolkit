//! Odds that a Solana address (base58 of a 32-byte public key) carries a vanity pattern.
//!
//! Base58 digits are not uniform at the start of an address. A 32-byte value N is encoded as
//! one '1' per leading zero byte followed by the base58 digits of N, so most addresses are 44
//! characters long, and a 44-character address can only start with '2' to 'J' because
//! 58^44 > 2^256. A prefix that starts with a later character only occurs in 43-character
//! addresses, which makes it about 17x rarer than the naive 1 in 58. Prefix odds are therefore
//! computed over the 2^256 key space, treating public keys as uniform 32-byte values (f64 keeps
//! every term well inside its range: 58^45 is about 2.4e79). Trailing digits are uniform to
//! within 58^k / 2^256, so suffix odds are 1 in 58 per character.

use crate::config::BASE58_ALPHABET;
use crate::matcher::MatchTarget;

const KEY_BYTES: i32 = 32;

/// Every base58 spelling of `pattern` that lowercases to the same text.
pub fn case_variants(pattern: &str) -> Vec<String> {
    let mut variants = vec![String::new()];
    for ch in pattern.chars() {
        let mut options: Vec<char> = Vec::with_capacity(2);
        for c in ch.to_lowercase().chain(ch.to_uppercase()) {
            if BASE58_ALPHABET.contains(c) && !options.contains(&c) {
                options.push(c);
            }
        }
        variants = variants
            .iter()
            .flat_map(|v| options.iter().map(move |c| format!("{v}{c}")))
            .collect();
    }
    variants
}

/// Share of the key space whose base58 digits (no leading zeros) start with `digits` and lie
/// in [lo, hi). Values are in units of the whole key space (2^256 = 1.0).
fn share_with_leading_digits(digits: &str, lo: f64, hi: f64) -> f64 {
    let value = digits.chars().fold(0.0_f64, |acc, ch| {
        acc * 58.0 + BASE58_ALPHABET.find(ch).unwrap_or(0) as f64
    });
    let key_space = 2.0_f64.powi(8 * KEY_BYTES);

    let mut share = 0.0;
    let mut scale = 1.0_f64; // 58^(L - digits.len()) for an encoded length L
    while value * scale < hi {
        let start = (value * scale).max(lo);
        let end = ((value + 1.0) * scale).min(hi);
        if end > start {
            share += (end - start) / key_space;
        }
        scale *= 58.0;
    }
    share
}

/// Probability that a random address starts with `prefix` (case-sensitive).
fn single_prefix_probability(prefix: &str) -> f64 {
    let ones = (prefix.len() - prefix.trim_start_matches('1').len()) as i32;
    let rest = &prefix[ones as usize..];
    if ones > KEY_BYTES {
        return 0.0;
    }

    // At least `ones` leading zero bytes: N < 2^(8 * (32 - ones)).
    let below = 2.0_f64.powi(8 * (KEY_BYTES - ones));
    if rest.is_empty() {
        return below / 2.0_f64.powi(8 * KEY_BYTES);
    }
    if ones == KEY_BYTES {
        return 0.0;
    }

    // Exactly `ones` leading zero bytes, then the digits of N must start with `rest`.
    let at_least = 2.0_f64.powi(8 * (KEY_BYTES - ones - 1));
    share_with_leading_digits(rest, at_least, below)
}

/// Probability that a random address starts with `prefix`.
pub fn prefix_probability(prefix: &str, case_insensitive: bool) -> f64 {
    if prefix.is_empty() {
        return 1.0;
    }
    if case_insensitive {
        case_variants(prefix)
            .iter()
            .map(|p| single_prefix_probability(p))
            .sum()
    } else {
        single_prefix_probability(prefix)
    }
}

/// Probability that a random address ends with `suffix`.
pub fn suffix_probability(suffix: &str, case_insensitive: bool) -> f64 {
    if suffix.is_empty() {
        return 1.0;
    }
    let spellings = if case_insensitive {
        case_variants(suffix).len() as f64
    } else {
        1.0
    };
    spellings / 58.0_f64.powi(suffix.len() as i32)
}

/// Probability that one random key matches `target`.
pub fn match_probability(target: &MatchTarget) -> f64 {
    match target {
        MatchTarget::Prefix {
            pattern,
            case_insensitive,
        } => prefix_probability(pattern, *case_insensitive),
        MatchTarget::Suffix {
            pattern,
            case_insensitive,
        } => suffix_probability(pattern, *case_insensitive),
        MatchTarget::Both {
            prefix,
            suffix,
            case_insensitive,
        } => {
            prefix_probability(prefix, *case_insensitive)
                * suffix_probability(suffix, *case_insensitive)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn leading_ones_cost_one_zero_byte_each() {
        assert_eq!(prefix_probability("1", false), 1.0 / 256.0);
        assert_eq!(prefix_probability("11", false), 1.0 / 65536.0);
    }

    #[test]
    fn first_characters_after_j_are_rare() {
        // '2' to 'J' can start a 44-character address; 'K' onwards only a 43-character one.
        assert!(prefix_probability("J", false) > 1.0 / 100.0);
        assert!(prefix_probability("K", false) < 1.0 / 900.0);
    }

    #[test]
    fn case_variants_skip_characters_outside_base58() {
        assert_eq!(case_variants("a"), vec!["a", "A"]);
        assert_eq!(case_variants("i"), vec!["i"]); // 'I' is not base58
        assert_eq!(case_variants("L"), vec!["L"]); // 'l' is not base58
        assert_eq!(case_variants("2b").len(), 2);
    }

    #[test]
    fn first_characters_cover_every_key() {
        let total: f64 = BASE58_ALPHABET
            .chars()
            .map(|c| prefix_probability(&c.to_string(), false))
            .sum();
        assert!(
            (total - 1.0).abs() < 1e-9,
            "first characters sum to {total}"
        );
    }
}
