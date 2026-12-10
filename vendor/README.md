# Vendored browser libraries for offline.html

`offline.html` generates, signs with and displays private keys, so it loads no
script from the network. The two libraries it needs are committed here,
byte-for-byte as published on npm, and verified against the registry's
`dist.integrity` value.

| File | Package | Version | License |
|------|---------|---------|---------|
| `solana-web3.js-1.98.0/solana-web3.js-1.98.0.iife.min.js` | `@solana/web3.js` (`package/lib/index.iife.min.js`) | 1.98.0 | MIT, see `solana-web3.js-1.98.0/LICENSE` |
| `tweetnacl-1.0.3/tweetnacl-1.0.3.nacl-fast.min.js` | `tweetnacl` (`package/nacl-fast.min.js`) | 1.0.3 | Unlicense (public domain), see `tweetnacl-1.0.3/LICENSE` |

## Source

- `@solana/web3.js@1.98.0`: https://registry.npmjs.org/@solana/web3.js/-/web3.js-1.98.0.tgz
  `sha512-nz3Q5OeyGFpFCR+erX2f6JPt3sKhzhYcSycBCSPkWjzSVDh/Rr1FqTVMRe58FKO16/ivTUcuJjeS5MyBvpkbzA==`
- `tweetnacl@1.0.3`: https://registry.npmjs.org/tweetnacl/-/tweetnacl-1.0.3.tgz
  `sha512-6rt+RN7aOi1nGMyC4Xa5DdYiukl2UWCbcJft7YhxReBGQD7OAM8Pbxw6YMo4r2diNEA8FEmu32YOn9rhaiE5yw==`

## Reproduce

```bash
npm view @solana/web3.js@1.98.0 dist.tarball dist.integrity
curl -sSfLO https://registry.npmjs.org/@solana/web3.js/-/web3.js-1.98.0.tgz
echo "sha512-$(openssl dgst -sha512 -binary web3.js-1.98.0.tgz | base64 -w0)"   # must equal dist.integrity
tar xzf web3.js-1.98.0.tgz package/lib/index.iife.min.js
cmp package/lib/index.iife.min.js vendor/solana-web3.js-1.98.0/solana-web3.js-1.98.0.iife.min.js
```

The same steps with `tweetnacl-1.0.3.tgz` and `package/nacl-fast.min.js` reproduce the second file.

## Notes

- The web3.js IIFE bundle ends with a `sourceMappingURL` comment for a map file that is not
  shipped here. Browsers only request it when developer tools are open.
- The bundle contains `Connection` and other RPC code. `offline.html` never calls it.
- The 1.98.0 IIFE bundle does not export `nacl` or `bs58`, so the page uses `tweetnacl`
  (above) and the small `offline-base58.js` at the repository root.
- `tests/cli/test_html_no_remote_resources.sh` and `tests/cli/test_offline_page_runtime.sh`
  guard against remote loads and missing APIs.
