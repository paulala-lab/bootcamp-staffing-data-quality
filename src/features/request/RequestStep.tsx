import { useEffect, useRef, useState, type DragEvent } from 'react';
import { SAMPLE_REQUEST } from './sample';
import { clearDraft, loadDraft, saveDraft } from './draft';
import RequestNotices from './RequestNotices';
import { MAX_PDF_MB, looksScanned, readPdf } from './readPdf';
import './request.css';

interface Props {
  raw: string;
  onChange: (text: string) => void;
  onCreate: () => void;
}

/** The PDF whose text is currently in the request box. */
interface Attached {
  name: string;
  pages: number;
  /** The exact text that was added, so removing the PDF can take it out again. */
  block: string;
}

/** The prefilled sample is replaced, not added to, when a PDF comes in. */
const isSample = (text: string) => text === SAMPLE_REQUEST;

/** A saved draft is brought back once per page load, not every time this step reopens. */
let draftChecked = false;

type DraftStatus = '' | 'saved' | 'restored';

export default function RequestStep({ raw, onChange, onCreate }: Props) {
  const [pdf, setPdf] = useState<Attached | null>(null);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<DraftStatus>('');
  const fileInput = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  // On page load, bring back what the user was writing before a reload.
  useEffect(() => {
    if (draftChecked) return;
    draftChecked = true;
    const saved = loadDraft();
    if (saved && isSample(raw)) {
      onChange(saved);
      setDraft('restored');
    }
  }, []); // runs once on mount

  // Save the user's own text shortly after they stop typing. The untouched sample isn't saved.
  useEffect(() => {
    if (isSample(raw) || raw === loadDraft()) return;
    const timer = setTimeout(() => setDraft(saveDraft(raw) ? 'saved' : ''), 400);
    return () => clearTimeout(timer);
  }, [raw]);

  const clear = () => {
    if (raw.trim() && !isSample(raw) && !window.confirm('Clear what you wrote? This can’t be undone.')) return;
    onChange('');
    setPdf(null);
    setError('');
    clearDraft();
    setDraft('');
    box.current?.focus();
  };

  const removePdf = (current = raw) => {
    if (!pdf) return current;
    const next = current.replace(pdf.block, '').replace(/\n{3,}/g, '\n\n').trim();
    setPdf(null);
    onChange(next);
    return next;
  };

  const addPdf = async (file: File | undefined) => {
    setError('');
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('That file isn’t a PDF. Upload a PDF, or paste the text instead.');
      return;
    }
    if (file.size > MAX_PDF_MB * 1024 * 1024) {
      setError(`That PDF is over ${MAX_PDF_MB} MB. Paste the key details instead.`);
      return;
    }
    setReading(true);
    try {
      const { text, pages } = await readPdf(file);
      if (looksScanned(text)) {
        setError('We couldn’t read any text in this PDF. It may be a scan. Paste the key details instead.');
        return;
      }
      const block = `From ${file.name}:\n${text}`;
      const base = removePdf();
      onChange(!base.trim() || isSample(base) ? block : `${base.trimEnd()}\n\n${block}`);
      setPdf({ name: file.name, pages, block });
    } catch {
      setError('We couldn’t open this PDF. It may be damaged or password-protected.');
    } finally {
      setReading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void addPdf(e.dataTransfer.files[0]);
  };

  const create = () => {
    if (!raw.trim()) {
      setError('Paste a request or upload a PDF first.');
      return;
    }
    clearDraft(); // the text now lives in the ticket
    onCreate();
  };

  return (
    <div className="card request">
      <div className="request-tools">
        <label htmlFor="raw" className="sr-only">
          Staffing request
        </label>
        <span className="draft-status" aria-live="polite">
          {draft === 'saved' && '✓ Draft saved'}
          {draft === 'restored' && '✓ Draft restored from your last visit'}
        </span>
        {raw && (
          <button type="button" className="clear-btn" onClick={clear}>
            Clear
          </button>
        )}
      </div>
      <textarea
        ref={box}
        id="raw"
        className="request-input"
        spellCheck={false}
        value={raw}
        placeholder="New client needs a senior UX designer in Munich from mid January, about 4 days a week, for an EV navigation redesign…"
        aria-describedby="raw-hint"
        onChange={(e) => {
          setError('');
          if (pdf && !e.target.value.includes(pdf.block)) setPdf(null);
          onChange(e.target.value);
        }}
      />
      <p id="raw-hint" className="request-hint">
        Write what you know in your own words, or paste the client’s message. No template needed: the assistant builds the staffing ticket for you.
      </p>

      <RequestNotices raw={raw} onChange={onChange} />

      <label
        className={`drop${dragging ? ' over' : ''}${reading ? ' busy' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="sr-only" disabled={reading} onChange={(e) => void addPdf(e.target.files?.[0])} />
        <span className="drop-icon" aria-hidden="true">
          ⇪
        </span>
        <span>
          {reading ? (
            'Reading PDF…'
          ) : (
            <>
              Or <u>choose</u> or drop a brief, proposal or deck <b>(PDF)</b>
            </>
          )}
        </span>
        <span className="drop-sub">Read in your browser, never uploaded. Its text is added to the box above so you can check it.</span>
      </label>

      {pdf && (
        <div className="file-chip">
          <span>
            {pdf.name} · {pdf.pages} {pdf.pages === 1 ? 'page' : 'pages'}
          </span>
          <button type="button" aria-label={`Remove ${pdf.name} and its text`} onClick={() => removePdf()}>
            ✕
          </button>
        </div>
      )}
      {error && (
        <p className="request-error" role="alert">
          {error}
        </p>
      )}

      <div className="row request-actions">
        <button className="btn pri" onClick={create} disabled={reading}>
          Create ticket with AI
        </button>
        <span className="note">Use fictional requests and people only: this prototype is public.</span>
      </div>
    </div>
  );
}
