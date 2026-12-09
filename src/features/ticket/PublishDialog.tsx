import { useEffect, useRef, useState } from 'react';
import type { MissingItem } from './completeness';

interface Props {
  open: boolean;
  missing: MissingItem[];
  onClose: () => void;
  /** Close and move to the field that fills this item. */
  onFill: (target: string) => void;
  onPublish: (comment: string) => void;
}

/** Shown when publishing with parts still missing: lists them, and takes a comment for staffing. */
export default function PublishDialog({ open, missing, onClose, onFill, onPublish }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="pub-dialog" aria-labelledby="pub-h" onClose={onClose}>
      <h2 id="pub-h">Publish with missing parts?</h2>
      <p>These are still open. Staffing can start with what's there.</p>
      <ul className="pub-missing">
        {missing.map((m) => (
          <li key={m.target + m.label}>
            {m.label}
            <button type="button" className="link" onClick={() => onFill(m.target)}>
              Fill in<span className="t-sr"> {m.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="f">
        <label htmlFor="pub-comment">Comment for staffing (optional)</label>
        <textarea
          id="pub-comment"
          value={comment}
          placeholder="More information after 15.01.2027"
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
      <div className="pub-acts">
        <button type="button" className="btn" onClick={onClose}>
          Go back and fill in
        </button>
        <button type="button" className="btn pri" onClick={() => onPublish(comment.trim())}>
          Publish anyway
        </button>
      </div>
    </dialog>
  );
}
