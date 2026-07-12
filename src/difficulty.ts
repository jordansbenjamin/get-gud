import type { Difficulty } from "./types";

/**
 * UI metadata for difficulty tiers. `order` drives core-to-niche sorting;
 * `cssVar` reuses existing palette tokens (green/gold/blue) to match the pips.
 */
export interface DifficultyMeta {
  label: string;
  pip: string;
  order: number;
  cssVar: string;
}

export const DIFFICULTY_ORDER: Difficulty[] = ["core", "applied", "stretch"];

export const DIFFICULTY_META: Record<Difficulty, DifficultyMeta> = {
  core: { label: "Core", pip: "🟢", order: 0, cssVar: "--mint" },
  applied: { label: "Applied", pip: "🟡", order: 1, cssVar: "--gold" },
  stretch: { label: "Stretch", pip: "🔵", order: 2, cssVar: "--sky" },
};

/** Sort rank for a card's difficulty; unrated cards sort after rated ones. */
export function difficultyRank(difficulty: Difficulty | undefined): number {
  return difficulty ? DIFFICULTY_META[difficulty].order : DIFFICULTY_ORDER.length;
}
