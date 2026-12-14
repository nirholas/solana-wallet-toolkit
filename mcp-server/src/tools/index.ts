/**
 * MCP Tool Implementations for Solana Wallet Toolkit
 * 
 * SECURITY: Uses ONLY official @solana/web3.js for cryptographic operations.
 * SECURITY: Never logs private keys.
 */

import { Keypair, PublicKey } from '@solana/web3.js';
import bs58 from 'bs58';
import nacl from 'tweetnacl';
import { z } from 'zod';
import { ServerState, ToolResult } from '../types/index.js';
import { 
  PrefixSchema, 
  SuffixSchema, 
  SolanaAddressSchema,
  isValidBase58 
} from '../utils/validation.js';
import { caseVariants, expectedAttempts, prefixProbability } from '../utils/vanity-odds.js';

/**
 * Handle a tool call request
 */
export async function handleToolCall(
  name: string,
  args: Record<string, unknown>,
  state: ServerState
): Promise<ToolResult> {
  switch (name) {
    case 'generate_keypair':
      return handleGenerateKeypair(args, state);
    case 'generate_vanity':
      return handleGenerateVanity(args, state);
    case 'sign_message':
      return handleSignMessage(args, state);
    case 'verify_signature':
      return handleVerifySignature(args);
    case 'validate_address':
      return handleValidateAddress(args);
    case 'estimate_vanity_time':
      return handleEstimateVanityTime(args);
    case 'restore_keypair':
      return handleRestoreKeypair(args, state);
    default:
      return {
        content: [{ type: 'text', text: `Unknown tool: ${name}` }],
        isError: true,
      };
  }
}

// ============================================================================
// GENERATE KEYPAIR TOOL
// ============================================================================

const GenerateKeypairSchema = z.object({
  saveId: z.string().optional(),
});

async function handleGenerateKeypair(
  args: Record<string, unknown>,
  state: ServerState
): Promise<ToolResult> {
  const parsed = GenerateKeypairSchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { saveId } = parsed.data;

  // Generate using official Solana library
  const keypair = await Keypair.generate();
  const publicKey = keypair.publicKey.toBase58();
  const secretKeyBase58 = bs58.encode(keypair.secretKey);
  const keypairArray = JSON.stringify(Array.from(keypair.secretKey));

  // Optionally save for later reference
  if (saveId) {
    state.generatedKeypairs.set(saveId, {
      publicKey,
      secretKey: keypair.secretKey.slice(), // Copy the array
    });
  }

  const responseText = saveId
    ? `Generated keypair (saved as "${saveId}"):\n\nPublic Key: ${publicKey}\n\nSecret Key (Base58): ${secretKeyBase58}\n\n⚠️ SECURITY WARNING: Store the secret key securely and NEVER share it.`
    : `Generated keypair:\n\nPublic Key: ${publicKey}\n\nSecret Key (Base58): ${secretKeyBase58}\n\nKeypair Array (for Solana CLI):\n${keypairArray}\n\n⚠️ SECURITY WARNING: Store the secret key securely and NEVER share it.`;

  return {
    content: [{ type: 'text', text: responseText }],
  };
}

// ============================================================================
// GENERATE VANITY ADDRESS TOOL
// ============================================================================

const VanitySchema = z.object({
  prefix: PrefixSchema.optional(),
  suffix: SuffixSchema.optional(),
  caseInsensitive: z.boolean().default(false),
  timeout: z.number().min(1).max(300).default(60),
  saveId: z.string().optional(),
}).refine(
  (data: { prefix?: string; suffix?: string }) => data.prefix || data.suffix,
  { message: 'At least one of prefix or suffix must be specified' }
);

async function handleGenerateVanity(
  args: Record<string, unknown>,
  state: ServerState
): Promise<ToolResult> {
  const parsed = VanitySchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { prefix, suffix, caseInsensitive, timeout, saveId } = parsed.data;
  
  const startTime = Date.now();
  const timeoutMs = timeout * 1000;
  let attempts = 0;

  const matchPrefix = prefix
    ? caseInsensitive
      ? prefix.toLowerCase()
      : prefix
    : null;
  const matchSuffix = suffix
    ? caseInsensitive
      ? suffix.toLowerCase()
      : suffix
    : null;

  while (Date.now() - startTime < timeoutMs) {
    attempts++;
    const keypair = await Keypair.generate();
    const address = keypair.publicKey.toBase58();
    const checkAddress = caseInsensitive ? address.toLowerCase() : address;

    const prefixMatch = !matchPrefix || checkAddress.startsWith(matchPrefix);
    const suffixMatch = !matchSuffix || checkAddress.endsWith(matchSuffix);

    if (prefixMatch && suffixMatch) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      const secretKeyBase58 = bs58.encode(keypair.secretKey);

      if (saveId) {
        state.generatedKeypairs.set(saveId, {
          publicKey: address,
          secretKey: keypair.secretKey.slice(),
        });
      }

      const pattern = [
        prefix ? `prefix "${prefix}"` : null,
        suffix ? `suffix "${suffix}"` : null,
      ]
        .filter(Boolean)
        .join(' and ');

      return {
        content: [
          {
            type: 'text',
            text: `✅ Found vanity address with ${pattern}!\n\nPublic Key: ${address}\n\nSecret Key (Base58): ${secretKeyBase58}\n\nAttempts: ${attempts.toLocaleString()}\nTime: ${elapsed}s\nRate: ${Math.round(attempts / parseFloat(elapsed)).toLocaleString()} keys/sec\n\n⚠️ SECURITY WARNING: Store the secret key securely and NEVER share it.`,
          },
        ],
      };
    }

    // Yield control periodically to prevent blocking
    if (attempts % 10000 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  return {
    content: [
      {
        type: 'text',
        text: `⏱️ Timeout after ${elapsed}s (${attempts.toLocaleString()} attempts)\n\nPattern not found. Try:\n- A shorter prefix/suffix\n- Case-insensitive matching\n- A longer timeout`,
      },
    ],
    isError: false, // Not an error, just didn't find a match
  };
}

// ============================================================================
// SIGN MESSAGE TOOL
// ============================================================================

const SignMessageSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty'),
  keypairId: z.string().optional(),
  privateKey: z.string().optional(),
}).refine(
  (data: { keypairId?: string; privateKey?: string }) => data.keypairId || data.privateKey,
  { message: 'Either keypairId or privateKey must be provided' }
);

async function handleSignMessage(
  args: Record<string, unknown>,
  state: ServerState
): Promise<ToolResult> {
  const parsed = SignMessageSchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { message, keypairId, privateKey } = parsed.data;

  let secretKey: Uint8Array;
  let publicKeyStr: string;

  try {
    if (keypairId) {
      const stored = state.generatedKeypairs.get(keypairId);
      if (!stored) {
        return {
          content: [{ type: 'text', text: `Keypair "${keypairId}" not found. Generate one first or provide a privateKey.` }],
          isError: true,
        };
      }
      secretKey = stored.secretKey;
      publicKeyStr = stored.publicKey;
    } else if (privateKey) {
      const decoded = bs58.decode(privateKey);
      if (decoded.length !== 64) {
        return {
          content: [{ type: 'text', text: 'Invalid private key length. Expected 64 bytes (Base58 encoded).' }],
          isError: true,
        };
      }
      secretKey = decoded;
      const keypair = await Keypair.fromSecretKey(secretKey);
      publicKeyStr = keypair.publicKey.toBase58();
    } else {
      return {
        content: [{ type: 'text', text: 'No keypair provided' }],
        isError: true,
      };
    }

    // Sign the message using nacl (from @solana/web3.js)
    const messageBytes = new TextEncoder().encode(message);
    const signature = nacl.sign.detached(messageBytes, secretKey);
    const signatureBase58 = bs58.encode(signature);

    return {
      content: [
        {
          type: 'text',
          text: `✅ Message signed successfully!\n\nPublic Key: ${publicKeyStr}\n\nMessage: "${message}"\n\nSignature (Base58): ${signatureBase58}\n\nTo verify, use the verify_signature tool with:\n- message: "${message}"\n- signature: "${signatureBase58}"\n- publicKey: "${publicKeyStr}"`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Signing failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      isError: true,
    };
  }
}

// ============================================================================
// VERIFY SIGNATURE TOOL
// ============================================================================

const VerifySignatureSchema = z.object({
  message: z.string().min(1),
  signature: z.string().min(1),
  publicKey: SolanaAddressSchema,
});

async function handleVerifySignature(
  args: Record<string, unknown>
): Promise<ToolResult> {
  const parsed = VerifySignatureSchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { message, signature, publicKey } = parsed.data;

  try {
    const messageBytes = new TextEncoder().encode(message);
    const signatureBytes = bs58.decode(signature);
    const pubKeyObj = new PublicKey(publicKey);
    const pubKeyBytes = pubKeyObj.toBytes();

    const isValid = nacl.sign.detached.verify(
      messageBytes,
      signatureBytes,
      pubKeyBytes
    );

    if (isValid) {
      return {
        content: [
          {
            type: 'text',
            text: `✅ Signature is VALID!\n\nPublic Key: ${publicKey}\nMessage: "${message}"\nSignature: ${signature.substring(0, 20)}...`,
          },
        ],
      };
    } else {
      return {
        content: [
          {
            type: 'text',
            text: `❌ Signature is INVALID!\n\nThe signature does not match the message and public key.\n\nPossible causes:\n- Wrong public key\n- Message was modified\n- Signature is corrupted`,
          },
        ],
      };
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      isError: true,
    };
  }
}

// ============================================================================
// VALIDATE ADDRESS TOOL
// ============================================================================

const ValidateAddressSchema = z.object({
  address: z.string().min(1),
});

async function handleValidateAddress(
  args: Record<string, unknown>
): Promise<ToolResult> {
  const parsed = ValidateAddressSchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { address } = parsed.data;

  // Check length first
  if (address.length < 32 || address.length > 44) {
    return {
      content: [
        {
          type: 'text',
          text: `❌ Invalid address: Wrong length (${address.length} characters)\n\nSolana addresses are typically 32-44 characters.`,
        },
      ],
    };
  }

  // Check for invalid Base58 characters
  if (!isValidBase58(address)) {
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]+$/;
    const invalidChars = address
      .split('')
      .filter((c: string) => !base58Regex.test(c))
      .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i);
    return {
      content: [
        {
          type: 'text',
          text: `❌ Invalid address: Contains invalid characters: ${invalidChars.join(', ')}\n\nBase58 does not include: 0, O, I, l`,
        },
      ],
    };
  }

  try {
    // Use Solana's PublicKey to validate
    const pubKey = new PublicKey(address);
    const isOnCurve = PublicKey.isOnCurve(pubKey.toBytes());

    return {
      content: [
        {
          type: 'text',
          text: `✅ Valid Solana address!\n\nAddress: ${address}\nLength: ${address.length} characters\nOn Ed25519 curve: ${isOnCurve ? 'Yes (standard keypair)' : 'No (PDA or special address)'}\n\n${
            isOnCurve
              ? 'This appears to be a standard wallet address.'
              : 'This appears to be a Program Derived Address (PDA) or system address.'
          }`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `❌ Invalid address: ${error instanceof Error ? error.message : 'Failed to parse as Solana public key'}`,
        },
      ],
    };
  }
}

// ============================================================================
// ESTIMATE VANITY TIME TOOL
// ============================================================================

const EstimateVanityTimeSchema = z.object({
  prefix: PrefixSchema.optional(),
  suffix: SuffixSchema.optional(),
  caseInsensitive: z.boolean().default(false),
});

/** Keys per second this process generates and checks, measured over a short run. */
async function measureKeysPerSecond(
  prefix: string,
  suffix: string,
  caseInsensitive: boolean
): Promise<number> {
  const p = caseInsensitive ? prefix.toLowerCase() : prefix;
  const s = caseInsensitive ? suffix.toLowerCase() : suffix;
  const run = async (ms: number): Promise<number> => {
    const start = performance.now();
    let n = 0;
    while (performance.now() - start < ms) {
      const address = (await Keypair.generate()).publicKey.toBase58();
      const check = caseInsensitive ? address.toLowerCase() : address;
      check.startsWith(p) && check.endsWith(s);
      n++;
    }
    return n / ((performance.now() - start) / 1000);
  };
  await run(150); // warm the JIT so the measured run reflects a long search
  return run(400);
}

async function handleEstimateVanityTime(
  args: Record<string, unknown>
): Promise<ToolResult> {
  const parsed = EstimateVanityTimeSchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { prefix, suffix, caseInsensitive } = parsed.data;

  if (!prefix && !suffix) {
    return {
      content: [{ type: 'text', text: 'Specify at least one of prefix or suffix' }],
      isError: true,
    };
  }

  const prefixLen = prefix?.length || 0;
  const suffixLen = suffix?.length || 0;
  const totalAttempts = expectedAttempts({ prefix, suffix, caseInsensitive });

  if (!Number.isFinite(totalAttempts)) {
    return {
      content: [
        {
          type: 'text',
          text: `No Solana address can start with "${prefix}": a 32-byte key never encodes to that prefix.`,
        },
      ],
      isError: true,
    };
  }

  const keysPerSecond = await measureKeysPerSecond(prefix ?? '', suffix ?? '', caseInsensitive);
  const seconds = (attempts: number) => attempts / keysPerSecond;

  const formatTime = (secs: number): string => {
    if (secs < 60) return `${secs.toFixed(1)} seconds`;
    if (secs < 3600) return `${(secs / 60).toFixed(1)} minutes`;
    if (secs < 86400) return `${(secs / 3600).toFixed(1)} hours`;
    if (secs < 31536000) return `${(secs / 86400).toFixed(1)} days`;
    const years = secs / 31536000;
    return `${years < 100 ? years.toFixed(1) : Math.round(years).toLocaleString('en-US')} years`;
  };
  const formatCount = (n: number) => Math.round(n).toLocaleString('en-US');

  const patternDesc = [
    prefix ? `prefix "${prefix}" (${prefixLen} chars)` : null,
    suffix ? `suffix "${suffix}" (${suffixLen} chars)` : null,
  ]
    .filter(Boolean)
    .join(' + ');

  const notes: string[] = [];
  if (prefix) {
    // What a uniform 1-in-58-per-character model would predict for this pattern.
    const naive = Math.pow(58, prefixLen) / (caseInsensitive ? caseVariants(prefix).length : 1);
    const actual = 1 / prefixProbability(prefix, caseInsensitive);
    const leadingOnes = prefix.length - prefix.replace(/^1+/, '').length;
    if (leadingOnes > 0) {
      notes.push(
        `Each leading '1' in a Solana address stands for a zero byte at the start of the key, a 1 in 256 chance per '1', so "${prefix}" is about ${Math.round(actual / naive)}x harder than 1 in 58 per character suggests.`
      );
    } else if (actual > naive * 2) {
      notes.push(
        `Prefix "${prefix}" is about ${Math.round(actual / naive)}x harder than 1 in 58 per character suggests: most addresses are 44 characters and can only start with '2' to 'J', so later first characters appear only in the rarer 43-character addresses. Starting the prefix with a character from '2' to 'J' is far cheaper.`
      );
    } else if (actual < naive / 2) {
      notes.push(
        `Prefix "${prefix}" is about ${Math.round(naive / actual)}x easier than 1 in 58 per character suggests, because most addresses are 44 characters and start with '2' to 'J'.`
      );
    }
  }

  // Each key is an independent try, so the number of attempts is geometric:
  // P(found within k attempts) = 1 - (1 - p)^k, giving ln(2) x and ln(20) x the mean.
  const median = totalAttempts * Math.LN2;
  const p95 = totalAttempts * Math.log(20);

  return {
    content: [
      {
        type: 'text',
        text: `📊 Vanity Address Estimation\n\nPattern: ${patternDesc}\nCase-insensitive: ${caseInsensitive}\n\n**Expected attempts:** ${formatCount(totalAttempts)}\n**Estimated time:** ${formatTime(seconds(totalAttempts))} (at ~${formatCount(keysPerSecond)} keys/sec, measured just now in this server)\n**50% chance within:** ${formatCount(median)} attempts (${formatTime(seconds(median))})\n**95% chance within:** ${formatCount(p95)} attempts (${formatTime(seconds(p95))})\n${notes.length ? `\n${notes.join('\n')}\n` : ''}\n💡 Tips:\n- Each extra suffix character, and each prefix character after the first, makes it ~58x harder (fewer with case-insensitive matching)\n- The first prefix character decides most of the cost: '2' to 'J' are the common ones\n- generate_vanity stops at its timeout (max 300s); for longer searches use the Rust CLI in this repository, which runs on every CPU core`,
      },
    ],
  };
}

// ============================================================================
// RESTORE KEYPAIR TOOL
// ============================================================================

const RestoreKeypairSchema = z.object({
  privateKey: z.string().min(1, 'privateKey is required'),
  saveId: z.string().optional(),
});

async function handleRestoreKeypair(
  args: Record<string, unknown>,
  state: ServerState
): Promise<ToolResult> {
  // Seed phrases are refused on purpose: @solana/web3.js has no BIP39 derivation, and a
  // phrase sent here would sit in the conversation transcript.
  if (args.seedPhrase !== undefined) {
    return {
      content: [
        {
          type: 'text',
          text: `Seed phrase recovery is not supported by this MCP server.\n\nRecover from a seed phrase with the official Solana CLI:\n\n\`\`\`bash\nsolana-keygen recover -o wallet.json\n\`\`\`\n\nOr pass the Base58-encoded private key as privateKey.`,
        },
      ],
      isError: true,
    };
  }

  const parsed = RestoreKeypairSchema.safeParse(args);
  if (!parsed.success) {
    return {
      content: [{ type: 'text', text: `Invalid arguments: ${parsed.error.message}` }],
      isError: true,
    };
  }

  const { privateKey, saveId } = parsed.data;

  try {
    // Restore from Base58-encoded private key
    const decoded = bs58.decode(privateKey);
    if (decoded.length !== 64) {
      return {
        content: [
          {
            type: 'text',
            text: `Invalid private key: Expected 64 bytes, got ${decoded.length}`,
          },
        ],
        isError: true,
      };
    }
    const keypair = await Keypair.fromSecretKey(decoded);

    const publicKey = keypair.publicKey.toBase58();

    if (saveId) {
      state.generatedKeypairs.set(saveId, {
        publicKey,
        secretKey: keypair.secretKey.slice(),
      });
    }

    return {
      content: [
        {
          type: 'text',
          text: `✅ Keypair restored successfully!\n\nPublic Key: ${publicKey}\n\n${saveId ? `Saved as "${saveId}" for later use.` : 'Use saveId parameter to save for later reference.'}\n\n⚠️ The private key was verified but is not displayed for security.`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Restoration failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      isError: true,
    };
  }
}
