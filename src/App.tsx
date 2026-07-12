import { useMemo, useState } from "react";
import type { Topic } from "./types";
import { loadTopics } from "./content/loader";
import { TopicPicker } from "./components/TopicPicker";
import "./App.css";

type View = { name: "picker" } | { name: "quiz"; topic: Topic };

export function App() {
  // Topics are parsed from markdown at build time; memo keeps it to one pass.
  const topics = useMemo(() => loadTopics(), []);
  const [view, setView] = useState<View>({ name: "picker" });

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
        <p className="app__tagline">Interview flashcards · press start</p>
      </header>

      <main className="app__main">
        {view.name === "picker" ? (
          <TopicPicker
            topics={topics}
            onSelect={(topic) => setView({ name: "quiz", topic })}
          />
        ) : (
          <div className="app__placeholder">
            <p>
              <strong>{view.topic.name}</strong> — {view.topic.cards.length}{" "}
              cards ready. The quiz loop arrives in the next phase.
            </p>
          </div>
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
