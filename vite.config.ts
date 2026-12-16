import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { handleChat } from './server/chat.js';

/** Serves POST /api/chat during `npm run dev`, the same way api/chat.ts does on Vercel. */
function chatApi(env: Record<string, string>): Plugin {
  return {
    name: 'chat-api',
    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        let raw = '';
        req.on('data', (chunk) => (raw += chunk));
        req.on('end', async () => {
          let body: unknown = null;
          try {
            body = JSON.parse(raw);
          } catch {
            // handleChat answers 400 for a missing body
          }
          const result = await handleChat(body, env);
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  // '' loads all variables from .env, not only VITE_ ones. They stay on the server.
  plugins: [react(), chatApi(loadEnv(mode, process.cwd(), ''))],
  test: {
    environment: 'node',
  },
}));
