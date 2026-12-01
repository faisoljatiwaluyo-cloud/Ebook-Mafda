import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/createApp.ts';
import { initializeStore } from '../server/store.ts';

const app = createApiApp();

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // Restore original /api/... path if a rewrite flattened req.url to /api/index
  const originalUrl = req.headers['x-vercel-original-url'];
  if (
    typeof originalUrl === 'string' &&
    originalUrl.startsWith('/api/') &&
    (!req.url || req.url === '/api/index' || req.url.startsWith('/api/index?'))
  ) {
    req.url = originalUrl;
  } else if (req.url && !req.url.startsWith('/api')) {
    req.url = req.url.startsWith('/') ? `/api${req.url}` : `/api/${req.url}`;
  }

  await initializeStore();

  // Wait for Express to completely finish writing the response so Vercel
  // serverless does not terminate the invocation prematurely.
  await new Promise<void>((resolve, reject) => {
    const done = () => {
      res.off('finish', done);
      res.off('close', done);
      resolve();
    };
    res.once('finish', done);
    res.once('close', done);

    app(
      req as Parameters<typeof app>[0],
      res as Parameters<typeof app>[1],
      (err?: unknown) => {
        if (err) {
          res.off('finish', done);
          res.off('close', done);
          reject(err);
        } else if (res.writableEnded) {
          done();
        }
      }
    );
  });
}
