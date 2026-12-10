import { useMemo, useState } from 'react';
import { KIND_LABEL, closedLinkService, findSensitive, kindsFound, removeSensitive } from './sensitive';

interface Props {
  raw: string;
  onChange: (text: string) => void;
}

/** Shown under the request box: a warning about real deal data, and a hint about links the assistant can't open. */
export default function RequestNotices({ raw, onChange }: Props) {
  const findings = useMemo(() => findSensitive(raw), [raw]);
  const service = useMemo(() => closedLinkService(raw), [raw]);
  // "Keep anyway" hides the warning for exactly these findings; anything new brings it back.
  const key = findings.map((f) => `${f.kind}:${f.text}`).join('|');
  const [kept, setKept] = useState('');

  const kinds = kindsFound(findings).map((k) => KIND_LABEL[k]);
  const list = kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} and ${kinds[kinds.length - 1]}` : kinds[0];

  return (
    <>
      {findings.length > 0 && key !== kept && (
        <div className="notice warn" role="status">
          <span className="notice-icon" aria-hidden="true">
            !
          </span>
          <div>
            <b>This looks like real deal data</b>
            <p>
              We found {list}. This prototype is public, so use fictional data here.
            </p>
            <ul className="found">
              {findings.slice(0, 4).map((f) => (
                <li key={`${f.kind}:${f.text}`}>
                  <code>{f.text.length > 48 ? `${f.text.slice(0, 47)}…` : f.text}</code>
                </li>
              ))}
              {findings.length > 4 && <li>and {findings.length - 4} more</li>}
            </ul>
            <div className="row">
              <button type="button" className="notice-btn" onClick={() => onChange(removeSensitive(raw, findings))}>
                Remove them
              </button>
              <button type="button" className="notice-btn quiet" onClick={() => setKept(key)}>
                Keep anyway
              </button>
            </div>
          </div>
        </div>
      )}
      {service && (
        <div className="notice info" role="status">
          <span className="notice-icon" aria-hidden="true">
            ↗
          </span>
          <div>
            <b>The assistant can’t open {service} links.</b>
            <p>Export the document as a PDF and drop it below to include it.</p>
          </div>
        </div>
      )}
    </>
  );
}
