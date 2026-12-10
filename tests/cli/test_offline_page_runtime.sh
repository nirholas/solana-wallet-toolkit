#!/bin/bash
# ==============================================================================
# Test: every library API that offline.html calls exists in the scripts it loads
# ==============================================================================
# offline.html calls solana.nacl.sign.detached and solana.bs58.* for signing,
# verifying and Base58 restore, but the @solana/web3.js 1.98.0 IIFE bundle
# exports neither, so those tabs threw "Cannot read properties of undefined".
# This test loads the page's local <script src> files in order into a bare Node
# vm context (no network, no DOM) and checks:
#   1. every solana.<Name> the page uses is exported by the web3.js bundle
#   2. the nacl and bs58 globals the page uses exist and behave correctly
# Keys used here are generated in memory for the check and are never printed.
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

REPO_ROOT="$REPO_ROOT" node --input-type=commonjs - <<'NODE'
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { webcrypto } = require('crypto');

const root = process.env.REPO_ROOT;
const html = fs.readFileSync(path.join(root, 'offline.html'), 'utf8');
const problems = [];

const srcs = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
const inline = [...html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');

const sandbox = { TextEncoder, TextDecoder, URL, crypto: webcrypto, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const src of srcs) {
    if (/^(https?:)?\/\//.test(src)) {
        problems.push(`script loads remote URL ${src}`);
        continue;
    }
    const file = path.join(root, src);
    if (!fs.existsSync(file)) {
        problems.push(`script ${src} does not exist`);
        continue;
    }
    vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: src });
}

const web3 = sandbox.solanaWeb3;
if (!web3) {
    problems.push('solanaWeb3 global is not defined after loading the page scripts');
} else {
    const used = new Set([...inline.matchAll(/\bsolana\.([A-Za-z_]\w*)/g)].map((m) => m[1]));
    for (const name of used) {
        if (!(name in web3)) problems.push(`page calls solana.${name} but the web3.js bundle does not export it`);
    }
}

const nacl = sandbox.nacl;
const bs58 = sandbox.bs58;
if (!nacl || !nacl.sign || !nacl.sign.detached || !nacl.sign.detached.verify) {
    problems.push('nacl.sign.detached(.verify) is not available as a global');
}
if (!bs58 || typeof bs58.encode !== 'function' || typeof bs58.decode !== 'function') {
    problems.push('bs58.encode/decode is not available as a global');
}

if (!problems.length) {
    // Arrays must come from the sandbox realm, as they do in a browser page.
    const U8 = vm.runInContext('Uint8Array', sandbox);
    const bytes = (s) => U8.from(Buffer.from(s));
    const hex = (u8) => Buffer.from(u8).toString('hex');
    if (bs58.encode(bytes('hello world')) !== 'StV1DL6CwTryKyV') problems.push('bs58.encode("hello world") is wrong');
    if (hex(bs58.decode('StV1DL6CwTryKyV')) !== hex(bytes('hello world'))) problems.push('bs58.decode round trip is wrong');
    if (bs58.encode(U8.from([0, 0, 1])) !== '112') problems.push('bs58 does not keep leading zero bytes as 1');
    if (hex(bs58.decode('112')) !== '000001') problems.push('bs58.decode does not restore leading zero bytes');
    let threw = false;
    try { bs58.decode('0OIl'); } catch (e) { threw = true; }
    if (!threw) problems.push('bs58.decode accepts characters outside the Base58 alphabet');

    const kp = web3.Keypair.generate();
    const msg = bytes('offline page check');
    const sig = nacl.sign.detached(msg, kp.secretKey);
    if (!nacl.sign.detached.verify(msg, sig, kp.publicKey.toBytes())) problems.push('nacl sign/verify round trip failed');
    if (nacl.sign.detached.verify(bytes('other'), sig, kp.publicKey.toBytes())) problems.push('nacl verify accepted a wrong message');
    const restored = web3.Keypair.fromSecretKey(bs58.decode(bs58.encode(kp.secretKey)));
    if (restored.publicKey.toBase58() !== kp.publicKey.toBase58()) problems.push('Base58 secret key restore round trip failed');
    const publicKeyB58 = kp.publicKey.toBase58();
    if (bs58.encode(kp.publicKey.toBytes()) !== publicKeyB58) problems.push('bs58.encode disagrees with PublicKey.toBase58');
}

if (problems.length) {
    for (const p of problems) console.log('FAIL: ' + p);
    process.exit(1);
}
console.log('PASS: offline.html API surface exists and nacl/bs58 behave correctly');
NODE
