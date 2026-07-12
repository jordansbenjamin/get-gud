import type { Topic } from "../types";
import { useSession } from "../hooks/useSession";
import { useSpeechRecognition } from "../speech/useSpeechRecognition";
import { scoreAttempt, type IdfMap } from "../scoring/score";
import { Flashcard } from "./Flashcard";
import { ProgressBar } from "./ProgressBar";
import { Markdown } from "./Markdown";
import { AnswerInput } from "./AnswerInput";
import { ScorePanel } from "./ScorePanel";
import "./QuizView.css";

interface QuizViewProps {
  topic: Topic;
  idf: IdfMap;
  onExit: () => void;
}

export function QuizView({ topic, idf, onExit }: QuizViewProps) {
  const session = useSession(topic.cards, false);
  const { state, card, progress } = session;
  const speech = useSpeechRecognition({ onFinal: session.appendAttempt });

  const handleCheck = (): void => {
    speech.stop();
    if (!card) {
      return;
    }
    const result = scoreAttempt(state.attempt, card.answer, idf);
    session.markScored(result.score, result.grade);
  };

  const handleNext = (): void => {
    speech.stop();
    session.next();
  };

  const scored = state.score !== null;

  if (state.done || !card) {
    return (
      <div className="quiz__complete">
        <span className="quiz__complete-badge">Deck cleared</span>
        <h2 className="quiz__complete-title">{topic.name}</h2>
        <p className="quiz__complete-sub">
          You went through all {progress.total} cards. Run it back?
        </p>
        <div className="quiz__complete-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => session.restart(true)}
          >
            Shuffle &amp; restart ▸
          </button>
          <button type="button" className="btn btn--ghost" onClick={onExit}>
            Pick another deck
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz">
      <div className="quiz__topbar">
        <span className="quiz__topic">{topic.name}</span>
        <button
          type="button"
          className="quiz__shuffle"
          onClick={() => session.restart(true)}
          title="Shuffle and start over"
        >
          ⤮ Shuffle
        </button>
      </div>

      <ProgressBar current={progress.current} total={progress.total} />

      <Flashcard card={card} flipped={state.flipped} onFlip={session.flip} />

      {card.hint && state.hintShown ? (
        <div className="quiz__hint">
          <span className="quiz__hint-tag">Hint</span>
          <Markdown>{card.hint}</Markdown>
        </div>
      ) : null}

      {!scored && !state.flipped ? (
        <AnswerInput
          value={state.attempt}
          onChange={session.setAttempt}
          onSubmit={handleCheck}
          micSupported={speech.supported}
          listening={speech.listening}
          interim={speech.interim}
          micError={speech.error}
          onToggleMic={speech.toggle}
        />
      ) : null}

      {scored && card ? (
        <ScorePanel result={scoreAttempt(state.attempt, card.answer, idf)} />
      ) : null}

      <div className="quiz__actions">
        {card.hint && !state.hintShown && !scored ? (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={session.showHint}
          >
            💡 Hint
          </button>
        ) : null}

        {!state.flipped ? (
          <button
            type="button"
            className="btn btn--outline"
            onClick={session.reveal}
          >
            Skip · reveal answer
          </button>
        ) : null}

        <button
          type="button"
          className="btn btn--primary quiz__next"
          onClick={handleNext}
        >
          {progress.current === progress.total ? "Finish ▸" : "Next ▸"}
        </button>
      </div>
    </div>
  );
}
