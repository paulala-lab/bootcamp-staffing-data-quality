import type { Question, Ticket, TicketField } from '../types';
import { completeness, isFilled, missingFields } from '../lib/ticket';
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

const SENIORITY = ['Junior', 'Mid', 'Senior', 'Lead'];

export default function TicketStep({ ticket, questions, raw, onChange, onAnswer, onBack, onPublish }: Props) {
  const missing = missingFields(ticket);
  const left = missing.length + questions.length;
  const set = (field: TicketField, value: string) => onChange({ ...ticket, [field]: value });

  const field = (key: TicketField, label: string, opts: { full?: boolean; optional?: boolean; long?: boolean } = {}) => {
    const miss = !opts.optional && !isFilled(ticket[key]);
    const props = {
      id: `f-${key}`,
      value: ticket[key],
      placeholder: miss ? 'Missing' : opts.optional ? 'Optional' : '',
    };
    return (
      <div className={`f${miss ? ' miss' : ''}${opts.full ? ' full' : ''}`}>
        <label htmlFor={`f-${key}`}>
          {label}
          {miss && <span className="tag w">Missing</span>}
        </label>
        {opts.long ? (
          <textarea {...props} onChange={(e) => set(key, e.target.value)} />
        ) : (
          <input {...props} onChange={(e) => set(key, e.target.value)} />
        )}
      </div>
    );
  };

  const select = (key: TicketField, label: string, options: string[]) => (
    <div className={`f${ticket[key] ? '' : ' miss'}`}>
      <label htmlFor={`f-${key}`}>
        {label}
        {!ticket[key] && <span className="tag w">Missing</span>}
      </label>
      <select id={`f-${key}`} value={ticket[key]} onChange={(e) => set(key, e.target.value)}>
        {['', ...options].map((o) => (
          <option key={o} value={o}>
            {o || 'Select…'}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <QuestionBox questions={questions} onAnswer={onAnswer} />
      <div className="card">
        <CompletenessMeter pct={completeness(ticket)} missing={missing} questionsLeft={questions.length} />
        <div className="grid">
          {field('client', 'Client')}
          {field('domain', 'Domain', { optional: true })}
          {field('project', 'Project', { full: true, long: true })}
          {select('priority', 'Priority case', ['Yes', 'No'])}
          {field('likelihood', 'Likelihood')}
          <h3 className="f full sec">Open role</h3>
          {field('role', 'Role')}
          {select('sen', 'Seniority', SENIORITY)}
          {field('start', 'Start date')}
          {field('alloc', 'Allocation')}
          {field('dur', 'Duration')}
          {field('loc', 'Location')}
          {field('lang', 'Languages', { full: true })}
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
          <h3 className="f full sec">Context</h3>
          {field('team', 'Team already staffed', { full: true, long: true, optional: true })}
          {field('contact', 'Contact', { full: true, optional: true })}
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
