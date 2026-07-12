import { useEffect, useRef } from "react";
import type { Card, Session, Topic } from "../types";
import { useSession } from "../hooks/useSession";
import { useKeyboard } from "../hooks/useKeyboard";
import { useSpeechRecognition } from "../speech/useSpeechRecognition";
import { scoreAttempt, gradeFor, type IdfMap } from "../scoring/score";
import { bestScoreFor, type StoredStats } from "../storage/stats";
import { DIFFICULTY_META } from "../difficulty";
import { Flashcard } from "./Flashcard";
import { ProgressBar } from "./ProgressBar";
import { Markdown } from "./Markdown";
import { AnswerInput } from "./AnswerInput";
import { ScorePanel } from "./ScorePanel";
import { SessionSummary } from "./SessionSummary";

interface QuizSessionProps {
  /** Already filtered + ordered by the shell; remounted (fresh key) on config change. */
  deck: Card[];
  topic: Topic;
  /** Shuffle the deck internally and on restart (order === "shuffle"). */
  shuffle: boolean;
  idf: IdfMap;
  stats: StoredStats;
  onComplete: (session: Session) => void;
  onRestart: () => void;
}

export function QuizSession({
  deck,
  topic,
  shuffle,
  idf,
  stats,
  onComplete,
  onRestart,
}: QuizSessionProps) {
  const session = useSession(deck, shuffle);
  const { state, card, progress } = session;
  const speech = useSpeechRecognition({ onFinal: session.appendAttempt });

  const startedAtRef = useRef(Date.now());
  const savedRef = useRef(false);

  // Persist exactly once when the deck is finished.
  useEffect(() => {
    if (state.done && !savedRef.current) {
      savedRef.current = true;
      onComplete({
        id: `${topic.slug}-${startedAtRef.current}`,
        topicSlug: topic.slug,
        startedAt: startedAtRef.current,
        shuffled: shuffle,
        results: state.results,
      });
    }
  }, [state.done, state.results, topic.slug, shuffle, onComplete]);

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

  // Keyboard shortcuts (ignored while typing in the answer box).
  useKeyboard(
    {
      " ": () => session.flip(),
      arrowright: () => handleNext(),
      n: () => handleNext(),
      h: () => {
        if (card?.hint && !state.hintShown && !scored) {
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

  if (state.done || !card) {
    return (
      <SessionSummary
        topic={topic}
        results={state.results}
        onRestart={onRestart}
        onExit={onRestart}
      />
    );
  }

  const priorBest = bestScoreFor(stats, card.id);
  const diff = card.difficulty ? DIFFICULTY_META[card.difficulty] : null;

  return (
    <div className="quiz__run">
      <div className="quiz__status">
        <ProgressBar current={progress.current} total={progress.total} />
        <div className="quiz__status-tags">
          {diff ? (
            <span
              className="quiz__diff"
              style={{ color: `var(${diff.cssVar})` }}
            >
              {diff.pip} {diff.label}
            </span>
          ) : null}
          {priorBest !== null ? (
            <span className="quiz__best" title="Your best score on this card">
              best {gradeFor(priorBest)}
            </span>
          ) : null}
        </div>
      </div>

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
