# Get Gud ▸

A local, arcade-themed flashcard app for drilling frontend-interview questions.
Flip cards, ask for a hint, type **or dictate** an answer, and get a
fighting-game rank (S/A/B/C/D) scoring how close you were.

Runs entirely in your browser — no backend, no accounts, no deploy. Your study
history lives in `localStorage`.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>). That's it.

Other scripts:

```bash
npm test        # run the scoring unit tests
npm run build   # type-check + production build (not needed for local use)
```

## Add your own decks

Each **topic is one markdown file** in the [`content/`](./content) folder. Drop a
new `.md` file in there and it shows up automatically (Vite hot-reloads). The
format is deliberately forgiving:

```markdown
---
topic: React
description: Hooks, rendering, and state
---

## What is the useEffect dependency array for?

Optional extra context here — code fences are fine.

### Hint
Think about when the effect should re-run.

### Answer
The dependency array tells React which values the effect depends on...
```

Rules:

- **`## ` heading** starts a new card — the heading text is the question.
  Leading `Q:` / `Q1.` / `1)` numbering is stripped automatically.
- **`### Hint`** and **`### Answer`** mark those sections (case-insensitive;
  `Hint:` and `**Answer**` variants also work). Anything between the question
  heading and the first `###` becomes extra question context.
- **Frontmatter** (`--- ... ---`) sets the `topic` name and optional
  `description`. Both are optional — the topic name falls back to the filename.
- A card **without an Answer** is skipped (with a console warning), so one typo
  never breaks a whole deck of 130 questions.

Suggested files to create: `javascript.md` (included as a sample),
`typescript.md`, `react.md`, `frontend.md`, `backend.md`, `debugging.md`.

## Features

- **Flip cards** — question on the front, answer on the back, with a 3D flip.
- **Hints** — reveal a nudge before you commit to an answer.
- **Type or dictate** — the mic button uses your browser's speech recognition
  (**Chrome only**; the button is disabled with a tooltip elsewhere). Dictated
  text drops into the same box you can type in, so you can fix any mistakes.
- **Accuracy score** — a client-side algorithm (TF-IDF key-term recall blended
  with cosine similarity) grades your answer S–D and shows which key terms you
  covered vs. missed.
- **Session summary & history** — grade distribution, your weakest cards, and
  per-deck "last studied" times, all saved locally.
- **Keyboard shortcuts** — `space` flip, `H` hint, `M` mic, `N`/`→` next.

## How scoring works (short version)

Your answer and the reference answer are both reduced to normalized tokens
(lowercased, de-pluralized, common tech synonyms merged). The app knows which
words are *rare* across all your decks (high signal, e.g. "closure") vs.
*common* (low signal, e.g. "function"), and rewards you for hitting the rare,
important terms. It's approximate on purpose — treat the rank as a nudge, and
the "missed terms" list as your revision checklist.

## Tech

Vite · React 18 · TypeScript (strict) · hand-rolled CSS with design tokens ·
Web Speech API · Vitest. No UI framework, no backend.
