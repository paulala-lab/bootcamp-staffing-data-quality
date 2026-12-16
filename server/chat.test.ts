import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_BASE_URL, DEFAULT_MODEL, SYSTEM_PROMPT, buildMessages, handleChat, validate } from './chat';

const ok = { messages: [{ role: 'user', content: 'Who fits best?' }], context: 'Role 1: Senior UX Designer' };

function fakeFetch(status: number, json: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(json), { status })) as unknown as typeof fetch;
}

describe('validate', () => {
  it('accepts a normal request', () => {
    expect(validate(ok)).toBeNull();
  });
  it('rejects bad bodies', () => {
    expect(validate(null)).toMatch(/JSON/);
    expect(validate({ messages: [] })).toMatch(/non-empty/);
    expect(validate({ messages: [{ role: 'system', content: 'x' }] })).toMatch(/role/);
    expect(validate({ messages: [{ role: 'user', content: 'a'.repeat(4001) }] })).toMatch(/4000/);
    expect(validate({ messages: [{ role: 'assistant', content: 'hi' }] })).toMatch(/last message/);
    expect(validate({ messages: Array(21).fill({ role: 'user', content: 'x' }) })).toMatch(/20/);
  });
});

describe('buildMessages', () => {
  it('puts the system prompt and the context first', () => {
    const msgs = buildMessages(ok as never);
    expect(msgs[0].role).toBe('system');
    expect(msgs[0].content).toContain(SYSTEM_PROMPT);
    expect(msgs[0].content).toContain('Senior UX Designer');
    expect(msgs.slice(1)).toEqual(ok.messages);
  });
  it('works without context', () => {
    expect(buildMessages({ messages: ok.messages as never })[0].content).toBe(SYSTEM_PROMPT);
  });
});

describe('handleChat', () => {
  const env = { OPENROUTER_API_KEY: 'test-key' };

  it('calls OpenRouter with the key and returns the reply', async () => {
    const f = fakeFetch(200, { choices: [{ message: { content: ' Ada fits best. ' } }] });
    const res = await handleChat(ok, env, f);
    expect(res).toEqual({ status: 200, body: { reply: 'Ada fits best.' } });
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe(`${DEFAULT_BASE_URL}/chat/completions`);
    expect(init.headers.Authorization).toBe('Bearer test-key');
    expect(JSON.parse(init.body).model).toBe(DEFAULT_MODEL);
  });

  it('answers 400 without calling the model when the body is bad', async () => {
    const f = fakeFetch(200, {});
    expect((await handleChat({}, env, f)).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it('explains a missing API key', async () => {
    const res = await handleChat(ok, {}, fakeFetch(200, {}));
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: expect.stringMatching(/OPENROUTER_API_KEY/) });
  });

  it('uses a local model without a key', async () => {
    const f = fakeFetch(200, { choices: [{ message: { content: 'hi' } }] });
    const res = await handleChat(ok, { LLM_BASE_URL: 'http://localhost:11434/v1/', LLM_MODEL: 'llama3.2' }, f);
    expect(res.status).toBe(200);
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('http://localhost:11434/v1/chat/completions');
    expect(init.headers.Authorization).toBeUndefined();
    expect(JSON.parse(init.body).model).toBe('llama3.2');
  });

  it('passes on the provider error', async () => {
    const res = await handleChat(ok, env, fakeFetch(401, { error: { message: 'No auth credentials found' } }));
    expect(res).toEqual({ status: 502, body: { error: 'No auth credentials found' } });
  });

  it('handles a network failure', async () => {
    const f = vi.fn(async () => {
      throw new Error('down');
    }) as unknown as typeof fetch;
    expect((await handleChat(ok, env, f)).status).toBe(502);
  });
});
