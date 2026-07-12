import type { Topic } from "../types";
import { lastStudied, type StoredStats } from "../storage/stats";
import "./TopicPicker.css";

interface TopicPickerProps {
  topics: Topic[];
  stats: StoredStats;
  onSelect: (topic: Topic) => void;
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

export function TopicPicker({ topics, stats, onSelect }: TopicPickerProps) {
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

      <ul className="picker__grid">
        {topics.map((topic) => {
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
