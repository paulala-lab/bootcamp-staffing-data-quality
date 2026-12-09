import type { Question } from '../../shared/types';

interface Props {
  questions: Question[];
  onAnswer: (q: Question, option: string) => void;
}

export default function QuestionBox({ questions, onAnswer }: Props) {
  if (!questions.length) return null;
  const n = questions.length;
  return (
    <div className="ai" role="region" aria-label="Questions from the assistant">
      <h3>
        <span className="dot" aria-hidden="true" />
        {n} question{n > 1 ? 's' : ''} before this can go out
      </h3>
      {questions.map((q) => (
        <div className="q" key={q.id}>
          <p>{q.prompt}</p>
          <div className="row">
            {q.options.map((o) => (
              <button key={o} className="opt" onClick={() => onAnswer(q, o)}>
                {o}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
