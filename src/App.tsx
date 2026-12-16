import { useEffect, useMemo, useState } from 'react';
import type { Question, Ticket } from './shared/types';
import { PEOPLE } from './features/talent/people';
import { parseRequest } from './features/ticket/parseRequest';
import { rank } from './features/talent/match';
import { roleLabel, roleNeed, ticketTitle } from './shared/ticket';
import { SAMPLE_REQUEST } from './features/request/sample';
import RequestStep from './features/request/RequestStep';
import RequestChecklist from './features/request/RequestChecklist';
import NextSteps from './features/request/NextSteps';
import TicketStep from './features/ticket/TicketStep';
import TicketHeader from './features/ticket/TicketHeader';
import PublishedStep from './features/published/PublishedStep';
import TalentPanel from './features/talent/TalentPanel';
import ChatWidget from './features/chat/ChatWidget';

type Step = 1 | 2 | 3;
const STEPS = ['Request', 'Ticket', 'Published'];

export default function App() {
  const [step, setStep] = useState<Step>(1);
  const [raw, setRaw] = useState(SAMPLE_REQUEST);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [nudged, setNudged] = useState<string[]>([]);
  /** Which role the talent panel shows. */
  const [activeRole, setActiveRole] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  /** One ranking per open role. */
  const rankings = useMemo(
    () => (ticket ? ticket.roles.map((_, i) => rank(PEOPLE, roleNeed(ticket, i))) : []),
    [ticket],
  );
  const shown = Math.min(activeRole, Math.max(0, rankings.length - 1));

  const createTicket = () => {
    if (!raw.trim()) return;
    const result = parseRequest(raw);
    setTicket(result.ticket);
    setQuestions(result.questions);
    setActiveRole(0);
    setStep(2);
  };

  const answer = (q: Question, option: string) => {
    setTicket((t) => {
      if (!t) return t;
      if (q.field !== 'role') return { ...t, [q.field]: option };
      return { ...t, roles: t.roles.map((r, i) => (i === 0 ? { ...r, role: option } : r)) };
    });
    setQuestions((qs) => qs.filter((x) => x.id !== q.id));
  };

  const startOver = () => {
    setRaw(SAMPLE_REQUEST);
    setTicket(null);
    setQuestions([]);
    setNudged([]);
    setStep(1);
  };

  const page =
    step === 1
      ? {
          title: 'New staffing request',
          sub: "Paste the request the way you'd write it, or upload a brief. The assistant turns it into a complete ticket and asks about anything that's unclear.",
        }
      : step === 2
        ? { title: 'New ticket', sub: '' } // with a ticket, TicketHeader replaces this
        : {
            title: 'Ticket published',
            sub: "It's on the staffing board, and the shortlist went to staffing for a decision. You'll get a message when someone is confirmed.",
          };

  return (
    <>
      <header className="bar">
        <div className="bar-in">
          <div className="brand">Staffing desk</div>
          <ol className="steps" aria-label="Progress">
            {STEPS.map((label, i) => {
              const n = i + 1;
              return (
                <li key={label} className={n === step ? 'on' : n < step ? 'past' : ''} aria-current={n === step ? 'step' : undefined}>
                  <b>{n < step ? '✓' : n}</b>
                  {label}
                </li>
              );
            })}
          </ol>
        </div>
      </header>
      <div className="band">
        <div className={`band-in${step === 3 ? ' published' : ''}`} role={step === 3 ? 'status' : undefined}>
          {step === 2 && ticket ? (
            <TicketHeader ticket={ticket} />
          ) : (
            <>
              <p className="overline">
                Step {step} of {STEPS.length} · {STEPS[step - 1]}
              </p>
              <h1>{page.title}</h1>
              {page.sub && <p>{page.sub}</p>}
            </>
          )}
          {step === 1 && <NextSteps />}
        </div>
      </div>
      <main className="wrap">
        <section>
          {step === 1 && (
            <RequestStep raw={raw} onChange={setRaw} onCreate={createTicket} />
          )}
          {step === 2 && ticket && (
            <TicketStep
              ticket={ticket}
              questions={questions}
              raw={raw}
              onChange={setTicket}
              onRoleAdded={(i) => setActiveRole(i)}
              onAnswer={answer}
              onBack={() => setStep(1)}
              onPublish={() => setStep(3)}
            />
          )}
          {step === 3 && ticket && <PublishedStep ticket={ticket} shortlists={rankings.map((r) => r.slice(0, 3))} onNew={startOver} />}
        </section>
        <aside>
          {step === 1 ? (
            <RequestChecklist text={raw} />
          ) : (
            <TalentPanel
              step={step}
              ranked={rankings[shown] || []}
              rankings={rankings}
              roles={ticket ? ticket.roles.map(roleLabel) : []}
              active={shown}
              onPick={setActiveRole}
              nudged={nudged}
              onNudge={(name) => setNudged((n) => (n.includes(name) ? n : [...n, name]))}
            />
          )}
        </aside>
      </main>
      <ChatWidget step={step} ticket={ticket} rankings={rankings} raw={raw} />
    </>
  );
}
