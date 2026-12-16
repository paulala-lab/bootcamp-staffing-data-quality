/**
 * Backend for the staffing chatbot. The browser never talks to the LLM directly:
 * it posts to /api/chat, and this code adds the system prompt and the API key
 * and forwards the conversation to an OpenAI-compatible endpoint.
 *
 * Default: OpenRouter (https://openrouter.ai). For a local model, point
 * LLM_BASE_URL at e.g. Ollama (http://localhost:11434/v1) and set LLM_MODEL.
 *
 * Used by api/chat.ts (Vercel) and by the Vite dev server (vite.config.ts).
 */

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  /** What the user is looking at: ticket and shortlist as plain text. Optional. */
  context?: string;
}

export interface ChatEnv {
  OPENROUTER_API_KEY?: string;
  LLM_BASE_URL?: string;
  LLM_MODEL?: string;
}

export interface ChatResult {
  status: number;
  body: { reply: string } | { error: string };
}

export const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
/** OpenRouter's auto router picks a model; set LLM_MODEL to pin one. */
export const DEFAULT_MODEL = 'openrouter/auto';

const MAX_MESSAGES = 20;
const MAX_CHARS = 4000;
const MAX_CONTEXT = 12000;

export const SYSTEM_PROMPT = `You are the assistant inside "Staffing desk", an internal tool where account managers turn client requests into staffing tickets and see a ranked shortlist of consultants.

Help the user with:
- the current ticket: what is missing or unclear, how to phrase roles and skills
- the shortlist: why someone ranks where they do, trade-offs between candidates, availability
- staffing in general: seniority mixes, growth opportunities, what to ask the client

Rules:
- Base answers about the ticket and people only on the context below. If something isn't there, say you don't know.
- You recommend; a human decides. Never claim someone is confirmed or booked.
- All people and clients in this tool are fictional. Don't invent new people.
- Be brief: a few sentences or a short list. Answer in the user's language.`;

type Fetch = typeof fetch;

/** Checks the request body. Returns an error message, or null if it is fine. */
export function validate(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Body must be JSON.';
  const { messages, context } = body as Partial<ChatRequest>;
  if (!Array.isArray(messages) || messages.length === 0) return 'messages must be a non-empty array.';
  if (messages.length > MAX_MESSAGES) return `At most ${MAX_MESSAGES} messages.`;
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return 'Each message needs role "user" or "assistant" and a string content.';
    }
    if (m.content.length > MAX_CHARS) return `A message can have at most ${MAX_CHARS} characters.`;
  }
  if (messages[messages.length - 1].role !== 'user') return 'The last message must be from the user.';
  if (context !== undefined && typeof context !== 'string') return 'context must be a string.';
  return null;
}

/** The messages sent to the LLM: system prompt (with context), then the conversation. */
export function buildMessages(req: ChatRequest) {
  const context = req.context?.trim().slice(0, MAX_CONTEXT);
  const system = context ? `${SYSTEM_PROMPT}\n\n## What the user sees now\n${context}` : SYSTEM_PROMPT;
  return [{ role: 'system' as const, content: system }, ...req.messages];
}

/** Handles one chat request. Never throws; errors come back as a status and a message. */
export async function handleChat(body: unknown, env: ChatEnv, fetchFn: Fetch = fetch): Promise<ChatResult> {
  const invalid = validate(body);
  if (invalid) return { status: 400, body: { error: invalid } };

  const baseUrl = (env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const isOpenRouter = baseUrl.includes('openrouter.ai');
  if (isOpenRouter && !env.OPENROUTER_API_KEY) {
    return { status: 500, body: { error: 'The chatbot is not set up: OPENROUTER_API_KEY is missing on the server.' } };
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (env.OPENROUTER_API_KEY) headers.Authorization = `Bearer ${env.OPENROUTER_API_KEY}`;
  if (isOpenRouter) {
    // Optional OpenRouter headers: show the app name in the OpenRouter dashboard.
    headers['HTTP-Referer'] = 'https://bootcamp-staffing-data-quality.vercel.app';
    headers['X-Title'] = 'Staffing desk';
  }

  try {
    const res = await fetchFn(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: env.LLM_MODEL || DEFAULT_MODEL,
        messages: buildMessages(body as ChatRequest),
        temperature: 0.3,
        max_tokens: 700,
      }),
    });
    const data = (await res.json().catch(() => null)) as
      | { choices?: { message?: { content?: string } }[]; error?: { message?: string } }
      | null;
    if (!res.ok) {
      const msg = data?.error?.message || `LLM request failed (${res.status}).`;
      return { status: 502, body: { error: msg } };
    }
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) return { status: 502, body: { error: 'The model sent an empty answer.' } };
    return { status: 200, body: { reply } };
  } catch {
    return { status: 502, body: { error: `Could not reach the model at ${baseUrl}.` } };
  }
}
