// Base58 (Bitcoin alphabet) encoder and decoder used by offline.html.
// @solana/web3.js 1.98.0 does not export bs58, so the page uses this instead.
// Exposes a global `bs58` with encode(Uint8Array) -> string and
// decode(string) -> Uint8Array. decode throws on characters outside the alphabet.
var bs58 = (function () {
    'use strict';
    var ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    var INDEX = {};
    for (var i = 0; i < ALPHABET.length; i++) INDEX[ALPHABET.charAt(i)] = i;

    function encode(bytes) {
        var zeros = 0;
        while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
        var digits = [];
        for (var i = zeros; i < bytes.length; i++) {
            var carry = bytes[i];
            for (var j = 0; j < digits.length; j++) {
                carry += digits[j] << 8;
                digits[j] = carry % 58;
                carry = (carry / 58) | 0;
            }
            while (carry > 0) {
                digits.push(carry % 58);
                carry = (carry / 58) | 0;
            }
        }
        var out = '';
        for (var z = 0; z < zeros; z++) out += '1';
        for (var k = digits.length - 1; k >= 0; k--) out += ALPHABET.charAt(digits[k]);
        return out;
    }

    function decode(text) {
        var zeros = 0;
        while (zeros < text.length && text.charAt(zeros) === '1') zeros++;
        var bytes = [];
        for (var i = zeros; i < text.length; i++) {
            var value = INDEX[text.charAt(i)];
            if (value === undefined) throw new Error('Invalid Base58 character "' + text.charAt(i) + '"');
            var carry = value;
            for (var j = 0; j < bytes.length; j++) {
                carry += bytes[j] * 58;
                bytes[j] = carry & 0xff;
                carry >>= 8;
            }
            while (carry > 0) {
                bytes.push(carry & 0xff);
                carry >>= 8;
            }
        }
        var out = new Uint8Array(zeros + bytes.length);
        for (var k = 0; k < bytes.length; k++) out[zeros + k] = bytes[bytes.length - 1 - k];
        return out;
    }

    return { encode: encode, decode: decode };
})();
