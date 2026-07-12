import "./App.css";

export function App() {
  return (
    <div className="app">
      <header className="app__header">
        <div className="app__brand">
          <span className="app__logo" aria-hidden="true">
            ▸
          </span>
          <h1 className="app__wordmark">
            Get <span className="app__wordmark-accent">Gud</span>
          </h1>
        </div>
        <p className="app__tagline">Interview flashcards · press start</p>
      </header>

      <main className="app__main">
        <div className="app__placeholder">
          <p>Scaffold ready. Topics and cards land in the next phase.</p>
        </div>
      </main>

      <footer className="app__footer">
        <span>Local practice deck</span>
        <span className="app__footer-dot">·</span>
        <span>You vs. the questions</span>
      </footer>
    </div>
  );
}
