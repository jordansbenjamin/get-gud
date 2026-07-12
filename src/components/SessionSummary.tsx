import type { CardResult, Grade, Topic } from "../types";
import "./SessionSummary.css";

interface SessionSummaryProps {
  topic: Topic;
  results: CardResult[];
  onRestart: () => void;
  onExit: () => void;
}

const GRADE_ORDER: Grade[] = ["S", "A", "B", "C", "D"];

export function SessionSummary({
  topic,
  results,
  onRestart,
  onExit,
}: SessionSummaryProps) {
  const scored = results.filter(
    (r): r is CardResult & { score: number; grade: Grade } =>
      r.score !== null && r.grade !== null,
  );

  const gradeCounts = GRADE_ORDER.reduce<Record<Grade, number>>(
    (acc, grade) => {
      acc[grade] = scored.filter((r) => r.grade === grade).length;
      return acc;
    },
    { S: 0, A: 0, B: 0, C: 0, D: 0 },
  );

  const avg =
    scored.length > 0
      ? Math.round(
          (scored.reduce((sum, r) => sum + r.score, 0) / scored.length) * 100,
        )
      : null;

  const questionOf = (cardId: string): string =>
    topic.cards.find((c) => c.id === cardId)?.question ?? "Unknown card";

  const weakest = [...scored].sort((a, b) => a.score - b.score).slice(0, 3);

  return (
    <div className="summary">
      <span className="summary__badge">Deck cleared</span>
      <h2 className="summary__title">{topic.name}</h2>
      <p className="summary__sub">
        {scored.length} scored · {results.length - scored.length} revealed ·{" "}
        {results.length} total
        {avg !== null ? ` · ${avg}% avg` : ""}
      </p>

      {scored.length > 0 ? (
        <div className="summary__grades">
          {GRADE_ORDER.map((grade) => (
            <div
              key={grade}
              className={`summary__grade summary__grade--${grade.toLowerCase()}`}
            >
              <span className="summary__grade-letter">{grade}</span>
              <span className="summary__grade-count">{gradeCounts[grade]}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="summary__empty">
          You flipped through without scoring. Try answering next round to earn
          a rank.
        </p>
      )}

      {weakest.length > 0 ? (
        <div className="summary__weak">
          <span className="summary__weak-label">Worth another look</span>
          <ul className="summary__weak-list">
            {weakest.map((r) => (
              <li key={r.cardId} className="summary__weak-item">
                <span
                  className={`summary__weak-grade summary__weak-grade--${r.grade.toLowerCase()}`}
                >
                  {r.grade}
                </span>
                <span className="summary__weak-q">{questionOf(r.cardId)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="summary__actions">
        <button type="button" className="btn btn--primary" onClick={onRestart}>
          Shuffle &amp; restart ▸
        </button>
        <button type="button" className="btn btn--ghost" onClick={onExit}>
          Pick another deck
        </button>
      </div>
    </div>
  );
}
