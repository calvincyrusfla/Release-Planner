/** Export actions for one tab. Handlers are optional; a missing handler hides its button. */
export default function ActionBar({ label, onCopy, onPrint, onMarkdown, onText, onIcs }) {
  return (
    <div className="action-bar" role="group" aria-label={`${label} actions`}>
      {onCopy && (
        <button type="button" className="btn btn-sm" onClick={onCopy}>
          Copy all
        </button>
      )}
      {onPrint && (
        <button type="button" className="btn btn-sm" onClick={onPrint}>
          Print
        </button>
      )}
      <span className="action-bar-spacer" aria-hidden="true" />
      {onMarkdown && (
        <button type="button" className="btn btn-sm" onClick={onMarkdown}>
          Download .md
        </button>
      )}
      {onText && (
        <button type="button" className="btn btn-sm" onClick={onText}>
          Download .txt
        </button>
      )}
      {onIcs && (
        <button type="button" className="btn btn-sm btn-primary" onClick={onIcs}>
          Download .ics
        </button>
      )}
    </div>
  );
}
