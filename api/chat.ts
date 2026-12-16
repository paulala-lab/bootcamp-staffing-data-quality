/**
 * Vercel serverless function: POST /api/chat
 * The logic lives in server/chat.ts so the Vite dev server can use it too.
 * Set OPENROUTER_API_KEY (and optionally LLM_MODEL, LLM_BASE_URL) in
 * Vercel → Project Settings → Environment Variables.
 */
// The .js extension is required: Vercel loads this as an ES module and crashes without it.
import { handleChat } from '../server/chat.js';

export async function POST(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const result = await handleChat(body, process.env);
  return Response.json(result.body, { status: result.status });
}
