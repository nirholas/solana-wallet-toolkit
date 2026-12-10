// Starts the built server (dist/index.js) over stdio, checks it is the package server.json
// registers with the MCP Registry, and runs a real keypair -> sign -> verify round trip.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const read = (rel) => JSON.parse(readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8'));
const pkg = read('../package.json');
const serverJson = read('../../server.json');

let client;

before(async () => {
  client = new Client({ name: 'solana-wallet-toolkit-test', version: '1.0.0' });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL('../dist/index.js', import.meta.url))],
      stderr: 'ignore',
    })
  );
});

after(async () => {
  await client?.close();
});

const call = async (name, args) => {
  const res = await client.callTool({ name, arguments: args });
  return { isError: res.isError === true, text: res.content[0].text };
};

test('package is the one server.json registers, at the same version', () => {
  assert.equal(pkg.mcpName, serverJson.name);
  const npmEntry = serverJson.packages?.find((p) => p.registryType === 'npm');
  assert.ok(npmEntry, 'server.json has an npm package entry');
  assert.equal(npmEntry.identifier, pkg.name);
  assert.equal(npmEntry.version, pkg.version);
  assert.equal(serverJson.version, pkg.version);
});

test('serverInfo reports the installed package version', () => {
  assert.equal(client.getServerVersion()?.version, pkg.version);
});

test('lists the 7 tools', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), [
    'estimate_vanity_time',
    'generate_keypair',
    'generate_vanity',
    'restore_keypair',
    'sign_message',
    'validate_address',
    'verify_signature',
  ]);
});

test('generates a keypair, signs with it, and verifies the signature', async () => {
  const gen = await call('generate_keypair', { saveId: 'roundtrip' });
  assert.equal(gen.isError, false, gen.text);
  const publicKey = gen.text.match(/Public Key: (\w+)/)[1];

  const valid = await call('validate_address', { address: publicKey });
  assert.equal(valid.isError, false, valid.text);
  assert.match(valid.text, /valid/i);

  const signed = await call('sign_message', { message: 'three.ws test', keypairId: 'roundtrip' });
  assert.equal(signed.isError, false, signed.text);
  assert.match(signed.text, new RegExp(`Public Key: ${publicKey}`));
  const signature = signed.text.match(/Signature \(Base58\): (\w+)/)[1];

  const ok = await call('verify_signature', { message: 'three.ws test', signature, publicKey });
  assert.match(ok.text, /Signature is VALID/);

  const tampered = await call('verify_signature', { message: 'three.ws test!', signature, publicKey });
  assert.match(tampered.text, /Signature is INVALID/);
});

test('restore_keypair advertises only what it does: private key restore, no seed phrases', async () => {
  const { tools } = await client.listTools();
  const restore = tools.find((t) => t.name === 'restore_keypair');
  assert.equal(Object.hasOwn(restore.inputSchema.properties, 'seedPhrase'), false);
  assert.deepEqual(restore.inputSchema.required, ['privateKey']);
  assert.doesNotMatch(restore.description, /seed/i);

  const refused = await call('restore_keypair', {
    seedPhrase: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
  });
  assert.equal(refused.isError, true, 'a seed phrase is rejected as an error, not reported as success');

  const gen = await call('generate_keypair', {});
  const publicKey = gen.text.match(/Public Key: (\w+)/)[1];
  const secret = gen.text.match(/Secret Key \(Base58\): (\w+)/)[1];
  const restored = await call('restore_keypair', { privateKey: secret });
  assert.equal(restored.isError, false, restored.text);
  assert.match(restored.text, new RegExp(publicKey));
});

// Ed25519 public keys are 32 bytes whose base58 leading digits are close to uniform over the
// 2^256 range, so random 32-byte strings show how often a real address starts or ends with a
// pattern. A 44-character address can only start with '2' to 'J'; later letters appear first
// only in 43-character addresses, which makes them far rarer than 1 in 58.
test('estimate_vanity_time matches how often real base58 addresses carry the pattern', async () => {
  const { randomBytes } = await import('node:crypto');
  const bs58 = (await import('bs58')).default;
  const samples = 300_000;
  const addresses = Array.from({ length: samples }, () => bs58.encode(randomBytes(32)));
  const observedAttempts = (match) => samples / addresses.filter(match).length;

  const estimated = async (args) => {
    const res = await call('estimate_vanity_time', args);
    assert.equal(res.isError, false, res.text);
    return Number(res.text.match(/Expected attempts:\*\* ([\d,.]+)/)[1].replace(/,/g, ''));
  };

  const cases = [
    [{ prefix: '2' }, (a) => a.startsWith('2')],
    [{ prefix: 'S' }, (a) => a.startsWith('S')],
    [{ prefix: 's', caseInsensitive: true }, (a) => a.toLowerCase().startsWith('s')],
    [{ suffix: 'z' }, (a) => a.endsWith('z')],
  ];
  for (const [args, match] of cases) {
    const expected = observedAttempts(match);
    const got = await estimated(args);
    const ratio = got / expected;
    assert.ok(ratio > 0.8 && ratio < 1.25, `${JSON.stringify(args)}: estimated ${got}, observed ${expected.toFixed(1)}`);
  }
});

test('solana://config reports the real package version and no made-up key rate', async () => {
  const res = await client.readResource({ uri: 'solana://config' });
  const config = JSON.parse(res.contents[0].text);
  assert.equal(config.version, pkg.version);
  assert.equal(Object.hasOwn(config.performance ?? {}, 'vanityKeysPerSecond'), false);
  assert.equal(config.performance.maxVanityTimeout, 300);
});

test('generate_vanity advertises every argument it accepts', async () => {
  const { tools } = await client.listTools();
  const vanity = tools.find((t) => t.name === 'generate_vanity');
  assert.deepEqual(Object.keys(vanity.inputSchema.properties).sort(), ['caseInsensitive', 'prefix', 'saveId', 'suffix', 'timeout']);
  assert.equal(vanity.inputSchema.properties.timeout.maximum, 300);
});

test('solana://keypair/{id} and solana://address/{pubkey} resolve, without the secret key', async () => {
  const gen = await call('generate_keypair', { saveId: 'resource-check' });
  const publicKey = gen.text.match(/Public Key: (\w+)/)[1];
  const secret = gen.text.match(/Secret Key \(Base58\): (\w+)/)[1];

  const kp = await client.readResource({ uri: 'solana://keypair/resource-check' });
  const kpText = kp.contents[0].text;
  assert.equal(JSON.parse(kpText).publicKey, publicKey);
  assert.equal(kpText.includes(secret), false, 'keypair resource never carries the secret key');

  const addr = await client.readResource({ uri: `solana://address/${publicKey}` });
  assert.match(addr.contents[0].text, new RegExp(publicKey));
  assert.doesNotThrow(() => JSON.parse(addr.contents[0].text));
});

test('the 3 documented prompts are listed and return messages', async () => {
  const { prompts } = await client.listPrompts();
  assert.deepEqual(prompts.map((p) => p.name).sort(), ['batch_generate', 'create_wallet', 'security_audit']);
  for (const p of prompts) {
    const args = Object.fromEntries((p.arguments ?? []).filter((a) => a.required).map((a) => [a.name, '2']));
    const res = await client.getPrompt({ name: p.name, arguments: args });
    assert.ok(res.messages.length > 0, `${p.name} returns messages`);
  }
});
