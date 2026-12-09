import { useState } from 'react';
import type { Ticket } from '../types';
import type { RankedPerson } from '../lib/match';
import { slackSummary, ticketTitle } from '../lib/ticket';

interface Props {
  ticket: Ticket;
  shortlist: RankedPerson[];
  onNew: () => void;
}

export default function PublishedStep({ ticket: t, shortlist, onNew }: Props) {
  const [copyLabel, setCopyLabel] = useState('Copy summary');
  const summary = slackSummary(t, shortlist);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyLabel('Copied');
    } catch {
      setCopyLabel('Select the text to copy');
    }
  };

  const rows: [string, string][] = [
    ['Client', t.client],
    ['Project', t.project],
    ['Domain', t.domain || '–'],
    ['Priority case', t.priority],
    ['Likelihood', t.likelihood],
    ['Role', [t.sen, t.role].filter(Boolean).join(' ')],
    ['Start', t.start],
    ['Allocation', t.alloc],
    ['Duration', t.dur],
    ['Location', t.loc],
    ['Languages', t.lang],
    ['Must-have', t.must.join(', ')],
    ['Nice-to-have', t.nice.join(', ') || 'None'],
    ['Team', t.team || 'Nobody yet'],
    ['Contact', t.contact || 'Not given'],
  ];

  return (
    <>
      <div className="card">
        <h2 style={{ fontSize: 22, marginBottom: 14 }}>{ticketTitle(t)}</h2>
        <dl>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: 'contents' }}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <dt>Status</dt>
          <dd>
            <span className="pill fresh">Waiting for staffing decision</span>
          </dd>
        </dl>
        <h3 style={{ fontSize: 16, marginTop: 20 }}>Slack summary for #staffing</h3>
        <pre>{summary}</pre>
        <div className="row">
          <button className="btn" onClick={copy}>
            {copyLabel}
          </button>
          <button className="btn pri" onClick={onNew}>
            New request
          </button>
        </div>
      </div>
    </>
  );
}
