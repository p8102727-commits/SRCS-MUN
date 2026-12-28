import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EncryptedDocumentVault, resolveProtectedKey } from './server/cryptoVault.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const NOTICE_DOWNLOAD_FILENAME = 'SRCS_MUN_2027_Announcement_Notice.png';

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') {
    return undefined;
  }
  if (!header.startsWith('Bearer ')) {
    return undefined;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : undefined;
}

function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) {
    return true;
  }
  const host = (req.headers['x-forwarded-host'] as string | undefined) ?? req.headers.host;
  if (!host) {
    return false;
  }
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host.split(',')[0].trim();
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const vault = new EncryptedDocumentVault();
  vault.initialize();

  // Baseline security headers on every response
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Explicitly block any probing of private vault, server files, or raw PDFs
  app.use((req, res, next) => {
    const lowerPath = req.path.toLowerCase();
    if (
      lowerPath.startsWith('/private-vault') ||
      lowerPath.startsWith('/server') ||
      lowerPath.endsWith('.pdf') ||
      lowerPath.endsWith('.enc')
    ) {
      res.status(404).end('Not found');
      return;
    }
    next();
  });

  // Issue short-lived HMAC-signed session token for protected preview access
  app.post('/api/session', (req: Request, res: Response) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const session = vault.issueSession();
    res.setHeader('Cache-Control', 'no-store, private');
    res.json(session);
  });

  // Notice preview image (publicly viewable; inline)
  app.get('/api/documents/notice/preview', (_req: Request, res: Response) => {
    const doc = vault.getDecryptedDocument('notice:preview');
    if (!doc) {
      res.status(404).json({ error: 'Notice preview unavailable' });
      return;
    }
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(doc.data);
  });

  // Notice full-resolution PNG download (the ONLY downloadable file in the app)
  app.get('/api/documents/notice/download', (_req: Request, res: Response) => {
    const doc = vault.getDecryptedDocument('notice:download');
    if (!doc) {
      res.status(404).json({ error: 'Notice file unavailable' });
      return;
    }
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${NOTICE_DOWNLOAD_FILENAME}"`,
    );
    res.setHeader('Cache-Control', 'private, max-age=60');
    res.send(doc.data);
  });

  // Protected passes & certificates: require valid bearer token, inline only, no-store
  app.get('/api/documents/protected/:kind/:page', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!vault.isValidSession(token)) {
      res.status(401).json({ error: 'Unauthorized document access' });
      return;
    }

    const key = resolveProtectedKey(
      String(req.params.kind ?? ''),
      String(req.params.page ?? ''),
    );
    if (!key) {
      res.status(400).json({ error: 'Invalid document reference' });
      return;
    }

    const doc = vault.getDecryptedDocument(key);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.send(doc.data);
  });

  // Reject any download attempt on protected endpoints
  app.all('/api/documents/protected/*', (_req: Request, res: Response) => {
    res.status(405).json({ error: 'Method not allowed' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SRCS MUN 2027 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
