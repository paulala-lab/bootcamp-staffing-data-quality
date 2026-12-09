import type { Question, Ticket, TicketField } from '../types';
import { completeness, isFilled, missingFields, ticketTitle } from '../lib/ticket';
import QuestionBox from './QuestionBox';
import CompletenessMeter from './CompletenessMeter';
import ChipInput from './ChipInput';

interface Props {
  ticket: Ticket;
  questions: Question[];
  raw: string;
  onChange: (t: Ticket) => void;
  onAnswer: (q: Question, option: string) => void;
  onBack: () => void;
  onPublish: () => void;
}

const SENIORITY = ['', 'Junior', 'Mid', 'Senior', 'Lead'];

export default function TicketStep({ ticket, questions, raw, onChange, onAnswer, onBack, onPublish }: Props) {
  const missing = missingFields(ticket);
  const left = missing.length + questions.length;
  const set = (field: TicketField, value: string) => onChange({ ...ticket, [field]: value });

  const field = (key: TicketField, label: string, full = false) => {
    const miss = !isFilled(ticket[key]);
    return (
      <div className={`f${miss ? ' miss' : ''}${full ? ' full' : ''}`}>
        <label htmlFor={`f-${key}`}>
          {label}
          {miss && <span className="tag w">Missing</span>}
        </label>
        <input id={`f-${key}`} value={ticket[key]} placeholder="Missing" onChange={(e) => set(key, e.target.value)} />
      </div>
    );
  };

  return (
    <>
      <div className="lead">
        <h1>{ticketTitle(ticket) || 'New ticket'}</h1>
        <p>Drafted by the assistant from your request. Check the fields, answer the questions, then publish to the staffing board.</p>
      </div>
      <QuestionBox questions={questions} onAnswer={onAnswer} />
      <div className="card">
        <CompletenessMeter pct={completeness(ticket)} missing={missing} questionsLeft={questions.length} />
        <div className="grid">
          {field('client', 'Client', true)}
          {field('role', 'Role')}
          <div className={`f${ticket.sen ? '' : ' miss'}`}>
            <label htmlFor="f-sen">
              Seniority
              {!ticket.sen && <span className="tag w">Missing</span>}
            </label>
            <select id="f-sen" value={ticket.sen} onChange={(e) => set('sen', e.target.value)}>
              {SENIORITY.map((o) => (
                <option key={o} value={o}>
                  {o || 'Select…'}
                </option>
              ))}
            </select>
          </div>
          {field('start', 'Start date')}
          {field('alloc', 'Allocation')}
          {field('dur', 'Duration')}
          {field('loc', 'Location')}
          {field('lang', 'Languages', true)}
          <div className="f full">
            <label id="lbl-must">
              Must-have skills <span className="tag aib">sorted by AI</span>
              {!ticket.must.length && <span className="tag w">Missing</span>}
            </label>
            <ChipInput
              items={ticket.must}
              onChange={(must) => onChange({ ...ticket, must })}
              noun="must-have skill"
              highlight
              labelId="lbl-must"
            />
          </div>
          <div className="f full">
            <label id="lbl-nice">Nice-to-have</label>
            <ChipInput
              items={ticket.nice}
              onChange={(nice) => onChange({ ...ticket, nice })}
              noun="nice-to-have skill"
              labelId="lbl-nice"
            />
          </div>
        </div>
        <details className="src">
          <summary>Original request</summary>
          <p>{raw}</p>
        </details>
        <div className="foot">
          <button className="btn" onClick={onBack}>
            Edit request
          </button>
          <button className="btn pri" disabled={left > 0} onClick={onPublish}>
            {left ? `${left} item${left > 1 ? 's' : ''} left to publish` : 'Publish to staffing board'}
          </button>
        </div>
      </div>
    </>
  );
}
