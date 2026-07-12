/**
 * Shared domain types for Get Gud.
 * Kept in one small file so every module reads from the same contract.
 */

/** Fighting-game style rank for an answer attempt. */
export type Grade = "S" | "A" | "B" | "C" | "D";

/**
 * Question difficulty, derived from the source packs' pips and doubling as the
 * core-to-niche axis: core (🟢) → applied (🟡) → stretch (🔵).
 */
export type Difficulty = "core" | "applied" | "stretch";

/** A single flashcard: one question, its reference answer, and an optional hint. */
export interface Card {
  /** Stable id `${topicSlug}#${index}` — used as a localStorage key later. */
  id: string;
  topicSlug: string;
  /** Markdown; may contain code fences. */
  question: string;
  /** Markdown; may contain code fences. */
  answer: string;
  hint?: string;
  /** From the source pip; absent for decks that don't tag difficulty. */
  difficulty?: Difficulty;
}

/** A deck of cards parsed from a single markdown file. */
export interface Topic {
  slug: string;
  name: string;
  description?: string;
  cards: Card[];
}

/** Result of comparing a user's attempt to a reference answer (Phase 4). */
export interface ScoreResult {
  /** 0..1 accuracy. */
  score: number;
  grade: Grade;
  /** Key answer terms the attempt covered. */
  matchedTerms: string[];
  /** Key answer terms the attempt missed. */
  missedTerms: string[];
}

/** One card's outcome within a session. */
export interface CardResult {
  cardId: string;
  /** The user's text; "" if they just flipped without attempting. */
  attempt: string;
  /** null = self-graded flip (no scored attempt). */
  score: number | null;
  grade: Grade | null;
  usedHint: boolean;
  answeredAt: number;
}

/** A study run over one topic. */
export interface Session {
  id: string;
  topicSlug: string;
  startedAt: number;
  shuffled: boolean;
  results: CardResult[];
}
