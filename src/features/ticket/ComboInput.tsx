import { useEffect, useId, useRef, useState } from 'react';

export interface ComboOption {
  value: string;
}

interface Props {
  id: string;
  value: string;
  options: ComboOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * A text field with a chevron that opens suggestions. Typing filters them;
 * anything can still be typed. Keyboard: Down/Up move, Enter picks, Escape closes.
 */
export default function ComboInput({ id, value, options, onChange, placeholder }: Props) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [active, setActive] = useState(-1);
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();

  const shown = filter ? options.filter((o) => o.value.toLowerCase().includes(filter.toLowerCase())) : options;

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const show = (f: string) => {
    setFilter(f);
    setActive(-1);
    setOpen(true);
  };
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <div className="combo" ref={wrap}>
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          show(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (!open) return show('');
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActive((a) => (shown.length ? (a + step + shown.length) % shown.length : -1));
          } else if (e.key === 'Enter' && open && active >= 0 && shown[active]) {
            e.preventDefault();
            pick(shown[active].value);
          } else if (e.key === 'Escape' && open) {
            e.preventDefault();
            setOpen(false);
          }
        }}
      />
      <button
        type="button"
        className="chev"
        tabIndex={-1}
        aria-label="Show suggestions"
        onClick={() => (open ? setOpen(false) : show(''))}
      >
        <Chevron />
      </button>
      {open && shown.length > 0 && (
        <div className="menu">
          <ul id={listId} role="listbox" aria-label="Suggestions">
            {shown.map((o, i) => (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={o.value === value}
                className={i === active ? 'on' : undefined}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => pick(o.value)}
              >
                {o.value}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
