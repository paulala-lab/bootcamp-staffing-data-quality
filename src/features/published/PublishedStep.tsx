import { useEffect, useMemo, useRef, useState } from 'react';
import type { Ticket } from '../../shared/types';
import { score, type RankedPerson } from '../talent/match';
import ProfileDialog from '../talent/ProfileDialog';
import { PEOPLE } from '../talent/people';
import { roleLabel, roleNeed, ticketTitle } from '../../shared/ticket';
import { slackSummary } from './slackSummary';
import { findLearners } from './learners';
import './published.css';

const personIcon = new URL('./assets/wanted-person.svg', import.meta.url).href;
const growthIcon = new URL('./assets/learning-growth.svg', import.meta.url).href;

interface Props {
  ticket: Ticket;
  /** Top matches, one list per role. */
  shortlists: RankedPerson[][];
  onNew: () => void;
}

const THOUGHTS = [
  'Pixels optional, taste required.',
  "Must love grids. Must forgive other people's kerning.",
  'Ask me about my design system. Actually, please do.',
  'Dark mode or light mode? Choose wisely.',
  'No, I will not make the logo bigger.',
];

const STATUS_UPDATES = [
  'Waiting for staffing decision',
  'Staffing is reading the shortlist, twice',
  'Someone is opening the calendar',
  'A very serious staffing meeting is happening',
  'Staffing is checking who is really free in the start month',
];

const QUIPS = [
  'Has opinions about this topic. Strong ones.',
  'Asks the good questions in every workshop.',
  'Already reads the documentation for fun.',
];

const TAGS = ["Chef's kiss", 'Solid contender', 'Dark horse'];

export default function PublishedStep({ ticket: t, shortlists, onNew }: Props) {
  const [smile, setSmile] = useState(false);
  const [inviteLearners, setInviteLearners] = useState(true);
  const [thought, setThought] = useState(0);
  const [status, setStatus] = useState(0);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number>(undefined);

  // Two learners: enough to make the point, and each card has room to breathe.
  const learners = useMemo(() => findLearners(t, PEOPLE, shortlists, 2), [t, shortlists]);
  /** A learner's profile, scored for the role whose skill they want to learn. */
  const [learnerOpen, setLearnerOpen] = useState<{ entry: RankedPerson; wants: string } | null>(null);
  const [nudged, setNudged] = useState<string[]>([]);
  const openLearner = (name: string, wants: string) => {
    const person = PEOPLE.find((x) => x.name === name);
    if (!person) return;
    const i = Math.max(0, t.roles.findIndex((r) => r.must.includes(wants) || r.nice.includes(wants)));
    setLearnerOpen({ entry: { person, result: score(person, roleNeed(t, i)) }, wants });
  };
  const summary = slackSummary(t, shortlists, { smile, learning: inviteLearners && learners.length > 0 });

  // The status line cycles on its own, and on click.
  useEffect(() => {
    const id = window.setInterval(() => setStatus((s) => (s + 1) % STATUS_UPDATES.length), 5000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const say = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      say('Copied. Go forth and post.');
    } catch {
      say('Copy failed. Select the text and copy it by hand.');
    }
  };

  const firstRole = t.roles[0];
  const rows: [string, string][] = [
    ['Client', t.client],
    ['Project', t.project],
    ['Domain', t.domain || '–'],
    ['Priority case', t.priority || '–'],
    ['Likelihood', t.likelihood || '–'],
    ['Start', t.start],
    ['Allocation', t.alloc],
    ['Duration', t.dur],
    ['Location', t.loc],
    ['Languages', t.lang],
    ...t.roles.map((r, i): [string, string] => [
      t.roles.length > 1 ? `Role ${i + 1}` : 'Role',
      `${roleLabel(r)}. Must-have: ${r.must.join(', ') || '–'}${r.nice.length ? `. Nice-to-have: ${r.nice.join(', ')}` : ''}`,
    ]),
    ['Team', t.team || 'Nobody yet'],
    ['Contact', t.contact || 'Not given'],
  ];

  return (
    <div className="pub">
      <section className="pub-banner">
        <h2>Your ticket just left the building</h2>
        <p className="pub-teaser">
          Staffing has the shortlist now. Until someone is confirmed, you have our permission to make coffee.
        </p>
      </section>

      <section className="pub-card">
        <div className="pub-wanted">
          <img src={personIcon} alt="" />
          <button
            type="button"
            className="pub-bubble"
            onClick={() => setThought((n) => (n + 1) % THOUGHTS.length)}
            title="Click for another thought"
          >
            <span>
              Wanted: one human{firstRole ? ` ${roleLabel(firstRole)}` : ''}.
            </span>
            <small>{THOUGHTS[thought]}</small>
          </button>
        </div>
        <p className="pub-overline">The opportunity</p>
        <h2>{ticketTitle(t)}</h2>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: 'contents' }}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <dt>Status</dt>
          <dd className="normal">
            <button
              type="button"
              className="pub-status"
              onClick={() => setStatus((s) => (s + 1) % STATUS_UPDATES.length)}
              title="Click for an update"
            >
              <span className="pub-dot" aria-hidden="true" />
              {STATUS_UPDATES[status]}
            </button>
          </dd>
        </dl>
      </section>

      <section className="pub-card">
        <p className="pub-overline">AI shortlist</p>
        <h2>Three great people walk into a Slack channel</h2>
        <p className="pub-teaser">
          Ranked by how well their skills match the must-haves. A human makes the final call, and skills are not the whole story
          (see below).
        </p>
        <div className="pub-groups">
          {t.roles.map((r, i) => (
            <section key={r.id} className="pub-group" aria-label={roleLabel(r)}>
              <header className="pub-group-h">
                <h3 className="pub-role">{roleLabel(r)}</h3>
                {t.roles.length > 1 && (
                  <span className="pub-count">
                    Role {i + 1} of {t.roles.length}
                  </span>
                )}
              </header>
              <ol className="pub-rows">
                {(shortlists[i] || []).map(({ person, result }, n) => (
                  <li key={person.name}>
                    <span className="pub-rank">{n + 1}</span>
                    <div className="pub-who">
                      <span className="pub-name">{person.name}</span>
                      <span className={`pub-tag${n === 0 ? ' top' : ''}`}>{TAGS[n] ?? 'Worth a look'}</span>
                    </div>
                    <div className="pub-pct">{result.pct}%</div>
                    <div className="pub-meter" role="img" aria-label={`${result.pct} percent match`}>
                      <span style={{ width: `${result.pct}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
              {(shortlists[i] || []).length === 0 && <p className="pub-note">No matches for this role yet.</p>}
            </section>
          ))}
        </div>
      </section>

      {learners.length > 0 && (
        <section className="pub-card pub-learn">
          <div className="pub-head">
            <img src={growthIcon} alt="" />
            <div>
              <p className="pub-overline">Best learning opportunity</p>
              <h2>A skills match is one way to find the right person</h2>
            </div>
          </div>
          <p className="pub-teaser">
            The shortlist shows who already knows this work. Somewhere out there, a colleague may be dying to learn it, and a
            project like this is exactly how they would. Curiosity does not show up in a skills match, so let's leave a door open
            for it.
          </p>
          <ul className="pub-learners">
            {learners.map(({ person, wants }, i) => (
              <li key={person.name}>
                <button className="pub-name pub-open" onClick={() => openLearner(person.name, wants)}>
                  {person.name}
                </button>
                <p className="pub-now">{person.title}</p>
                <span className="pub-want">↑ Wants to learn: {wants}</span>
                <p className="pub-quip">{QUIPS[i % QUIPS.length]}</p>
              </li>
            ))}
          </ul>
          {learnerOpen && (
            <ProfileDialog
              entry={learnerOpen.entry}
              learning={learnerOpen.wants}
              asked={nudged.includes(learnerOpen.entry.person.name)}
              onNudge={() => setNudged((n) => [...n, learnerOpen.entry.person.name])}
              onClose={() => setLearnerOpen(null)}
            />
          )}
          <label className="pub-toggle">
            <input type="checkbox" checked={inviteLearners} onChange={(e) => setInviteLearners(e.target.checked)} />
            <span>
              Also invite colleagues who want to learn this <small>(adds a line to the Slack post)</small>
            </span>
          </label>
        </section>
      )}

      <section className="pub-card">
        <h3>Slack summary for #staffing</h3>
        <pre>{summary}</pre>
        <label className="pub-toggle">
          <input type="checkbox" checked={smile} onChange={(e) => setSmile(e.target.checked)} />
          <span>
            Add a smile to the post <small>(optional, harmless)</small>
          </span>
        </label>
        <div className="row pub-actions">
          <button className="btn pri" onClick={copy}>
            Copy summary
          </button>
          <button className="btn" onClick={onNew}>
            New request
          </button>
        </div>
      </section>

      <div className={`pub-toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
