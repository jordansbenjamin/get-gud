import "./AnswerInput.css";

interface AnswerInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  micSupported: boolean;
  listening: boolean;
  interim: string;
  micError: string | null;
  onToggleMic: () => void;
}

/**
 * The attempt box. One textarea is the single source of truth for the answer;
 * dictation appends into this same buffer, so scoring always reads one input
 * path and the user can fix any mis-transcriptions by typing.
 */
export function AnswerInput({
  value,
  onChange,
  onSubmit,
  micSupported,
  listening,
  interim,
  micError,
  onToggleMic,
}: AnswerInputProps) {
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
      <div className="answer__field">
        <textarea
          className="answer__input"
          name="answer-attempt"
          aria-label="Your answer"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Say it in your own words… (or just reveal the answer)"
          rows={4}
          spellCheck={false}
        />
        {listening && interim ? (
          <p className="answer__interim" aria-live="polite">
            {interim}
          </p>
        ) : null}
      </div>

      <div className="answer__row">
        <div className="answer__left">
          <button
            type="button"
            className={`answer__mic${listening ? " is-listening" : ""}`}
            onClick={onToggleMic}
            disabled={!micSupported}
            title={
              micSupported
                ? listening
                  ? "Stop dictation"
                  : "Dictate your answer"
                : "Dictation needs Chrome"
            }
            aria-pressed={listening}
          >
            <span className="answer__mic-dot" aria-hidden="true" />
            {listening ? "Listening…" : "🎙 Dictate"}
          </button>
          <span className="answer__tip">
            {micError ?? "⌘ / Ctrl + Enter to check"}
          </span>
        </div>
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
