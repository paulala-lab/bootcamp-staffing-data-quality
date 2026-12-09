import { useEffect, useRef, useState } from 'react';
import { Chevron } from './ComboInput';
import { formatLanguages, parseLanguages, type LangChoice } from './languages';
import { LANGUAGES } from './suggestions';

interface Props {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

/** Pick languages; each can be ticked "Mandatory". Unticked ones are nice-to-have. */
export default function LanguagePicker({ id, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const chosen = parseLanguages(value);
  const all = [...LANGUAGES, ...chosen.map((l) => l.name).filter((n) => !LANGUAGES.includes(n))];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const find = (name: string) => chosen.find((l) => l.name === name);
  const update = (next: LangChoice[]) => onChange(formatLanguages(next));
  const toggle = (name: string, on: boolean) =>
    update(on ? [...chosen, { name, mandatory: false }] : chosen.filter((l) => l.name !== name));
  const setMandatory = (name: string, mandatory: boolean) =>
    update(
      find(name)
        ? chosen.map((l) => (l.name === name ? { ...l, mandatory } : l))
        : [...chosen, { name, mandatory }],
    );

  return (
    <div
      className="combo lang"
      ref={wrap}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        type="button"
        id={id}
        ref={button}
        className="lang-value"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
      >
        {value || <span className="ph">Select languages</span>}
      </button>
      <span className="chev" aria-hidden="true" onClick={() => setOpen(!open)}>
        <Chevron />
      </span>
      {open && (
        <div className="menu" role="group" aria-label="Languages">
          <ul>
            {all.map((name) => {
              const l = find(name);
              return (
                <li key={name} className="lang-row">
                  <label>
                    <input type="checkbox" checked={!!l} onChange={(e) => toggle(name, e.target.checked)} />
                    {name}
                  </label>
                  <label className="must">
                    <input
                      type="checkbox"
                      checked={!!l?.mandatory}
                      aria-label={`${name} mandatory`}
                      onChange={(e) => setMandatory(name, e.target.checked)}
                    />
                    Mandatory
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
