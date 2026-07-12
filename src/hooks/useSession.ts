import { useMemo, useReducer } from "react";
import type { Card, CardResult, Grade } from "../types";

/**
 * The quiz state machine. One reducer owns every transition so that compound
 * changes (e.g. "next" resets the flip AND the hint AND advances the index)
 * happen atomically in one place. Later phases add scored attempts by extending
 * the `attempt`/`score` fields and the `submit` action.
 */

export interface SessionState {
  deck: Card[];
  index: number;
  /** true = showing the answer side of the card. */
  flipped: boolean;
  hintShown: boolean;
  /** Current typed/dictated attempt (Phase 4); "" until then. */
  attempt: string;
  score: number | null;
  grade: Grade | null;
  results: CardResult[];
  done: boolean;
}

type Action =
  | { type: "flip" }
  | { type: "reveal" }
  | { type: "showHint" }
  | { type: "setAttempt"; value: string }
  | { type: "appendAttempt"; value: string }
  | { type: "scored"; score: number; grade: Grade }
  | { type: "next"; now: number }
  | { type: "restart"; deck: Card[] };

/** Join dictated text onto the existing attempt with sensible spacing. */
function joinAttempt(existing: string, addition: string): string {
  const trimmed = addition.trim();
  if (!trimmed) {
    return existing;
  }
  if (!existing || /\s$/.test(existing)) {
    return existing + trimmed;
  }
  return `${existing} ${trimmed}`;
}

/** Pure Fisher-Yates shuffle returning a new array (never mutates input). */
function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = copy[i];
    const b = copy[j];
    if (a !== undefined && b !== undefined) {
      copy[i] = b;
      copy[j] = a;
    }
  }
  return copy;
}

function freshCardState(): Pick<
  SessionState,
  "flipped" | "hintShown" | "attempt" | "score" | "grade"
> {
  return {
    flipped: false,
    hintShown: false,
    attempt: "",
    score: null,
    grade: null,
  };
}

function recordCurrent(state: SessionState, now: number): CardResult {
  const card = state.deck[state.index];
  return {
    cardId: card ? card.id : "unknown",
    attempt: state.attempt,
    score: state.score,
    grade: state.grade,
    usedHint: state.hintShown,
    answeredAt: now,
  };
}

function reducer(state: SessionState, action: Action): SessionState {
  switch (action.type) {
    case "flip":
      return { ...state, flipped: !state.flipped };

    case "reveal":
      return { ...state, flipped: true };

    case "showHint":
      return { ...state, hintShown: true };

    case "setAttempt":
      return { ...state, attempt: action.value };

    case "appendAttempt":
      return { ...state, attempt: joinAttempt(state.attempt, action.value) };

    case "scored":
      return {
        ...state,
        score: action.score,
        grade: action.grade,
        flipped: true,
      };

    case "next": {
      const results = [...state.results, recordCurrent(state, action.now)];
      const nextIndex = state.index + 1;
      if (nextIndex >= state.deck.length) {
        return { ...state, results, done: true };
      }
      return { ...state, ...freshCardState(), index: nextIndex, results };
    }

    case "restart":
      return createInitialState(action.deck);

    default:
      return state;
  }
}

function createInitialState(deck: Card[]): SessionState {
  return {
    deck,
    index: 0,
    results: [],
    done: false,
    ...freshCardState(),
  };
}

export interface UseSessionResult {
  state: SessionState;
  card: Card | undefined;
  progress: { current: number; total: number };
  flip: () => void;
  reveal: () => void;
  showHint: () => void;
  setAttempt: (value: string) => void;
  appendAttempt: (value: string) => void;
  markScored: (score: number, grade: Grade) => void;
  next: () => void;
  restart: (shuffled: boolean) => void;
}

/** Create a quiz session over a topic's cards, optionally shuffled. */
export function useSession(cards: Card[], shuffled: boolean): UseSessionResult {
  const initialDeck = useMemo(
    () => (shuffled ? shuffle(cards) : [...cards]),
    // Only re-derive when the source cards change, not on every shuffle toggle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards],
  );
  const [state, dispatch] = useReducer(
    reducer,
    initialDeck,
    createInitialState,
  );

  return {
    state,
    card: state.deck[state.index],
    progress: { current: state.index + 1, total: state.deck.length },
    flip: () => dispatch({ type: "flip" }),
    reveal: () => dispatch({ type: "reveal" }),
    showHint: () => dispatch({ type: "showHint" }),
    setAttempt: (value: string) => dispatch({ type: "setAttempt", value }),
    appendAttempt: (value: string) =>
      dispatch({ type: "appendAttempt", value }),
    markScored: (score: number, grade: Grade) =>
      dispatch({ type: "scored", score, grade }),
    next: () => dispatch({ type: "next", now: Date.now() }),
    restart: (reshuffle: boolean) =>
      dispatch({
        type: "restart",
        deck: reshuffle ? shuffle(cards) : [...cards],
      }),
  };
}
