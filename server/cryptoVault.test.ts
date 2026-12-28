import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildVaultManifest,
  decryptBuffer,
  deriveEncryptionKey,
  encryptBuffer,
  resolveConfinedPath,
  resolveProtectedKey,
  signSessionToken,
  verifySessionToken,
} from './cryptoVault.ts';

describe('cryptoVault', () => {
  it('round-trips plaintext buffers with AES-256-GCM and unique IVs', () => {
    const key = deriveEncryptionKey('unit-test-encryption-secret');
    const plaintext = Buffer.from('SRCS MUN 2027 confidential proof', 'utf8');

    const encryptedA = encryptBuffer(plaintext, key);
    const encryptedB = encryptBuffer(plaintext, key);

    assert.notDeepEqual(encryptedA, encryptedB);
    assert.deepEqual(decryptBuffer(encryptedA, key), plaintext);
    assert.deepEqual(decryptBuffer(encryptedB, key), plaintext);
  });

  it('rejects tampered ciphertext via GCM authentication tag', () => {
    const key = deriveEncryptionKey('unit-test-tamper-secret');
    const encrypted = encryptBuffer(Buffer.from('do not tamper', 'utf8'), key);
    const tampered = Buffer.from(encrypted);
    tampered[tampered.length - 1] ^= 0xff;

    assert.throws(() => decryptBuffer(tampered, key));
  });

  it('rejects decryption with a wrong key', () => {
    const keyA = deriveEncryptionKey('secret-alpha');
    const keyB = deriveEncryptionKey('secret-beta');
    const encrypted = encryptBuffer(Buffer.from('protected bytes', 'utf8'), keyA);

    assert.throws(() => decryptBuffer(encrypted, keyB));
  });

  it('enforces directory confinement against path traversal', () => {
    const base = path.resolve('/tmp/vault-root');
    const safe = resolveConfinedPath(base, 'passes/page-01.jpg');
    assert.equal(safe, path.resolve(base, 'passes/page-01.jpg'));

    assert.throws(() => resolveConfinedPath(base, '../secret.txt'));
    assert.throws(() => resolveConfinedPath(base, '/etc/passwd'));
  });

  it('signs and verifies short-lived HMAC-SHA256 session tokens', () => {
    const signingKey = deriveEncryptionKey('session-signing-secret');
    const now = 1_700_000_000_000;
    const { token, expiresAt } = signSessionToken(signingKey, now);

    assert.equal(verifySessionToken(token, signingKey, now + 1000), true);
    assert.equal(verifySessionToken(token, signingKey, expiresAt + 1), false);
    assert.equal(verifySessionToken(`${token}x`, signingKey, now + 1000), false);
    assert.equal(verifySessionToken('invalid-token', signingKey, now + 1000), false);
    assert.equal(verifySessionToken(undefined, signingKey, now + 1000), false);
  });

  it('only resolves valid pass (1..8) and certificate (1..13) allowlist keys', () => {
    assert.equal(resolveProtectedKey('pass', '1'), 'pass:1');
    assert.equal(resolveProtectedKey('pass', '8'), 'pass:8');
    assert.equal(resolveProtectedKey('pass', '9'), null);
    assert.equal(resolveProtectedKey('pass', '0'), null);
    assert.equal(resolveProtectedKey('pass', '../1'), null);

    assert.equal(resolveProtectedKey('certificate', '1'), 'certificate:1');
    assert.equal(resolveProtectedKey('certificate', '13'), 'certificate:13');
    assert.equal(resolveProtectedKey('certificate', '14'), null);
    assert.equal(resolveProtectedKey('notice', '1'), null);

    const manifest = buildVaultManifest();
    assert.equal(manifest.length, 2 + 8 + 13);
    assert.equal(manifest.filter((item) => item.downloadable).length, 1);
    assert.equal(manifest.find((item) => item.downloadable)?.key, 'notice:download');
  });
});
