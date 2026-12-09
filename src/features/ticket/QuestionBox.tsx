import { useState } from 'react';
import type { Question } from '../../shared/types';

interface Props {
  questions: Question[];
  onAnswer: (q: Question, option: string) => void;
}

/** Example own answers, matching the format of each question's suggested answers. */
const PLACEHOLDER: Record<string, string> = {
  start: '01.02.2027',
  alloc: '70%',
  dur: '9 months',
  remote: 'Munich, 4 days',
  likelihood: '60%',
};

export default function QuestionBox({ questions, onAnswer }: Props) {
  if (!questions.length) return null;
  return (
    <div className="ai" role="region" aria-label="Questions from the assistant">
      <h3>
        <span className="dot" aria-hidden="true" />
        There was some conflicting information, please clarify
      </h3>
      {questions.map((q) => (
        <QuestionRow key={q.id} q={q} onAnswer={onAnswer} />
      ))}
    </div>
  );
}

function QuestionRow({ q, onAnswer }: { q: Question; onAnswer: Props['onAnswer'] }) {
  const [adding, setAdding] = useState(false);
  const [own, setOwn] = useState('');
  const [error, setError] = useState(false);
  const promptId = `q-${q.id}`;
  const errorId = `q-${q.id}-err`;

  const close = () => {
    setAdding(false);
    setOwn('');
    setError(false);
  };
  const use = () => {
    if (!own.trim()) return setError(true);
    onAnswer(q, own.trim());
  };

  return (
    <div className="q">
      <p id={promptId}>{q.prompt}</p>
      <div className="row">
        {q.options.map((o) => (
          <button key={o} type="button" className="opt" onClick={() => onAnswer(q, o)}>
            {o}
          </button>
        ))}
        {adding ? (
          <form
            className="own"
            onSubmit={(e) => {
              e.preventDefault();
              use();
            }}
            onKeyDown={(e) => e.key === 'Escape' && close()}
          >
            <input
              autoFocus
              value={own}
              placeholder={PLACEHOLDER[q.id] ?? 'Your answer'}
              aria-label="Your own answer"
              aria-describedby={error ? `${promptId} ${errorId}` : promptId}
              aria-invalid={error || undefined}
              onChange={(e) => {
                setOwn(e.target.value);
                setError(false);
              }}
            />
            <button type="submit" className="opt use">
              Use
            </button>
            <button type="button" className="opt x" aria-label="Cancel" title="Cancel" onClick={close}>
              <span aria-hidden="true">×</span>
            </button>
          </form>
        ) : (
          <button type="button" className="opt add" aria-describedby={promptId} onClick={() => setAdding(true)}>
            + Add
          </button>
        )}
      </div>
      {error && (
        <p className="own-err" id={errorId} role="alert">
          Type an answer first
        </p>
      )}
    </div>
  );
}
