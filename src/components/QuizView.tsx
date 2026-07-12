import { useMemo, useState } from "react";
import type { Difficulty, Session, Topic } from "../types";
import type { IdfMap } from "../scoring/score";
import type { StoredStats } from "../storage/stats";
import { DIFFICULTY_META, DIFFICULTY_ORDER, difficultyRank } from "../difficulty";
import { QuizSession } from "./QuizSession";
import "./QuizView.css";

type Order = "core" | "shuffle" | "listed";

interface QuizViewProps {
  topic: Topic;
  idf: IdfMap;
  stats: StoredStats;
  onComplete: (session: Session) => void;
  onExit: () => void;
}

const ORDER_LABELS: Record<Order, string> = {
  core: "Core-first",
  shuffle: "Shuffle",
  listed: "As listed",
};

type TierState = Record<Difficulty, boolean>;
const ALL_TIERS: TierState = { core: true, applied: true, stretch: true };

/**
 * Shell around a quiz run. Owns the difficulty filter + order controls and
 * computes the active deck; the actual run lives in <QuizSession>, remounted via
 * `key` whenever the config changes so each run starts clean on the new deck.
 */
export function QuizView({
  topic,
  idf,
  stats,
  onComplete,
  onExit,
}: QuizViewProps) {
  const [tiers, setTiers] = useState<TierState>(ALL_TIERS);
  const [order, setOrder] = useState<Order>("core");
  const [runId, setRunId] = useState(0);

  // Which tiers actually occur in this deck (so we only show relevant chips).
  const availableTiers = useMemo(
    () =>
      DIFFICULTY_ORDER.filter((d) =>
        topic.cards.some((card) => card.difficulty === d),
      ),
    [topic.cards],
  );
  const hasDifficulty = availableTiers.length > 0;

  const activeDeck = useMemo(() => {
    const filtered = topic.cards.filter(
      (card) => !card.difficulty || tiers[card.difficulty],
    );
    if (order === "core") {
      return [...filtered].sort(
        (a, b) => difficultyRank(a.difficulty) - difficultyRank(b.difficulty),
      );
    }
    return filtered;
  }, [topic.cards, tiers, order]);

  const toggleTier = (tier: Difficulty): void => {
    setTiers((prev) => {
      const next = { ...prev, [tier]: !prev[tier] };
      // Never let the user filter everything out into a dead end.
      if (availableTiers.every((t) => !next[t])) {
        return prev;
      }
      return next;
    });
  };

  const restart = (): void => setRunId((n) => n + 1);
  const configKey = `${order}|${tiers.core}${tiers.applied}${tiers.stretch}|${runId}`;

  return (
    <div className="quiz">
      <div className="quiz__topbar">
        <div className="quiz__topbar-left">
          <button
            type="button"
            className="quiz__back"
            onClick={onExit}
            aria-label="Back to topics"
          >
            ‹ Topics
          </button>
          <span className="quiz__topic">{topic.name}</span>
        </div>
        <button
          type="button"
          className="quiz__shuffle"
          onClick={restart}
          title="Restart this deck"
        >
          ↻ Restart
        </button>
      </div>

      <div className="quiz__controls">
        {hasDifficulty ? (
          <div className="quiz__control">
            <span className="quiz__control-label">Show</span>
            <div className="quiz__tiers">
              {availableTiers.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`diff-chip${tiers[tier] ? " is-on" : ""}`}
                  style={{ ["--chip" as string]: `var(${DIFFICULTY_META[tier].cssVar})` }}
                  onClick={() => toggleTier(tier)}
                  aria-pressed={tiers[tier]}
                >
                  {DIFFICULTY_META[tier].pip} {DIFFICULTY_META[tier].label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="quiz__control">
          <span className="quiz__control-label">Order</span>
          <div className="segmented" role="group" aria-label="Question order">
            {(Object.keys(ORDER_LABELS) as Order[])
              .filter((o) => o !== "core" || hasDifficulty)
              .map((o) => (
                <button
                  key={o}
                  type="button"
                  className={`segmented__btn${order === o ? " is-active" : ""}`}
                  onClick={() => setOrder(o)}
                  aria-pressed={order === o}
                >
                  {ORDER_LABELS[o]}
                </button>
              ))}
          </div>
        </div>
      </div>

      {activeDeck.length === 0 ? (
        <div className="quiz__empty">
          <p>No cards match this filter.</p>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => setTiers(ALL_TIERS)}
          >
            Show all
          </button>
        </div>
      ) : (
        <QuizSession
          key={configKey}
          deck={activeDeck}
          topic={topic}
          shuffle={order === "shuffle"}
          idf={idf}
          stats={stats}
          onComplete={onComplete}
          onRestart={restart}
        />
      )}
    </div>
  );
}
