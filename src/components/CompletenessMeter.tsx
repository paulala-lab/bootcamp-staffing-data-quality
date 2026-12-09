interface Props {
  pct: number;
  missing: string[];
  questionsLeft: number;
}

export default function CompletenessMeter({ pct, missing, questionsLeft }: Props) {
  const ready = !missing.length && !questionsLeft;
  const label = missing.length
    ? `${pct}% complete · missing ${missing.join(', ').toLowerCase()}`
    : questionsLeft
      ? 'Fields complete · answer the questions'
      : 'Ready to publish';
  return (
    <div className={`meter${ready ? ' full' : ''}`}>
      <div className="track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Ticket completeness">
        <div className="fill" style={{ width: `${pct}%` }} />
      </div>
      <b aria-live="polite">{label}</b>
    </div>
  );
}
