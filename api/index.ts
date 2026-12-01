import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/createApp.ts';
import { initializeStore } from '../server/store.ts';

const app = createApiApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  // Ensure rewritten Vercel URLs preserve the /api prefix expected by Express routes
  if (req.url && !req.url.startsWith('/api')) {
    req.url = req.url.startsWith('/') ? `/api${req.url}` : `/api/${req.url}`;
  }

  await initializeStore();
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
