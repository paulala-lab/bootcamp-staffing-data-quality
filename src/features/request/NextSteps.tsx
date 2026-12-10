import type { ReactNode } from 'react';

/** Simple line icons, drawn in the current text colour. */
const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

const STEPS = [
  {
    title: 'AI drafts the ticket',
    sub: 'From your message or PDF',
    icon: icon(
      <>
        <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
        <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
      </>,
    ),
  },
  {
    title: 'You answer a few questions',
    sub: 'Only what is unclear or missing',
    icon: icon(
      <>
        <path d="M4 5h16v11H9l-5 4z" />
        <path d="M10 9a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2" />
        <path d="M12 14.5h.01" />
      </>,
    ),
  },
  {
    title: 'Staffing makes the final call',
    sub: 'A person decides who is staffed',
    icon: icon(
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        <path d="M16 11l2 2 4-4" />
      </>,
    ),
  },
];

/** Under the page heading: what happens after "Create ticket", and that a person decides. */
export default function NextSteps() {
  return (
    <ol className="next-steps" aria-label="What happens next">
      {STEPS.map((s, i) => (
        <li key={s.title}>
          <span className="next-icon">{s.icon}</span>
          <span className="next-text">
            <b>
              {i + 1}. {s.title}
            </b>
            <span>{s.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
