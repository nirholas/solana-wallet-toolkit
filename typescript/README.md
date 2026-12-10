# Solana Vanity Address Generator (TypeScript)

A TypeScript implementation of a Solana vanity address generator using the official `@solana/web3.js` library. This educational tool generates cryptographically secure Solana keypairs where the public address matches your desired prefix and/or suffix pattern.

## ⚠️ Security Notice

This tool generates **private keys** for cryptocurrency wallets. Please understand:

- **Never share** your generated keypair files with anyone
- **Store backups** in secure locations
- **Never commit** keypair files to version control
- The keypair file contains your **private key** - losing it means losing access to your funds

## Features

- 🔐 **Secure Generation**: Uses `@solana/web3.js` Keypair.generate() with cryptographically secure randomness
- 🎯 **Prefix & Suffix Matching**: Find addresses that start and/or end with your pattern
- 🔠 **Case Insensitive**: Optional case-insensitive matching
- 📁 **Solana CLI Compatible**: Output format works with `solana config set --keypair`
- 🔒 **Secure File Permissions**: Keypair files created with 0600 permissions
- ✅ **File Verification**: Verifies written files for integrity
- 📊 **Progress Reporting**: Real-time feedback on generation progress

## Installation

```bash
# Library
npm install solana-vanity-ts

# CLI, without installing
npx solana-vanity-ts --prefix So
```

From source:

```bash
git clone https://github.com/nirholas/solana-wallet-toolkit.git
cd solana-wallet-toolkit/typescript
npm install
npm run build
```

## Quick Start

### CLI Usage

```bash
# Generate an address starting with "So"
npm start -- --prefix So

# Generate an address ending with "na"
npm start -- --suffix na

# Case-insensitive matching
npm start -- --prefix sol --ignore-case

# Both prefix and suffix
npm start -- --prefix So --suffix na

# Specify output file
npm start -- --prefix So --output my-keypair.json

# Show all options
npm start -- --help
```

### Programmatic Usage

```typescript
import { VanityGenerator, saveKeypair } from 'solana-vanity-ts';

async function main() {
  // Create a generator
  const generator = new VanityGenerator({
    prefix: 'So',
    onProgress: (attempts, rate) => {
      console.log(`${attempts} attempts, ${rate}/sec`);
    },
  });

  // Generate the address
  const result = await generator.generate();

  console.log(`Found: ${result.publicKey}`);
  console.log(`Attempts: ${result.attempts}`);

  // Save securely
  await saveKeypair(result.secretKey, `${result.publicKey}.json`);
}

main();
```

## CLI Options

| Option | Short | Description |
|--------|-------|-------------|
| `--prefix <string>` | `-p` | Address prefix to search for (Base58 characters) |
| `--suffix <string>` | `-s` | Address suffix to search for (Base58 characters) |
| `--ignore-case` | `-i` | Enable case-insensitive matching |
| `--output <file>` | `-o` | Output file path (default: `<address>.json`) |
| `--max-attempts <n>` | `-m` | Maximum attempts before giving up |
| `--verbose` | `-v` | Show detailed progress |
| `--overwrite` | | Overwrite existing output file |
| `--security-check` | | Run security checks before generation |
| `--help` | `-h` | Show help |
| `--version` | `-V` | Show version |

### Additional Commands

```bash
# Show information about vanity addresses
npm start -- info

# Validate a pattern
npm start -- validate "Sol"
```

## Base58 Character Set

Solana addresses use Base58 encoding. Valid characters are:

```
123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz
```

**Excluded characters** (to avoid confusion):
- `0` (zero)
- `O` (uppercase O)
- `I` (uppercase I)
- `l` (lowercase L)

## Difficulty Estimates

Finding a vanity address becomes exponentially harder with each additional character, and for a prefix the first character matters most: about 94% of addresses are 44 characters and can only start with `2` to `J`, so a prefix starting with `K` to `z` is about 59x harder. Each leading `1` stands for a zero byte (1 in 256).

| Length | Prefix starting `2` to `H` | Prefix starting `K` to `z` | Suffix |
|--------|----------------------------|----------------------------|--------|
| 1 | ~17 | ~999 | ~58 |
| 2 | ~982 | ~57,960 | ~3,364 |
| 3 | ~57,000 | ~3.4 million | ~195,112 |
| 4 | ~3.3 million | ~195 million | ~11.3 million |
| 5 | ~192 million | ~11.3 billion | ~656 million |
| 6 | ~11.1 billion | ~656 billion | ~38 billion |

`estimateAttempts()` returns these exact figures for any pattern, and `solana-vanity-ts info` prints them with the time at the rate it measures on your machine. These are expected values: half of searches finish within about 0.69x the expected attempts, and 95% within 3x.

## API Reference

### VanityGenerator

```typescript
import { VanityGenerator } from 'solana-vanity-ts';

const generator = new VanityGenerator({
  prefix?: string;      // Address prefix to match
  suffix?: string;      // Address suffix to match
  ignoreCase?: boolean; // Case-insensitive matching (default: false)
  maxAttempts?: number; // Maximum attempts before giving up
  onProgress?: (attempts: number, rate: number) => void;
});

// Generate an address
const result = await generator.generate();
// result.publicKey - The matching address (string)
// result.secretKey - The secret key (Uint8Array)
// result.attempts  - Number of attempts made
// result.duration  - Time taken in milliseconds
```

### saveKeypair

```typescript
import { saveKeypair } from 'solana-vanity-ts';

await saveKeypair(secretKey, outputPath, {
  overwrite?: boolean; // Overwrite existing file (default: false)
  verify?: boolean;    // Verify file after writing (default: true)
});
```

### Validation Functions

```typescript
import {
  validatePrefix,
  validateSuffix,
  isValidBase58Char,
  estimateAttempts,
} from 'solana-vanity-ts';

// Validate a prefix
const result = validatePrefix('Sol');
if (!result.valid) {
  console.log(result.errors);
}

// Check a single character
const isValid = isValidBase58Char('S'); // true
const isInvalid = isValidBase58Char('0'); // false

// Estimate difficulty
const attempts = estimateAttempts('Sol'); // ~3.4 million: 'S' only starts 43-character addresses
```

## Examples

See the [examples/](./examples/) directory:

- **[basic-usage.ts](./examples/basic-usage.ts)** - Simple generation example
- **[with-worker-threads.ts](./examples/with-worker-threads.ts)** - Parallel generation using worker threads
- **[batch-generation.ts](./examples/batch-generation.ts)** - Generate multiple addresses

Run examples with:

```bash
npx ts-node examples/basic-usage.ts
```

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

### Code Quality

```bash
# Lint code
npm run lint

# Fix lint issues
npm run lint:fix

# Check formatting
npm run format:check

# Format code
npm run format

# Type check
npm run typecheck
```

### Building

```bash
# Build TypeScript
npm run build

# Clean build artifacts
npm run clean
```

## Performance

The TypeScript implementation runs on one CPU core, at about 1,000 to 2,000 attempts per second with `@solana/web3.js` (measured on a 2026 cloud workstation; `solana-vanity-ts info` measures yours).

For faster generation, use the **Rust CLI implementation**, which runs on every CPU core, or spread the search over cores with the [worker threads example](./examples/with-worker-threads.ts).
3. Reducing pattern length

## Security Best Practices

1. **Run on trusted hardware** - Don't generate keys on shared or public computers
2. **Verify integrity** - Check that saved files match generated keys
3. **Secure storage** - Use encrypted storage for keypair files
4. **Minimal permissions** - Files are created with 0600 (owner read/write only)
5. **Clear memory** - Use `clearSensitiveData()` to zero out secret keys after use

```typescript
import { clearSensitiveData } from 'solana-vanity-ts';

// After using the secret key
clearSensitiveData(result.secretKey);
```

## Troubleshooting

### "Invalid character" error

Your pattern contains characters not in the Base58 alphabet. Check for:
- Zero (`0`) - use `o` instead
- Uppercase O (`O`) - use `o` instead
- Uppercase I (`I`) - use `i` instead
- Lowercase L (`l`) - use `L` instead

### "File already exists" error

The output file already exists. Either:
- Choose a different output path with `--output`
- Use `--overwrite` to replace the existing file

### Generation is taking too long

Longer patterns take exponentially longer. Consider:
- Shortening your pattern
- Using case-insensitive matching (`--ignore-case`)
- Using the Rust implementation for better performance

## License

Proprietary. See the repository [LICENSE](../LICENSE).

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

## Acknowledgments

- [Solana Web3.js](https://solana-labs.github.io/solana-web3.js/) - Official Solana JavaScript API
- [Commander.js](https://github.com/tj/commander.js/) - CLI framework
- [Chalk](https://github.com/chalk/chalk) - Terminal string styling
