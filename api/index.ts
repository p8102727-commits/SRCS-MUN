import type { Request, Response } from 'express';
import { createApp } from '../server/app.ts';

const app = createApp({ serveStatic: false });

export default function handler(req: Request, res: Response): void {
  app(req, res);
}
