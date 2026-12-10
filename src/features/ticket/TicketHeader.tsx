import { useEffect, useRef, useState } from 'react';
import type { Ticket } from '../../shared/types';
import { headerLines, type HeaderLines } from './headerLines';
import './ticket.css';

interface Props {
  ticket: Ticket;
}

/**
 * The ticket step's page header: role, details and client, all editable.
 * Until the user saves their own text, the lines follow the ticket's fields.
 */
export default function TicketHeader({ ticket }: Props) {
  const [saved, setSaved] = useState<HeaderLines | null>(null);
  const [draft, setDraft] = useState<HeaderLines | null>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const shown = saved ?? headerLines(ticket);
  const editing = draft !== null;

  // Move focus into the form when it opens, and back to the pen when it closes.
  useEffect(() => {
    if (editing) firstInput.current?.focus();
    else if (wasEditing.current) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const save = () => {
    if (!draft) return;
    setSaved({
      title: draft.title.trim() || headerLines(ticket).title,
      subtitle: draft.subtitle.trim(),
      client: draft.client.trim(),
    });
    setDraft(null);
  };

  if (draft) {
    return (
      <form
        className="th-edit"
        aria-label="Edit ticket title"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
      >
        <div className="th-fields">
          <div className="f">
            <label htmlFor="th-title">Title</label>
            <input
              id="th-title"
              ref={firstInput}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>
          <div className="f">
            <label htmlFor="th-subtitle">Details</label>
            <input
              id="th-subtitle"
              value={draft.subtitle}
              placeholder="Optional"
              onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
            />
          </div>
          <div className="f">
            <label htmlFor="th-client">Client</label>
            <input
              id="th-client"
              value={draft.client}
              placeholder="Optional"
              onChange={(e) => setDraft({ ...draft, client: e.target.value })}
            />
          </div>
        </div>
        <div className="th-acts">
          <button type="submit" className="btn pri">
            Save
          </button>
          <button type="button" className="btn" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="th">
      <div>
        <h1 className="th-title">{shown.title}</h1>
        {shown.subtitle && <p className="th-sub">{shown.subtitle}</p>}
        {shown.client && <p className="th-client">{shown.client}</p>}
      </div>
      <button
        type="button"
        ref={editButton}
        className="th-pen"
        aria-label="Edit title"
        title="Edit title"
        onClick={() => setDraft(shown)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4" />
          <path d="M13.5 6.5l4 4" />
        </svg>
      </button>
    </div>
  );
}
