import { useEffect, useRef, useState } from 'react';
import type { Ticket } from '../../shared/types';
import type { RankedPerson } from '../talent/match';
import { sendChat, type ChatMessage } from './api';
import { buildContext } from './context';
import './chat.css';

interface Props {
  step: number;
  ticket: Ticket | null;
  rankings: RankedPerson[][];
  raw: string;
}

const SUGGESTIONS: Record<number, string[]> = {
  1: ['What makes a good staffing request?', 'What is missing in my request?'],
  2: ['Why is the first person ranked highest?', 'What should I still ask the client?', 'Compare the top 3'],
  3: ['Summarise the shortlist in two sentences', 'Who is the riskiest pick and why?'],
};

export default function ChatWidget({ step, ticket, rankings, raw }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, busy, error]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const reply = await sendChat(next, buildContext(step, ticket, rankings, raw));
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="chat-fab" onClick={() => setOpen(true)} aria-label="Open the staffing assistant">
        <span aria-hidden="true">✦</span> Ask the assistant
      </button>
    );
  }

  return (
    <section className="chat-panel" aria-label="Staffing assistant">
      <header className="chat-head">
        <h2>Staffing assistant</h2>
        <div className="chat-head-actions">
          {messages.length > 0 && (
            <button type="button" className="chat-link" onClick={() => { setMessages([]); setError(''); }}>
              New chat
            </button>
          )}
          <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="Close the assistant">
            ×
          </button>
        </div>
      </header>

      <div className="chat-list" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>Ask about the request, the ticket or the shortlist. The assistant sees what's on your screen. It suggests; you decide.</p>
            <div className="chat-suggest">
              {(SUGGESTIONS[step] || []).map((s) => (
                <button key={s} type="button" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role}`}>
            <span className="sr-only">{m.role === 'user' ? 'You:' : 'Assistant:'}</span>
            {m.content}
          </div>
        ))}
        {busy && (
          <div className="chat-msg assistant chat-typing" role="status">
            <span className="sr-only">The assistant is writing</span>
            <i /><i /><i />
          </div>
        )}
        {error && (
          <div className="chat-error" role="alert">
            {error}
          </div>
        )}
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          rows={2}
          value={draft}
          placeholder="Ask something…"
          maxLength={4000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(draft);
            }
          }}
        />
        <button type="submit" className="chat-send" disabled={busy || !draft.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
