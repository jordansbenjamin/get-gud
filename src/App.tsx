import { useCallback, useMemo, useState } from "react";
import type { Session, Topic } from "./types";
import { loadTopics } from "./content/loader";
import { buildIdf } from "./scoring/score";
import { loadStats, saveSession } from "./storage/stats";
import { TopicPicker } from "./components/TopicPicker";
import { QuizView } from "./components/QuizView";
import { ThemeToggle } from "./components/ThemeToggle";
import { useTheme } from "./theme/useTheme";
import "./App.css";

type View = { name: "picker" } | { name: "quiz"; topic: Topic };

export function App() {
  // Topics are parsed from markdown at build time; memo keeps it to one pass.
  const topics = useMemo(() => loadTopics(), []);
  // IDF is built once across every answer in every deck, so key-term scoring
  // knows which words are rare (signal) vs ubiquitous (noise).
  const idf = useMemo(
    () => buildIdf(topics.flatMap((t) => t.cards.map((c) => c.answer))),
    [topics],
  );
  const [stats, setStats] = useState(() => loadStats());
  const [view, setView] = useState<View>({ name: "picker" });
  const { theme, toggleTheme } = useTheme();

  const handleComplete = useCallback((session: Session) => {
    setStats((prev) => saveSession(prev, session));
  }, []);

  return (
    <div className="app">
      <header className="app__header">
        <button
          type="button"
          className="app__brand"
          onClick={() => setView({ name: "picker" })}
          aria-label="Back to topics"
        >
          <span className="app__logo" aria-hidden="true">
            ▸
          </span>
          <h1 className="app__wordmark">
            Get <span className="app__wordmark-accent">Gud</span>
          </h1>
        </button>
        <div className="app__header-actions">
          <p className="app__tagline">Interview flashcards · press start</p>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      <main className="app__main">
        {view.name === "picker" ? (
          <TopicPicker
            topics={topics}
            stats={stats}
            onSelect={(topic) => setView({ name: "quiz", topic })}
          />
        ) : (
          <QuizView
            key={view.topic.slug}
            topic={view.topic}
            idf={idf}
            stats={stats}
            onComplete={handleComplete}
            onExit={() => setView({ name: "picker" })}
          />
        )}
      </main>

      <footer className="app__footer">
        <span>Local practice deck</span>
        <span className="app__footer-dot">·</span>
        <span>You vs. the questions</span>
      </footer>
    </div>
  );
}
