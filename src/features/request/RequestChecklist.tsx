import { useMemo } from 'react';
import { checklist, type CheckStatus } from './checklist';

const MARK: Record<CheckStatus, string> = { found: '✓', unclear: '!', missing: '' };
const SAY: Record<CheckStatus, string> = { found: 'found', unclear: 'unclear', missing: 'missing' };

/** Right-hand panel on the request step: what staffing needs, ticked off live as you type or upload. */
export default function RequestChecklist({ text }: { text: string }) {
  const items = useMemo(() => checklist(text), [text]);
  const found = items.filter((i) => i.status === 'found').length;
  const pct = Math.round((found / items.length) * 100);

  return (
    <div className="checklist">
      <h2>What staffing needs</h2>
      <p className="sub">
        {found} of {items.length} found so far. Anything unclear or missing becomes a question on the next step.
      </p>
      <div className="check-bar" role="progressbar" aria-valuenow={found} aria-valuemin={0} aria-valuemax={items.length} aria-label="Details found">
        <i style={{ width: `${pct}%` }} />
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.id} className={item.status}>
            <span className="mark" aria-hidden="true">
              {MARK[item.status]}
            </span>
            <span className="label">
              {item.label}
              <span className="sr-only"> ({SAY[item.status]})</span>
            </span>
            {item.detail && <span className="detail">{item.detail}</span>}
          </li>
        ))}
      </ul>
      <p className="note">Matching talent appears once the ticket is created.</p>
    </div>
  );
}
