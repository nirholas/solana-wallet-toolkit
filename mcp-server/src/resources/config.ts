import { createRequire } from 'node:module';
import { ServerState, ResourceResult } from '../types/index.js';

const pkg = createRequire(import.meta.url)('../../package.json') as { version: string };

/**
 * Server configuration interface
 */
interface ServerConfig {
  version: string;
  capabilities: {
    tools: string[];
    resources: string[];
    prompts: string[];
  };
  session: {
    keypairsInMemory: number;
    startedAt: string;
  };
  security: {
    privateKeysLogged: false;
    privateKeysWrittenToDisk: false;
    resourcesExposePrivateKeys: false;
    inputValidation: 'strict';
    memoryZeroization: 'on_shutdown';
  };
  performance: {
    maxVanityTimeout: number;
  };
}

// Track when the server started
const SERVER_START_TIME = new Date().toISOString();

/**
 * Read the server configuration resource
 * Returns current server capabilities, session info, and security settings
 */
export function readConfigResource(state: ServerState): ResourceResult {
  const config: ServerConfig = {
    version: pkg.version,
    capabilities: {
      tools: [
        'generate_keypair',
        'generate_vanity',
        'sign_message',
        'verify_signature',
        'validate_address',
        'estimate_vanity_time',
        'restore_keypair',
      ],
      resources: [
        'solana://keypair/{id}',
        'solana://config',
        'solana://address/{pubkey}',
      ],
      prompts: ['create_wallet', 'security_audit', 'batch_generate'],
    },
    session: {
      keypairsInMemory: state.generatedKeypairs.size,
      startedAt: SERVER_START_TIME,
    },
    security: {
      privateKeysLogged: false,
      privateKeysWrittenToDisk: false,
      resourcesExposePrivateKeys: false,
      inputValidation: 'strict',
      memoryZeroization: 'on_shutdown',
    },
    performance: {
      // Keys per second depend on the machine; estimate_vanity_time measures it live.
      maxVanityTimeout: 300,
    },
  };

  return {
    contents: [
      {
        uri: 'solana://config',
        mimeType: 'application/json',
        text: JSON.stringify(config, null, 2),
      },
    ],
  };
}
