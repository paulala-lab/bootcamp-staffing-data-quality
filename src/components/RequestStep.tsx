interface Props {
  raw: string;
  onChange: (text: string) => void;
  onCreate: () => void;
  onUseSample: () => void;
}

export default function RequestStep({ raw, onChange, onCreate, onUseSample }: Props) {
  return (
    <>
      <div className="lead">
        <h1>New staffing request</h1>
        <p>
          Paste the request the way you'd write it in Slack or an email. The assistant turns it into a complete ticket
          and asks about anything that's unclear.
        </p>
      </div>
      <div className="card">
        <label htmlFor="raw" className="field-label">
          Your request
        </label>
        <textarea id="raw" spellCheck={false} value={raw} onChange={(e) => onChange(e.target.value)} />
        <div className="hint">
          <span>Any language</span>
          <span>Any format</span>
          <span>Rough is fine</span>
        </div>
        <div className="row">
          <button className="btn pri" onClick={onCreate} disabled={!raw.trim()}>
            Create ticket with AI
          </button>
          <button className="btn" onClick={onUseSample}>
            Use sample request
          </button>
        </div>
        <p className="note" style={{ marginTop: 14 }}>
          Sample request and fictional people, for the bootcamp prototype only.
        </p>
      </div>
    </>
  );
}
