import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type ProtectedKind = 'pass' | 'certificate';

const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function resolveVaultRoot(): string {
  const candidates = [
    path.resolve(__dirname, '..', 'private-vault'),
    path.resolve(process.cwd(), 'private-vault'),
    path.resolve(__dirname, 'private-vault'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0];
}

const VAULT_ROOT = resolveVaultRoot();
const ENCRYPTED_DIR = path.resolve(VAULT_ROOT, 'encrypted');

export interface EncryptedBlobRecord {
  opaqueId: string;
  mimeType: string;
  ciphertext: Buffer;
}

function deriveRuntimeFallbackKey(purpose: string): Buffer {
  const hash = crypto.createHash('sha256');
  hash.update(purpose, 'utf8');
  hash.update(
    process.env.K_REVISION ??
      process.env.VERCEL_DEPLOYMENT_ID ??
      process.env.VERCEL_URL ??
      'local-runtime',
    'utf8',
  );
  const manifest = buildVaultManifest();
  for (const item of manifest) {
    try {
      const stat = fs.statSync(resolveConfinedPath(VAULT_ROOT, item.relativeSourcePath));
      hash.update(`${item.key}:${stat.size}`, 'utf8');
    } catch {
      hash.update(item.key, 'utf8');
    }
  }
  return hash.digest();
}

/**
 * Derives a consistent 32-byte AES-256 key from a server secret.
 * Never logs or returns key material.
 */
export function deriveEncryptionKey(secret?: string): Buffer {
  if (secret && secret.trim().length > 0) {
    return crypto.createHash('sha256').update(secret.trim(), 'utf8').digest();
  }
  return crypto.randomBytes(32);
}

/**
 * Encrypts plaintext bytes using AES-256-GCM with a unique random 96-bit IV.
 * Output binary layout: [12-byte IV][16-byte Auth Tag][Ciphertext].
 */
export function encryptBuffer(plaintext: Buffer, key: Buffer): Buffer {
  if (key.length !== 32) {
    throw new Error('AES-256-GCM requires a 32-byte key.');
  }
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]);
}

/**
 * Decrypts bytes encrypted with `encryptBuffer`, verifying integrity via GCM auth tag.
 */
export function decryptBuffer(payload: Buffer, key: Buffer): Buffer {
  if (key.length !== 32) {
    throw new Error('AES-256-GCM requires a 32-byte key.');
  }
  if (payload.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error('Encrypted payload is malformed.');
  }
  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = payload.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Strict path confinement helper ensuring resolved paths never escape baseDir.
 */
export function resolveConfinedPath(baseDir: string, relativePath: string): string {
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, relativePath);
  if (!resolved.startsWith(normalizedBase + path.sep)) {
    throw new Error('Resolved path escapes allowed directory.');
  }
  return resolved;
}

/**
 * Creates a short-lived HMAC-SHA256 signed viewing token.
 * Held strictly in client JS memory (never localStorage / sessionStorage).
 */
export function signSessionToken(signingKey: Buffer, nowMs = Date.now()): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = nowMs + TOKEN_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ exp: expiresAt, n: nonce }), 'utf8').toString(
    'base64url',
  );
  const signature = crypto
    .createHmac('sha256', signingKey)
    .update(payload, 'utf8')
    .digest('base64url');
  return {
    token: `${payload}.${signature}`,
    expiresAt,
  };
}

/**
 * Verifies an HMAC-SHA256 session token using timing-safe comparison.
 */
export function verifySessionToken(
  token: string | undefined,
  signingKey: Buffer,
  nowMs = Date.now(),
): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) {
    return false;
  }

  const expectedSig = crypto
    .createHmac('sha256', signingKey)
    .update(payloadB64, 'utf8')
    .digest('base64url');

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const providedBuf = Buffer.from(providedSig, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      exp?: unknown;
    };
    return typeof decoded.exp === 'number' && decoded.exp > nowMs;
  } catch {
    return false;
  }
}

export interface VaultEntryMeta {
  key: string;
  relativeSourcePath: string;
  mimeType: string;
  downloadable: boolean;
}

/**
 * Static allowlist mapping opaque API document keys to internal vault files.
 * Zero user-supplied strings are ever concatenated into filesystem paths.
 */
export function buildVaultManifest(): VaultEntryMeta[] {
  const entries: VaultEntryMeta[] = [
    {
      key: 'notice:preview',
      relativeSourcePath: 'notice/notice-preview.webp',
      mimeType: 'image/webp',
      downloadable: false,
    },
    {
      key: 'notice:download',
      relativeSourcePath: 'notice/notice-full.png',
      mimeType: 'image/png',
      downloadable: true,
    },
  ];

  for (let p = 1; p <= 8; p += 1) {
    const padded = String(p).padStart(2, '0');
    entries.push({
      key: `pass:${p}`,
      relativeSourcePath: `passes/page-${padded}.webp`,
      mimeType: 'image/webp',
      downloadable: false,
    });
  }

  for (let c = 1; c <= 17; c += 1) {
    const padded = String(c).padStart(2, '0');
    entries.push({
      key: `certificate:${c}`,
      relativeSourcePath: `certificates/page-${padded}.webp`,
      mimeType: 'image/webp',
      downloadable: false,
    });
  }

  return entries;
}

/**
 * Validates and resolves a protected resource key strictly from the allowlist.
 */
export function resolveProtectedKey(kind: string, pageRaw: string): string | null {
  if (kind !== 'pass' && kind !== 'certificate') {
    return null;
  }
  if (!/^\d+$/.test(pageRaw)) {
    return null;
  }
  const page = Number(pageRaw);
  const maxPage = kind === 'pass' ? 8 : 17;
  if (!Number.isInteger(page) || page < 1 || page > maxPage) {
    return null;
  }
  return `${kind}:${page}`;
}

export class EncryptedDocumentVault {
  private readonly encryptionKey: Buffer;
  private readonly signingKey: Buffer;
  private readonly memoryStore = new Map<string, EncryptedBlobRecord>();

  constructor(options?: { encryptionSecret?: string; signingSecret?: string }) {
    const encSecret = options?.encryptionSecret ?? process.env.DOCUMENT_ENCRYPTION_KEY;
    const signSecret = options?.signingSecret ?? process.env.SESSION_SIGNING_SECRET;

    this.encryptionKey =
      encSecret && encSecret.trim().length > 0
        ? deriveEncryptionKey(encSecret)
        : deriveRuntimeFallbackKey('document-encryption');
    this.signingKey =
      signSecret && signSecret.trim().length > 0
        ? deriveEncryptionKey(signSecret)
        : deriveRuntimeFallbackKey('session-signing');
  }

  /**
   * Loads all allowed documents from private-vault/ and encrypts every single
   * source with AES-256-GCM at startup (storing encrypted blobs in memory and
   * optionally on disk when writable).
   */
  public initialize(): number {
    let canWriteDisk = true;
    try {
      fs.mkdirSync(ENCRYPTED_DIR, { recursive: true });
    } catch {
      canWriteDisk = false;
    }

    const manifest = buildVaultManifest();
    let loadedCount = 0;

    for (const item of manifest) {
      let sourcePath = resolveConfinedPath(VAULT_ROOT, item.relativeSourcePath);
      let effectiveMime = item.mimeType;

      if (!fs.existsSync(sourcePath) && item.relativeSourcePath.endsWith('.webp')) {
        const jpgFallback = item.relativeSourcePath.replace(/\.webp$/i, '.jpg');
        const fallbackPath = resolveConfinedPath(VAULT_ROOT, jpgFallback);
        if (fs.existsSync(fallbackPath)) {
          sourcePath = fallbackPath;
          effectiveMime = 'image/jpeg';
        }
      }

      if (!fs.existsSync(sourcePath)) {
        continue;
      }

      const plaintext = fs.readFileSync(sourcePath);
      const encrypted = encryptBuffer(plaintext, this.encryptionKey);
      const opaqueId = crypto
        .createHmac('sha256', this.encryptionKey)
        .update(item.key, 'utf8')
        .digest('hex')
        .slice(0, 32);

      if (canWriteDisk) {
        try {
          const encPath = resolveConfinedPath(ENCRYPTED_DIR, `${opaqueId}.enc`);
          fs.writeFileSync(encPath, encrypted);
        } catch {
          canWriteDisk = false;
        }
      }

      this.memoryStore.set(item.key, {
        opaqueId,
        mimeType: effectiveMime,
        ciphertext: encrypted,
      });
      loadedCount += 1;
    }

    return loadedCount;
  }

  public issueSession(): { token: string; expiresAt: number } {
    return signSessionToken(this.signingKey);
  }

  public isValidSession(token: string | undefined): boolean {
    return verifySessionToken(token, this.signingKey);
  }

  public getDecryptedDocument(key: string): { data: Buffer; mimeType: string } | null {
    const record = this.memoryStore.get(key);
    if (!record) {
      return null;
    }
    const decrypted = decryptBuffer(record.ciphertext, this.encryptionKey);
    return { data: decrypted, mimeType: record.mimeType };
  }
}
