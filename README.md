# Solana Wallet Toolkit

[![Rust](https://img.shields.io/badge/rust-stable-orange.svg)](https://www.rust-lang.org/)
[![TypeScript](https://img.shields.io/badge/typescript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Solana](https://img.shields.io/badge/Solana-Official%20SDK-9945FF.svg)](https://solana.com/)

> **Solana Wallet Toolkit is a Rust, TypeScript and shell toolkit that generates Solana keypairs and vanity addresses, signs and verifies messages, and ships an MCP server, built on `solana-sdk` and `@solana/web3.js`.** Try the browser tools at [solana-wallet-toolkit.modelcontextprotocol.name](https://solana-wallet-toolkit.modelcontextprotocol.name/tools).

### Quick start

```bash
git clone https://github.com/nirholas/solana-wallet-toolkit.git
cd solana-wallet-toolkit/rust && cargo build --release

# Find an address that starts with "Sol" (case-insensitive), saved as a Solana CLI keypair file
./target/release/solana-vanity --prefix Sol --ignore-case
```

Use it from an AI assistant instead: `npx -y solana-wallet-toolkit-mcp` starts the MCP server (see [mcp-server/README.md](mcp-server/README.md)).

### Key Features

- **Vanity Address Generation**: custom prefixes and suffixes, optionally case-insensitive
- **Multi-threaded Search**: the Rust CLI searches in parallel on all CPU cores
- **Rust, TypeScript and shell**: a Rust CLI, a Node.js CLI and library (`solana-vanity-ts`), and `solana-keygen grind` wrappers
- **MCP server**: seven tools for AI assistants (`solana-wallet-toolkit-mcp`)
- **Browser tools**: generate, vanity search, batch, restore, sign, verify and validate, running client-side
- **Secure File Output**: keypair files are created with 0600 permissions on Unix
- **Solana CLI Compatible**: output is the 64-byte JSON array that `solana` CLI tools read
- **No network calls**: none of the Rust, TypeScript, MCP or browser tool code makes network requests, so it can run on an air-gapped machine

---

## ⚠️ DISCLAIMER - EDUCATIONAL PURPOSES ONLY - NO LIABILITY

**THIS SOFTWARE IS PROVIDED FOR EDUCATIONAL AND RESEARCH PURPOSES ONLY.**

**DO NOT USE WITH REAL FUNDS WITHOUT THOROUGH SECURITY REVIEW.**

The author(s) accept **NO LIABILITY** for any damages, losses, or consequences arising from the use of this software. By using this software, you acknowledge that you are solely responsible for your actions and any outcomes.

This software is provided "AS IS" without warranty of any kind. The author(s) make no guarantees about the security, correctness, or fitness for any purpose.

**ALWAYS:**
- Audit the code yourself before any use
- Use hardware wallets for significant funds
- Understand that vanity address generation has inherent risks
- Generate keys on an air-gapped, offline machine

---

## 🔒 Security

Key generation and signing are delegated to the Solana libraries rather than written from scratch:

| Implementation | Library | Repository |
|----------------|---------|------------|
| **Rust** | `solana-sdk` 1.18 | [solana-labs/solana](https://github.com/solana-labs/solana) |
| **TypeScript** | `@solana/web3.js` | [solana-labs/solana-web3.js](https://github.com/solana-labs/solana-web3.js) |
| **Shell** | `solana-keygen` | [solana-labs/solana](https://github.com/solana-labs/solana) |

Those libraries pull in their own cryptography: `solana-sdk` uses the dalek curve crates and `@solana/web3.js` uses `@noble/curves`. The browser tools (vanity worker, sign and verify) and the MCP server also call `tweetnacl` directly, and the MCP server uses `bs58`. The toolkit's own code adds the CLI, pattern matching, file output and memory wiping.

### Other Dependencies

These handle CLI, parallelism and file I/O in the Rust CLI and do not generate keys:

| Package | Purpose | Used By |
|---------|---------|---------|
| `clap` | CLI argument parsing | Rust |
| `rayon` | Parallel processing | Rust |
| `serde` | JSON serialization | Rust |
| `zeroize` | Secure memory clearing | Rust |

### What this toolkit does not do

- **It has not had an independent security audit.** The `security/` folder holds the author's own review notes and checklists. Read the code before trusting it with real funds.
- **The MCP server returns secret keys to the AI assistant.** `generate_keypair`, `generate_vanity` and `restore_keypair` put the secret key in the tool result, so it enters the assistant's conversation. Use throwaway keys with it.
- **`offline.html` is a download-and-open-locally page, not a hosted one.** It is not published on the website. It loads only the files next to it (`offline-base58.js` and `vendor/`, which holds `@solana/web3.js` 1.98.0 and `tweetnacl` 1.0.3 exactly as published on npm, with checksums in `vendor/README.md`) and makes no network request. To use it, clone or download the repository, keep those files together, disconnect from the internet and open `offline.html` from disk. For air-gapped key generation the Rust CLI is still the better choice.
- **JavaScript cannot reliably wipe memory.** The TypeScript and MCP code overwrite key buffers on a best-effort basis. Only the Rust CLI uses the `zeroize` crate.

### Security Best Practices

1. **Run offline**: disconnect from the internet when generating wallets
2. **Audit the code**: the source is public, verify it yourself
3. **Never share private keys or keypair files**
4. **Store secrets securely**: use hardware wallets for significant funds
5. **Verify file permissions**: keypair files should be `0600` (owner read/write only)

---

## 📦 Installation

### Rust (Recommended - Fastest)

```bash
# Clone the repository
git clone https://github.com/nirholas/solana-wallet-toolkit.git
cd solana-wallet-toolkit/rust

# Build release binary
cargo build --release

# Binary is at target/release/solana-vanity
```

### TypeScript / Node.js

Requires Node.js 22.20 or later (or 24.5 or later). Use the published library:

```bash
npm install solana-vanity-ts
```

Or build the CLI from the repository:

```bash
cd solana-wallet-toolkit/typescript

# Install dependencies
npm install

# Build
npm run build
```

### Shell Scripts (Uses solana-keygen)

```bash
# Requires Solana CLI tools installed
# https://docs.solana.com/cli/install-solana-cli-tools

cd solana-wallet-toolkit/scripts
chmod +x *.sh
```

---

## 🚀 Usage

### Rust CLI

Run these from `rust/` after `cargo build --release` (the binary is `./target/release/solana-vanity`; the examples below call it as `./solana-vanity`).

```bash
# Generate address starting with "ABC"
./solana-vanity --prefix ABC

# Generate address ending with "XYZ"
./solana-vanity --suffix XYZ

# Both prefix and suffix
./solana-vanity --prefix AB --suffix 99

# Case-insensitive matching
./solana-vanity --prefix abc --ignore-case

# Specify number of threads
./solana-vanity --prefix ABC --threads 8

# Custom output file
./solana-vanity --prefix Sol --output my-wallet.json

# Generate multiple addresses
./solana-vanity --prefix A --count 5

# Estimate time without generating (dry run)
./solana-vanity --prefix ABCD --dry-run

# Quiet mode (just output public key)
./solana-vanity --prefix AB --quiet
```

### TypeScript CLI

```bash
# Using ts-node
npx ts-node src/index.ts --prefix ABC

# Or after building
node dist/index.js --prefix ABC --suffix XYZ
```

### TypeScript Library

```typescript
import { VanityGenerator } from 'solana-vanity-ts';

const generator = new VanityGenerator({
  prefix: 'Sol',
  ignoreCase: true,
  onProgress: (attempts, rate) => {
    console.log(`${attempts} attempts, ${rate}/sec`);
  }
});

const result = await generator.generate();
console.log(`Found: ${result.publicKey}`);
console.log(`Attempts: ${result.attempts}`);
```

### Shell Scripts

```bash
# Generate vanity address using solana-keygen grind
./scripts/generate-vanity.sh Sol

# Batch generate from file
./scripts/batch-generate.sh prefixes.txt

# Verify a keypair file
./scripts/verify-keypair.sh my-wallet.json
```

---

## 🤖 MCP Server for AI Assistants

[`solana-wallet-toolkit-mcp`](https://www.npmjs.com/package/solana-wallet-toolkit-mcp) runs over stdio with no network calls and no API keys. It is registered in the [MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.nirholas/solana-wallet-toolkit`.

```bash
claude mcp add solana-wallet -- npx -y solana-wallet-toolkit-mcp
```

Other clients (Claude Desktop, Cursor):

```json
{
  "mcpServers": {
    "solana-wallet": { "command": "npx", "args": ["-y", "solana-wallet-toolkit-mcp"] }
  }
}
```

Tools: `generate_keypair`, `generate_vanity`, `sign_message`, `verify_signature`, `validate_address`, `estimate_vanity_time`, `restore_keypair` (from a Base58 private key). Keys the tools generate are returned as text, so they enter the conversation: use them for test and throwaway wallets. Details in [mcp-server/README.md](mcp-server/README.md).

---

## ⏱️ Vanity Address Time Estimates

Expected attempts to find a match (exact odds over the 2^256 key space):

| Length | Prefix starting `2` to `H` | Prefix starting `K` to `z` | Suffix |
|--------|----------------------------|----------------------------|--------|
| 1 | ~17 | ~999 | ~58 |
| 2 | ~982 | ~57,960 | ~3,364 |
| 3 | ~57,000 | ~3.4 million | ~195,112 |
| 4 | ~3.3 million | ~195 million | ~11.3 million |
| 5 | ~192 million | ~11.3 billion | ~656 million |
| 6 | ~11.1 billion | ~656 billion | ~38 billion |

The first character of a prefix decides most of the cost. A Solana address is the Base58 encoding of a 32-byte public key, so about 94% of addresses are 44 characters long, and a 44-character address can only start with `2` to `J`. A prefix that starts with `K` to `z` only occurs in the rarer 43-character addresses, which makes it about 59x harder than one starting with `2` to `H` (`J` sits in between, ~70 attempts). Each leading `1` stands for a zero byte (1 in 256). After the first character, and for suffixes, each character is 1 in 58.

Case-insensitive matching (`--ignore-case`) accepts both spellings of each letter: that halves the work for each letter after the first, and a first letter `a` to `h` also accepts the cheap uppercase `A` to `H`. Time depends on your machine: `solana-vanity --prefix ABCD --dry-run` benchmarks this machine and prints the expected time, and the MCP tool `estimate_vanity_time` measures the server it runs on.

---

## 📁 Project Structure

```
solana-wallet-toolkit/
├── rust/                    # High-performance Rust implementation
│   ├── src/
│   │   ├── main.rs          # CLI entry point
│   │   ├── lib.rs           # Library exports
│   │   ├── generator.rs     # Core generation logic
│   │   ├── matcher.rs       # Pattern matching
│   │   ├── output.rs        # File output (Solana CLI format)
│   │   └── security.rs      # Secure memory handling
│   ├── Cargo.toml
│   └── README.md
│
├── typescript/              # Node.js implementation
│   ├── src/
│   │   ├── index.ts         # CLI entry point
│   │   └── lib/
│   │       ├── generator.ts # Core generation logic
│   │       ├── matcher.ts   # Pattern matching
│   │       ├── output.ts    # File output
│   │       └── security.ts  # Security utilities
│   ├── package.json
│   └── README.md
│
├── scripts/                 # Shell script wrappers
│   ├── generate-vanity.sh   # Single address generation
│   ├── batch-generate.sh    # Batch generation
│   ├── verify-keypair.sh    # Keypair verification
│   └── utils.sh             # Shared utilities
│
├── mcp-server/              # MCP server (solana-wallet-toolkit-mcp)
├── website/                 # Next.js static site (browser tools)
├── plugins/                 # Claude Code plugin
│
├── tests/                   # Test suites
│   ├── cli/                 # CLI tests
│   ├── integration/         # Cross-implementation tests
│   ├── fuzz/                # Fuzz testing
│   └── stress/              # Stress tests
│
├── security/                # Security documentation
│   ├── SECURITY_CHECKLIST.md
│   └── audit-*.md
│
├── docs/                    # Documentation and run-all-tests.sh
│   └── cli-guide.md
│
└── tools/                   # Utility tools
    ├── verify-keypair.ts
    └── check-file-permissions.sh
```

---

## 🔍 How It Works

### Key Generation

1. Generate random Ed25519 keypair using `solana-sdk` / `@solana/web3.js`
2. Get the public key (32 bytes)
3. Encode as Base58 string (Solana address format)
4. Check if address matches the pattern
5. Repeat until match found

### Pattern Matching

- **Prefix**: Check if address starts with the pattern
- **Suffix**: Check if address ends with the pattern
- **Case-insensitive**: Compare lowercase versions

### Output Format

Keypairs are saved in Solana CLI JSON format, a JSON array of 64 bytes:
- Bytes 0-31: Ed25519 secret key seed
- Bytes 32-63: Public key

```json
[174,47,154,16,202,193,206,113,199,190,53,133,169,175,31,56,...]
```

This format is compatible with `solana config set --keypair` and other Solana CLI tools.

---

## 🆚 Comparison with solana-keygen grind

`solana-keygen grind` ships with the Solana CLI and is the usual way to grind a vanity address. This toolkit wraps it in shell scripts and adds Rust and TypeScript implementations.

| Feature | This Toolkit | solana-keygen grind |
|---------|-------------|---------------------|
| **Key generation library** | `solana-sdk`, `@solana/web3.js` | Solana CLI (Rust) |
| **Languages** | Rust, TypeScript, Shell | Rust |
| **Multi-threaded** | Yes (Rust CLI) | Yes (`--num-threads`) |
| **Prefix and suffix** | Yes | Yes (`--starts-with`, `--ends-with`, `--starts-and-ends-with`) |
| **Case-insensitive** | Yes (`--ignore-case`) | Yes (`--ignore-case`) |
| **Dry run / time estimate** | Yes (`--dry-run`, browser estimator) | No |
| **Library API** | Yes (Rust crate and `solana-vanity-ts`) | No |
| **Browser tools and MCP server** | Yes | No |
| **License** | Proprietary, source-available | Apache 2.0 |

---

## 🧪 Testing

```bash
# Run all tests
./docs/run-all-tests.sh

# Rust tests
cd rust && cargo test

# TypeScript tests
cd typescript && npm test

# MCP server tests (stdio, keypair/sign/verify round trip)
cd mcp-server && npm test

# Integration tests
./tests/integration/test_keypair_validity.sh
./tests/integration/test_output_compatibility.sh
```

---

## 🤖 For AI / LLM / Vibe Coders

### Quick Copy-Paste Examples

**Rust:**
```rust
use solana_sdk::signer::keypair::Keypair;
use solana_sdk::signature::Signer;

// Generate random keypair
let keypair = Keypair::new();
println!("Address: {}", keypair.pubkey());

// Save to file (Solana CLI format)
let bytes = keypair.to_bytes();
let json = serde_json::to_string(&bytes.to_vec())?;
std::fs::write("keypair.json", json)?;
```

**TypeScript:**
```typescript
import { Keypair } from '@solana/web3.js';

// Generate random keypair (async since @solana/web3.js 3)
const keypair = await Keypair.generate();
console.log('Address:', keypair.publicKey.toBase58());

// Save to file
const json = JSON.stringify(Array.from(keypair.secretKey));
fs.writeFileSync('keypair.json', json, { mode: 0o600 });
```

---

## ❓ FAQ

### What is Solana Wallet Toolkit?

A toolkit for generating Solana keypairs and vanity addresses (addresses that start or end with text you choose), signing and verifying messages with Ed25519, and validating addresses. It has a Rust CLI, a Node.js CLI and library, shell wrappers around `solana-keygen grind`, browser tools and an MCP server.

### Is it free? What license does it use?

There is no price, account or API key anywhere in the code, and the browser tools need no sign-up. The license is not open source: the [LICENSE](LICENSE) file says all rights reserved, and using, copying or modifying the software requires the owner's written permission. The source is public so you can read and audit it.

### Does it need an API key or an internet connection?

No. It never calls a Solana RPC node or any other service. Build or install it, then disconnect from the network before generating keys. The hosted gateway described below is optional and exposes only market-data tools.

### Is it safe to use with real funds?

The software is provided as is and has not had an independent security audit (see the disclaimer above). Generate keys on an offline machine, read the code first, and use a hardware wallet for significant balances.

### How do I generate a vanity address?

Build the Rust CLI and run `./target/release/solana-vanity --prefix ABC`, or run `npx ts-node src/index.ts --prefix ABC` from `typescript/`, or use `scripts/generate-vanity.sh ABC` if the Solana CLI is installed. The result is a Solana CLI keypair file named after the address.

### How long does a vanity address take?

It depends most on the first character. Most addresses are 44 characters and can only start with `2` to `J`, so a 3-character prefix starting with `2` to `H` takes about 57,000 attempts, while one starting with `K` to `z` takes about 3.4 million. Each further character, and each suffix character, multiplies the work by 58. Run `solana-vanity --prefix ABCD --dry-run` (Rust) or the MCP tool `estimate_vanity_time` for the exact figure and the time on your machine.

### How do I use it from Claude, Cursor or another MCP client?

Add `npx -y solana-wallet-toolkit-mcp` as a stdio MCP server. For Claude Desktop that is `{"mcpServers": {"solana-wallet": {"command": "npx", "args": ["-y", "solana-wallet-toolkit-mcp"]}}}`. The server returns secret keys to the assistant, so use it with throwaway keys. Details are in [mcp-server/README.md](mcp-server/README.md).

### Can it restore a wallet from a seed phrase?

No. Restore accepts a JSON byte array or a Base58 secret key. Use `solana-keygen recover` for seed phrases.

### How does it compare to solana-keygen grind?

`solana-keygen grind` also supports prefixes, suffixes and case-insensitive search. This toolkit adds a Rust library, a TypeScript library, a time estimator, browser tools and an MCP server. See the comparison table above.

---

## 📜 License

All rights reserved. See [LICENSE](LICENSE) for details.

---

## 👤 Author

**nich**, [@nichxbt](https://x.com/nichxbt), [github.com/nirholas](https://github.com/nirholas)

---

## 🔗 Related Projects

- **[ethereum-wallet-toolkit](https://github.com/nirholas/ethereum-wallet-toolkit)**: Similar toolkit for Ethereum

---

## 📚 Resources

- [Solana Documentation](https://docs.solana.com/)
- [solana-sdk on crates.io](https://crates.io/crates/solana-sdk)
- [@solana/web3.js on npm](https://www.npmjs.com/package/@solana/web3.js)
- [Ed25519 Specification](https://ed25519.cr.yp.to/)
- [Base58 Encoding](https://en.wikipedia.org/wiki/Binary-to-text_encoding#Base58)

---

### 🏷️ Keywords

`solana` `wallet` `rust` `typescript` `cli` `vanity-address` `keypair` `ed25519` `private-key` `address-generator` `solana-sdk` `web3js` `cryptocurrency` `blockchain` `cold-storage` `offline-wallet` `air-gapped` `source-available` `educational`

---

<p align="center">
  <b>⭐ Star this repo if you find it useful!</b><br>
  <sub>Educational tool for understanding Solana wallet mechanics</sub>
</p>


---

## 🌐 Hosted HTTP Market-Data Endpoint

A hosted gateway at modelcontextprotocol.name exposes four market-data tools over [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports#streamable-http) transport, with no local installation. These are price and DeFi lookups only. The keypair, vanity, signing and verification tools listed in [mcp-server/README.md](mcp-server/README.md) run locally and are not part of the hosted endpoint, so no key material is ever sent to it.

**Endpoint:**
```
https://modelcontextprotocol.name/mcp/solana-wallet-toolkit
```

### Connect from any MCP Client

Add to your MCP client configuration (Claude Desktop, Cursor, etc.):

```json
{
  "mcpServers": {
    "solana-wallet-toolkit": {
      "type": "http",
      "url": "https://modelcontextprotocol.name/mcp/solana-wallet-toolkit"
    }
  }
}
```

### Available Tools (4)

| Tool | Description |
|------|-------------|
| `get_sol_price` | Current SOL price |
| `get_solana_defi` | Solana DeFi protocols |
| `get_price` | Get crypto prices |
| `search_coins` | Search Solana tokens |

### Example Requests

**Current SOL price:**
```bash
curl -X POST https://modelcontextprotocol.name/mcp/solana-wallet-toolkit \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_sol_price","arguments":{}}}'
```

**Solana DeFi protocols:**
```bash
curl -X POST https://modelcontextprotocol.name/mcp/solana-wallet-toolkit \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_solana_defi","arguments":{}}}'
```

**Get crypto prices:**
```bash
curl -X POST https://modelcontextprotocol.name/mcp/solana-wallet-toolkit \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_price","arguments":{"ids":"solana","vs_currencies":"usd"}}}'
```

### List All Tools

```bash
curl -X POST https://modelcontextprotocol.name/mcp/solana-wallet-toolkit \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Also Available On

- **All 27 MCP servers**: See the full catalog at [modelcontextprotocol.name](https://modelcontextprotocol.name)

> Powered by [modelcontextprotocol.name](https://modelcontextprotocol.name), the open MCP HTTP gateway

## Documentation

Live site: **https://solana-wallet-toolkit.modelcontextprotocol.name** · Documentation: **https://solana-wallet-toolkit.modelcontextprotocol.name/docs/** (deployment steps in [docs/deployment.md](docs/deployment.md))

- [Getting started](docs/getting-started.md) covers install and first run.
- [Examples](docs/examples.md) has copy-paste snippets.

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nirholas/solana-wallet-toolkit&type=Date)](https://www.star-history.com/#nirholas/solana-wallet-toolkit&Date)

<!-- three.ws:growth -->
## Support the project

If solana-wallet-toolkit saves you time, **[star it on GitHub](https://github.com/nirholas/solana-wallet-toolkit)**. Stars are how other developers and AI agents find the repositories worth trusting, and they cost you one click.

Know someone who would use it? [Post on X](https://twitter.com/intent/tweet?text=solana-wallet-toolkit%3A%20%E2%98%80%EF%B8%8F%20Solana%20Development%20Toolkit%20%E2%9A%92%EF%B8%8FOfficial%20Solana%20Labs%20libraries%20%F0%9F%94%91%20Vanity%20Address%20Generation%3A%20custom&url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsolana-wallet-toolkit) · [Share on Bluesky](https://bsky.app/intent/compose?text=solana-wallet-toolkit%3A%20%E2%98%80%EF%B8%8F%20Solana%20Development%20Toolkit%20%E2%9A%92%EF%B8%8FOfficial%20Solana%20Labs%20libraries%20%F0%9F%94%91%20Vanity%20Address%20Generation%3A%20custom%20https%3A%2F%2Fgithub.com%2Fnirholas%2Fsolana-wallet-toolkit) · [Share on LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsolana-wallet-toolkit) · [Submit to Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsolana-wallet-toolkit&t=solana-wallet-toolkit%3A%20%E2%98%80%EF%B8%8F%20Solana%20Development%20Toolkit%20%E2%9A%92%EF%B8%8FOfficial%20Solana%20Labs%20libraries%20%F0%9F%94%91%20Vanity%20Address%20Generation%3A%20custom) · [Share on Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Fsolana-wallet-toolkit&title=solana-wallet-toolkit%3A%20%E2%98%80%EF%B8%8F%20Solana%20Development%20Toolkit%20%E2%9A%92%EF%B8%8FOfficial%20Solana%20Labs%20libraries%20%F0%9F%94%91%20Vanity%20Address%20Generation%3A%20custom)

## Built for AI agents too

Coding agents and LLM tooling can read this repo directly: [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt). Point an agent at `https://github.com/nirholas/solana-wallet-toolkit` and it has the context it needs.

## More from the same author

- [All repositories by nirholas](https://github.com/nirholas/nirholas#readme): the full catalog, grouped by topic
- [three.ws](https://three.ws): the platform for 3D AI agents with Solana wallets, a skill marketplace and x402 payments
- Questions or ideas: [open an issue](https://github.com/nirholas/solana-wallet-toolkit/issues) or [start a discussion](https://github.com/nirholas/solana-wallet-toolkit/discussions)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=nirholas/solana-wallet-toolkit)](https://github.com/nirholas/solana-wallet-toolkit/graphs/contributors)

<!-- /three.ws:growth -->

<!-- nirholas:watermark -->

---

<p align="center">
  Built by <a href="https://github.com/nirholas"><b>nirholas</b></a> · <a href="https://x.com/nichxbt">@nichxbt</a> · <a href="https://github.com/nirholas">github.com/nirholas</a>
</p>

<!-- /nirholas:watermark -->
