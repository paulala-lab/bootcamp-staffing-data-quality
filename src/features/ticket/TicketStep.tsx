import type { OpenRole, Question, Ticket, TicketField } from '../../shared/types';
import { isFilled, newRole } from '../../shared/ticket';
import { completeness, missingFields } from './completeness';
import './ticket.css';
import QuestionBox from './QuestionBox';
import CompletenessMeter from './CompletenessMeter';
import ChipInput from './ChipInput';

interface Props {
  ticket: Ticket;
  questions: Question[];
  raw: string;
  onChange: (t: Ticket) => void;
  /** Called with the new role's index, so the talent panel can switch to it. */
  onRoleAdded: (index: number) => void;
  onAnswer: (q: Question, option: string) => void;
  onBack: () => void;
  onPublish: () => void;
}

const SENIORITY = ['Junior', 'Mid', 'Senior', 'Lead'];

export default function TicketStep({ ticket, questions, raw, onChange, onRoleAdded, onAnswer, onBack, onPublish }: Props) {
  const missing = missingFields(ticket);
  const left = missing.length + questions.length;
  const set = (field: TicketField, value: string) => onChange({ ...ticket, [field]: value });
  const setRole = (i: number, patch: Partial<OpenRole>) =>
    onChange({ ...ticket, roles: ticket.roles.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const addRole = () => {
    onChange({ ...ticket, roles: [...ticket.roles, newRole()] });
    onRoleAdded(ticket.roles.length);
  };
  const removeRole = (i: number) => onChange({ ...ticket, roles: ticket.roles.filter((_, j) => j !== i) });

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

  const select = (id: string, label: string, options: string[], value: string, change: (v: string) => void) => (
    <div className={`f${value ? '' : ' miss'}`}>
      <label htmlFor={`f-${id}`}>
        {label}
        {!value && <span className="tag w">Missing</span>}
      </label>
      <select id={`f-${id}`} value={value} onChange={(e) => change(e.target.value)}>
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
          {select('priority', 'Priority case', ['Yes', 'No'], ticket.priority, (v) => set('priority', v))}
          {field('likelihood', 'Likelihood')}
          {field('start', 'Start date')}
          {field('alloc', 'Allocation')}
          {field('dur', 'Duration')}
          {field('loc', 'Location')}
          {field('lang', 'Languages', { full: true })}
          <h3 className="f full sec">Open roles</h3>
          {ticket.roles.map((r, i) => (
            <fieldset className="f full role-card" key={r.id}>
              <legend>
                Role {i + 1}
                {ticket.roles.length > 1 && (
                  <button type="button" className="link" onClick={() => removeRole(i)}>
                    Remove role {i + 1}
                  </button>
                )}
              </legend>
              <div className="grid">
                <div className={`f${isFilled(r.role) ? '' : ' miss'}`}>
                  <label htmlFor={`f-role-${r.id}`}>
                    Role
                    {!isFilled(r.role) && <span className="tag w">Missing</span>}
                  </label>
                  <input
                    id={`f-role-${r.id}`}
                    value={r.role}
                    placeholder="Missing"
                    onChange={(e) => setRole(i, { role: e.target.value })}
                  />
                </div>
                {select(`sen-${r.id}`, 'Seniority', SENIORITY, r.sen, (sen) => setRole(i, { sen }))}
                <div className="f full">
                  <label id={`lbl-must-${r.id}`}>
                    Must-have skills {i === 0 && <span className="tag aib">sorted by AI</span>}
                    {!r.must.length && <span className="tag w">Missing</span>}
                  </label>
                  <ChipInput
                    items={r.must}
                    onChange={(must) => setRole(i, { must })}
                    noun="must-have skill"
                    highlight
                    labelId={`lbl-must-${r.id}`}
                  />
                </div>
                <div className="f full">
                  <label id={`lbl-nice-${r.id}`}>Nice-to-have</label>
                  <ChipInput
                    items={r.nice}
                    onChange={(nice) => setRole(i, { nice })}
                    noun="nice-to-have skill"
                    labelId={`lbl-nice-${r.id}`}
                  />
                </div>
              </div>
            </fieldset>
          ))}
          <div className="f full">
            <button type="button" className="btn" onClick={addRole}>
              + Add another role
            </button>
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
