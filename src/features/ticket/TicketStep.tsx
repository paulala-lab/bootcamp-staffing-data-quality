import { useState } from 'react';
import type { OpenRole, Question, Ticket, TicketField } from '../../shared/types';
import { isFilled, newRole } from '../../shared/ticket';
import { REQUIRED, missingItems, type MissingItem } from './completeness';
import './ticket.css';
import QuestionBox from './QuestionBox';
import ChipInput from './ChipInput';
import ComboInput, { type ComboOption } from './ComboInput';
import LanguagePicker from './LanguagePicker';
import PublishDialog from './PublishDialog';
import { ALLOCATION, DURATION, LIKELIHOOD, LOCATIONS, ROLES, startDates } from './suggestions';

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
const LABEL: Partial<Record<TicketField, string>> = Object.fromEntries(REQUIRED);

/** Fields with a chevron and suggestions. Client and domain stay free text. */
const SUGGEST: Partial<Record<TicketField, ComboOption[]>> = {
  likelihood: LIKELIHOOD,
  start: startDates(),
  alloc: ALLOCATION,
  dur: DURATION,
  loc: LOCATIONS,
};

export default function TicketStep({ ticket, questions, raw, onChange, onRoleAdded, onAnswer, onBack, onPublish }: Props) {
  // The ticket as drafted. Typing a new value into a field answers that field's question.
  const [drafted] = useState(ticket);
  const [publishing, setPublishing] = useState(false);

  const fieldValue = (t: Ticket, q: Question) => (q.field === 'role' ? (t.roles[0]?.role ?? '') : t[q.field]);
  const open = questions.filter((q) => !(isFilled(fieldValue(ticket, q)) && fieldValue(ticket, q) !== fieldValue(drafted, q)));

  const missing = missingItems(ticket);
  // Open questions whose field is filled (e.g. location, where only the days on site are unclear).
  const toList: MissingItem[] = [
    ...missing,
    ...open
      .filter((q) => isFilled(fieldValue(ticket, q)))
      .map((q) => ({
        label: `${q.field === 'role' ? 'Role' : (LABEL[q.field] ?? q.field)} (open question)`,
        target: q.field === 'role' ? `f-role-${ticket.roles[0]?.id}` : `f-${q.field}`,
      })),
  ];

  const set = (field: TicketField, value: string) => onChange({ ...ticket, [field]: value });
  const setRole = (i: number, patch: Partial<OpenRole>) =>
    onChange({ ...ticket, roles: ticket.roles.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const addRole = () => {
    onChange({ ...ticket, roles: [...ticket.roles, newRole()] });
    onRoleAdded(ticket.roles.length);
  };
  const removeRole = (i: number) => onChange({ ...ticket, roles: ticket.roles.filter((_, j) => j !== i) });

  const publish = () => (toList.length ? setPublishing(true) : onPublish());
  const fill = (target: string) => {
    setPublishing(false);
    requestAnimationFrame(() => {
      const el = document.getElementById(target);
      el?.scrollIntoView({ block: 'center' });
      el?.focus();
    });
  };

  const field = (key: TicketField, label: string, opts: { full?: boolean; optional?: boolean; long?: boolean } = {}) => {
    const miss = !opts.optional && !isFilled(ticket[key]);
    const id = `f-${key}`;
    const placeholder = opts.optional ? 'Optional' : '';
    const suggest = SUGGEST[key];
    return (
      <div className={`f${miss ? ' miss' : ''}${opts.full ? ' full' : ''}`}>
        <label htmlFor={id}>{label}</label>
        {opts.long ? (
          <textarea id={id} value={ticket[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
        ) : suggest ? (
          <ComboInput
            id={id}
            value={ticket[key]}
            options={suggest}
            placeholder={placeholder}
            onChange={(v) => set(key, v)}
          />
        ) : (
          <input id={id} value={ticket[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
        )}
      </div>
    );
  };

  const select = (id: string, label: string, options: string[], value: string, change: (v: string) => void) => (
    <div className={`f${value ? '' : ' miss'}`}>
      <label htmlFor={`f-${id}`}>{label}</label>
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
      <QuestionBox questions={open} onAnswer={onAnswer} />
      <div className="card">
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
          <div className={`f full${isFilled(ticket.lang) ? '' : ' miss'}`}>
            <label htmlFor="f-lang">Languages</label>
            <LanguagePicker id="f-lang" value={ticket.lang} onChange={(v) => set('lang', v)} />
          </div>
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
                  <label htmlFor={`f-role-${r.id}`}>Role</label>
                  <ComboInput id={`f-role-${r.id}`} value={r.role} options={ROLES} onChange={(role) => setRole(i, { role })} />
                </div>
                {select(`sen-${r.id}`, 'Seniority', SENIORITY, r.sen, (sen) => setRole(i, { sen }))}
                <div className={`f full${r.must.length ? '' : ' miss'}`}>
                  <label id={`lbl-must-${r.id}`}>
                    Must-have skills {i === 0 && <span className="tag aib">sorted by AI</span>}
                  </label>
                  <ChipInput
                    items={r.must}
                    onChange={(must) => setRole(i, { must })}
                    noun="must-have skill"
                    highlight
                    labelId={`lbl-must-${r.id}`}
                    inputId={`f-must-${r.id}`}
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
          <button className="btn pri" onClick={publish}>
            Publish to staffing board
          </button>
        </div>
      </div>
      {/* The comment isn't stored yet: the ticket has no field for it (that's a shared change). */}
      <PublishDialog
        open={publishing}
        missing={toList}
        onClose={() => setPublishing(false)}
        onFill={fill}
        onPublish={() => {
          setPublishing(false);
          onPublish();
        }}
      />
    </>
  );
}
