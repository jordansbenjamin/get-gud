import type { ScoreResult } from "../types";
import "./ScorePanel.css";

interface ScorePanelProps {
  result: ScoreResult;
}

const GRADE_BLURB: Record<ScoreResult["grade"], string> = {
  S: "Flawless — you nailed the key ideas.",
  A: "Strong answer. Minor gaps at most.",
  B: "Solid, but a few key points slipped.",
  C: "On the right track — tighten it up.",
  D: "Rough. Review the answer and retry.",
};

export function ScorePanel({ result }: ScorePanelProps) {
  const percent = Math.round(result.score * 100);

  return (
    <div className="score">
      <div className="score__head">
        <div
          className={`score__stamp score__stamp--${result.grade.toLowerCase()}`}
          aria-hidden="true"
        >
          {result.grade}
        </div>
        <div className="score__meta">
          <span className="score__percent">{percent}% match</span>
          <span className="score__blurb">{GRADE_BLURB[result.grade]}</span>
        </div>
      </div>

      {result.matchedTerms.length > 0 ? (
        <div className="score__terms">
          <span className="score__terms-label">You covered</span>
          <ul className="score__chips">
            {result.matchedTerms.map((term) => (
              <li key={`m-${term}`} className="chip chip--matched">
                {term}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.missedTerms.length > 0 ? (
        <div className="score__terms">
          <span className="score__terms-label">You missed</span>
          <ul className="score__chips">
            {result.missedTerms.map((term) => (
              <li key={`x-${term}`} className="chip chip--missed">
                {term}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
