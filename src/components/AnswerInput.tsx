import "./AnswerInput.css";

interface AnswerInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

/**
 * The attempt box. One textarea is the single source of truth for the answer —
 * Phase 5 will let dictation append into this same buffer, so scoring always
 * reads one input path.
 */
export function AnswerInput({ value, onChange, onSubmit }: AnswerInputProps) {
  const canSubmit = value.trim().length > 0;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Cmd/Ctrl+Enter submits, so typing multi-line answers stays natural.
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && canSubmit) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="answer">
      <textarea
        className="answer__input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Say it in your own words… (or just reveal the answer)"
        rows={4}
        spellCheck={false}
      />
      <div className="answer__row">
        <span className="answer__tip">⌘ / Ctrl + Enter to check</span>
        <button
          type="button"
          className="btn btn--primary"
          onClick={onSubmit}
          disabled={!canSubmit}
        >
          Check answer
        </button>
      </div>
    </div>
  );
}
