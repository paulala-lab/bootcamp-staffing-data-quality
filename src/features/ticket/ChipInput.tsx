import { useState } from 'react';

interface Props {
  items: string[];
  onChange: (items: string[]) => void;
  /** Accessible name for the add field, e.g. "must-have skill". */
  noun: string;
  highlight?: boolean;
  labelId?: string;
  /** id of the add field, so other parts of the form can move focus to it. */
  inputId?: string;
}

export default function ChipInput({ items, onChange, noun, highlight, labelId, inputId }: Props) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    if (!items.some((i) => i.toLowerCase() === value.toLowerCase())) onChange([...items, value]);
    setDraft('');
  };

  return (
    <div className="chips" role="group" aria-labelledby={labelId}>
      {items.map((item) => (
        <span key={item} className={`chip${highlight ? ' m' : ''}`}>
          {item}
          <button aria-label={`Remove ${item}`} onClick={() => onChange(items.filter((i) => i !== item))}>
            ×
          </button>
        </span>
      ))}
      <input
        id={inputId}
        aria-label={`Add ${noun}`}
        placeholder="Add skill, press Enter"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add();
          }
        }}
      />
    </div>
  );
}
