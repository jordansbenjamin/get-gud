import { useEffect, useRef } from "react";
import type { Session, Topic } from "../types";
import { useSession } from "../hooks/useSession";
import { useKeyboard } from "../hooks/useKeyboard";
import { useSpeechRecognition } from "../speech/useSpeechRecognition";
import { scoreAttempt, gradeFor, type IdfMap } from "../scoring/score";
import { bestScoreFor, type StoredStats } from "../storage/stats";
import { Flashcard } from "./Flashcard";
import { ProgressBar } from "./ProgressBar";
import { Markdown } from "./Markdown";
import { AnswerInput } from "./AnswerInput";
import { ScorePanel } from "./ScorePanel";
import { SessionSummary } from "./SessionSummary";
import "./QuizView.css";

interface QuizViewProps {
  topic: Topic;
  idf: IdfMap;
  stats: StoredStats;
  onComplete: (session: Session) => void;
  onExit: () => void;
}

export function QuizView({
  topic,
  idf,
  stats,
  onComplete,
  onExit,
}: QuizViewProps) {
  const session = useSession(topic.cards, false);
  const { state, card, progress } = session;
  const speech = useSpeechRecognition({ onFinal: session.appendAttempt });

  // Session metadata for persistence. Refs so a mid-session re-render doesn't
  // reset the clock; reset explicitly on restart.
  const startedAtRef = useRef(Date.now());
  const shuffledRef = useRef(false);
  const savedRef = useRef(false);

  // Persist exactly once when the deck is finished.
  useEffect(() => {
    if (state.done && !savedRef.current) {
      savedRef.current = true;
      onComplete({
        id: `${topic.slug}-${startedAtRef.current}`,
        topicSlug: topic.slug,
        startedAt: startedAtRef.current,
        shuffled: shuffledRef.current,
        results: state.results,
      });
    }
  }, [state.done, state.results, topic.slug, onComplete]);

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

  const handleRestart = (): void => {
    speech.stop();
    startedAtRef.current = Date.now();
    shuffledRef.current = true;
    savedRef.current = false;
    session.restart(true);
  };

  const handleExit = (): void => {
    speech.stop();
    onExit();
  };

  if (state.done || !card) {
    return (
      <SessionSummary
        topic={topic}
        results={state.results}
        onRestart={handleRestart}
        onExit={onExit}
      />
    );
  }

  const scored = state.score !== null;
  const priorBest = bestScoreFor(stats, card.id);

  // Keyboard shortcuts (ignored while typing in the answer box).
  useKeyboard(
    {
      " ": () => session.flip(),
      arrowright: () => handleNext(),
      n: () => handleNext(),
      h: () => {
        if (card.hint && !state.hintShown && !scored) {
          session.showHint();
        }
      },
      m: () => {
        if (speech.supported && !scored && !state.flipped) {
          speech.toggle();
        }
      },
    },
    !state.done,
  );

  return (
    <div className="quiz">
      <div className="quiz__topbar">
        <div className="quiz__topbar-left">
          <button
            type="button"
            className="quiz__back"
            onClick={handleExit}
            aria-label="Back to topics"
          >
            ‹ Topics
          </button>
          <span className="quiz__topic">{topic.name}</span>
        </div>
        <div className="quiz__topbar-right">
          {priorBest !== null ? (
            <span className="quiz__best" title="Your best score on this card">
              best {gradeFor(priorBest)}
            </span>
          ) : null}
          <button
            type="button"
            className="quiz__shuffle"
            onClick={handleRestart}
            title="Shuffle and start over"
          >
            ⤮ Shuffle
          </button>
        </div>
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

      {scored ? (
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

      <p className="quiz__shortcuts" aria-hidden="true">
        <kbd>space</kbd> flip · <kbd>H</kbd> hint · <kbd>M</kbd> mic ·{" "}
        <kbd>N</kbd>/<kbd>→</kbd> next
      </p>
    </div>
  );
}
