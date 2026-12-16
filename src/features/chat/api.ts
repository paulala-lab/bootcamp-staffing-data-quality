export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Sends the conversation to our backend (/api/chat), which calls the LLM. Returns the reply text. */
export async function sendChat(messages: ChatMessage[], context: string, fetchFn: typeof fetch = fetch): Promise<string> {
  let res: Response;
  try {
    res = await fetchFn('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Keep the last 20 messages: the backend refuses longer histories.
      body: JSON.stringify({ messages: messages.slice(-20), context }),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => null)) as { reply?: string; error?: string } | null;
  if (data?.reply && res.ok) return data.reply;
  if (data?.error) throw new Error(data.error);
  // No JSON from our backend: the server function crashed or the route doesn't exist.
  throw new Error(
    res.status === 404
      ? 'The chat backend was not found (404). Is /api/chat deployed?'
      : `The chat backend failed (${res.status}) without a message. Check the server logs (Vercel: Logs tab).`,
  );
}
