import { useEffect, useMemo, useState } from 'react';
import type { Question, Ticket } from './types';
import { SAMPLE_REQUEST } from './data/sample';
import { PEOPLE } from './data/people';
import { parseRequest } from './lib/parseRequest';
import { rank } from './lib/match';
import RequestStep from './components/RequestStep';
import TicketStep from './components/TicketStep';
import PublishedStep from './components/PublishedStep';
import TalentPanel from './components/TalentPanel';

type Step = 1 | 2 | 3;
const STEPS = ['Request', 'Ticket', 'Published'];

export default function App() {
  const [step, setStep] = useState<Step>(1);
  const [raw, setRaw] = useState(SAMPLE_REQUEST);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [nudged, setNudged] = useState<string[]>([]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const ranked = useMemo(() => (ticket ? rank(PEOPLE, ticket) : []), [ticket]);

  const createTicket = () => {
    if (!raw.trim()) return;
    const result = parseRequest(raw);
    setTicket(result.ticket);
    setQuestions(result.questions);
    setStep(2);
  };

  const answer = (q: Question, option: string) => {
    setTicket((t) => (t ? { ...t, [q.field]: option } : t));
    setQuestions((qs) => qs.filter((x) => x.id !== q.id));
  };

  const startOver = () => {
    setRaw(SAMPLE_REQUEST);
    setTicket(null);
    setQuestions([]);
    setNudged([]);
    setStep(1);
  };

  return (
    <>
      <header className="bar">
        <div className="brand">
          <span className="mark" aria-hidden="true">S</span>
          Staffing desk
        </div>
        <ol className="steps" aria-label="Progress">
          {STEPS.map((label, i) => {
            const n = i + 1;
            return (
              <li key={label} className={n === step ? 'on' : n < step ? 'done' : ''} aria-current={n === step ? 'step' : undefined}>
                <b>{n}</b>
                {label}
              </li>
            );
          })}
        </ol>
      </header>
      <main className="wrap">
        <section>
          {step === 1 && (
            <RequestStep raw={raw} onChange={setRaw} onCreate={createTicket} onUseSample={() => setRaw(SAMPLE_REQUEST)} />
          )}
          {step === 2 && ticket && (
            <TicketStep
              ticket={ticket}
              questions={questions}
              raw={raw}
              onChange={setTicket}
              onAnswer={answer}
              onBack={() => setStep(1)}
              onPublish={() => setStep(3)}
            />
          )}
          {step === 3 && ticket && <PublishedStep ticket={ticket} shortlist={ranked.slice(0, 3)} onNew={startOver} />}
        </section>
        <aside>
          <TalentPanel
            step={step}
            ranked={ranked}
            nudged={nudged}
            onNudge={(name) => setNudged((n) => (n.includes(name) ? n : [...n, name]))}
          />
        </aside>
      </main>
    </>
  );
}
