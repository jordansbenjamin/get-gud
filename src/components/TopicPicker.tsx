import { useMemo, useState } from "react";
import type { Difficulty, Topic } from "../types";
import { DIFFICULTY_META, DIFFICULTY_ORDER } from "../difficulty";
import { lastStudied, type StoredStats } from "../storage/stats";
import "./TopicPicker.css";

type SortMode = "az" | "core" | "size" | "priority";

interface TopicPickerProps {
  topics: Topic[];
  stats: StoredStats;
  onSelect: (topic: Topic) => void;
}

const SORT_LABELS: Record<SortMode, string> = {
  az: "A–Z",
  core: "Core-first",
  size: "Most questions",
  priority: "By importance",
};

// Manual priority ranking for this interview, per the Round 1 call: Max said
// round 2 is "mostly front-end, some backend architecture if you've worked
// with it," concept-understanding style (not LeetCode). Front-end + the
// process/judgment subjects he cares about (per the pack notes and his own
// description of how he works) rank highest; resume sits low since deep
// resume dives are Round 3 (CEO chat) territory, not this round. Unlisted
// subjects sort to the end.
const IMPORTANCE_ORDER = [
  "javascript",
  "react",
  "debugging",
  "reasoning",
  "problem-solving",
  "feature-implementation",
  "css",
  "browser-web",
  "performance",
  "accessibility",
  "architecture",
  "typescript",
  "backend",
  "resume",
  "testing",
];

function importanceRank(topic: Topic): number {
  const idx = IMPORTANCE_ORDER.indexOf(topic.slug);
  return idx === -1 ? IMPORTANCE_ORDER.length : idx;
}

/** Count a deck's cards per difficulty tier. */
function difficultyCounts(topic: Topic): Record<Difficulty, number> {
  const counts: Record<Difficulty, number> = { core: 0, applied: 0, stretch: 0 };
  for (const card of topic.cards) {
    if (card.difficulty) {
      counts[card.difficulty] += 1;
    }
  }
  return counts;
}

/** Share of a deck's cards that are core (0..1); drives "Core-first" sorting. */
function coreShare(topic: Topic): number {
  const counts = difficultyCounts(topic);
  const rated = counts.core + counts.applied + counts.stretch;
  return rated > 0 ? counts.core / rated : 0;
}

function sortTopics(topics: Topic[], mode: SortMode): Topic[] {
  const copy = [...topics];
  if (mode === "size") {
    return copy.sort((a, b) => b.cards.length - a.cards.length);
  }
  if (mode === "core") {
    return copy.sort(
      (a, b) => coreShare(b) - coreShare(a) || b.cards.length - a.cards.length,
    );
  }
  if (mode === "priority") {
    return copy.sort(
      (a, b) =>
        importanceRank(a) - importanceRank(b) || a.name.localeCompare(b.name),
    );
  }
  return copy.sort((a, b) => a.name.localeCompare(b.name));
}

/** Human-friendly relative time, e.g. "2h ago", "3d ago". */
function relativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) {
    return "just now";
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function DifficultyMeter({ topic }: { topic: Topic }) {
  const counts = difficultyCounts(topic);
  const total = DIFFICULTY_ORDER.reduce((sum, d) => sum + counts[d], 0);
  if (total === 0) {
    return null;
  }
  return (
    <span className="topic-card__meter" aria-hidden="true">
      <span className="topic-card__bar">
        {DIFFICULTY_ORDER.map((d) =>
          counts[d] > 0 ? (
            <span
              key={d}
              className="topic-card__bar-seg"
              style={{
                width: `${(counts[d] / total) * 100}%`,
                background: `var(${DIFFICULTY_META[d].cssVar})`,
              }}
            />
          ) : null,
        )}
      </span>
      <span className="topic-card__counts">
        {DIFFICULTY_ORDER.filter((d) => counts[d] > 0).map((d) => (
          <span key={d} className="topic-card__count-pip">
            {DIFFICULTY_META[d].pip} {counts[d]}
          </span>
        ))}
      </span>
    </span>
  );
}

export function TopicPicker({ topics, stats, onSelect }: TopicPickerProps) {
  const [sort, setSort] = useState<SortMode>("az");
  const sorted = useMemo(() => sortTopics(topics, sort), [topics, sort]);

  if (topics.length === 0) {
    return (
      <div className="picker__empty">
        <p className="picker__empty-title">No decks found.</p>
        <p className="picker__empty-hint">
          Drop a markdown file into <code>/content</code> and it'll appear here.
        </p>
      </div>
    );
  }

  const totalCards = topics.reduce((sum, topic) => sum + topic.cards.length, 0);

  return (
    <section className="picker">
      <div className="picker__intro">
        <h2 className="picker__heading">Choose your deck</h2>
        <p className="picker__sub">
          {topics.length} {topics.length === 1 ? "topic" : "topics"} ·{" "}
          {totalCards} questions loaded
        </p>
      </div>

      <div className="picker__controls">
        <span className="picker__controls-label">Sort</span>
        <div className="segmented" role="group" aria-label="Sort topics">
          {(Object.keys(SORT_LABELS) as SortMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`segmented__btn${sort === mode ? " is-active" : ""}`}
              onClick={() => setSort(mode)}
              aria-pressed={sort === mode}
            >
              {SORT_LABELS[mode]}
            </button>
          ))}
        </div>
      </div>

      <ul className="picker__grid">
        {sorted.map((topic) => {
          const studied = lastStudied(stats, topic.slug);
          return (
            <li key={topic.slug}>
              <button
                type="button"
                className="topic-card"
                onClick={() => onSelect(topic)}
              >
                <span className="topic-card__count">{topic.cards.length}</span>
                <span className="topic-card__name">{topic.name}</span>
                {topic.description ? (
                  <span className="topic-card__desc">{topic.description}</span>
                ) : null}
                <DifficultyMeter topic={topic} />
                <span className="topic-card__foot">
                  <span className="topic-card__start">Start ▸</span>
                  {studied !== null ? (
                    <span className="topic-card__studied">
                      {relativeTime(studied)}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
