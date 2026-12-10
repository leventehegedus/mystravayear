/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';

/**
 * Local dev: serves `/api/*` from the same files Vercel deploys (`api/**.ts`, Web Request/Response
 * handlers), so the full OAuth flow works on http://localhost:5173 without `vercel dev`.
 */
function apiDev(): Plugin {
  return {
    name: 'api-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
        if (!url.pathname.startsWith('/api/')) return next();
        const rel = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
        const file = path.resolve('api', `${rel}.ts`);
        if (rel.split('/').some((p) => p.startsWith('_')) || !fs.existsSync(file)) {
          res.statusCode = 404;
          return res.end('{"error":"not_found"}');
        }
        try {
          const mod = (await server.ssrLoadModule(file)) as Record<
            string,
            (r: Request) => Promise<Response> | Response
          >;
          const handler = mod[req.method ?? 'GET'];
          if (!handler) {
            res.statusCode = 405;
            return res.end();
          }
          const headers = new Headers();
          Object.entries(req.headers).forEach(
            ([k, v]) => v != null && headers.set(k, Array.isArray(v) ? v.join(', ') : v),
          );
          const body =
            req.method === 'GET' || req.method === 'HEAD'
              ? undefined
              : await new Promise<Buffer>((ok) => {
                  const chunks: Buffer[] = [];
                  req.on('data', (c: Buffer) => chunks.push(c));
                  req.on('end', () => ok(Buffer.concat(chunks)));
                });
          const out = await handler(
            new Request(url, { method: req.method, headers, body: body ? new Uint8Array(body) : undefined }),
          );
          res.statusCode = out.status;
          out.headers.forEach((v, k) => k !== 'set-cookie' && res.setHeader(k, v));
          const cookies = out.headers.getSetCookie();
          if (cookies.length) res.setHeader('set-cookie', cookies);
          res.end(Buffer.from(await out.arrayBuffer()));
        } catch (e) {
          server.ssrFixStacktrace(e as Error);
          console.error(e);
          res.statusCode = 500;
          res.end('{"error":"server"}');
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // expose .env to the dev API handlers (process.env), never to the client bundle
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return {
    plugins: [react(), apiDev()],
    server: { port: 5173, strictPort: true },
    test: { environment: 'node', include: ['src/**/*.test.ts', 'api/**/*.test.ts'] },
  };
});
