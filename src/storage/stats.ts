import type { Session } from "../types";

/**
 * Persistent study stats in localStorage. Treated as an untrusted boundary:
 * every read is defensive and falls back to an empty default, so corrupt or
 * absent storage degrades to "no history yet" rather than crashing.
 */

const STORAGE_KEY = "getgud:stats:v1";
const MAX_SESSIONS = 50;

export interface CardStat {
  attempts: number;
  bestScore: number;
  lastSeen: number;
}

export interface StoredStats {
  sessions: Session[];
  perCard: Record<string, CardStat>;
}

function emptyStats(): StoredStats {
  return { sessions: [], perCard: {} };
}

/** Load stats, tolerating missing/corrupt/malformed storage. */
export function loadStats(): StoredStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyStats();
    }
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    return {
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      perCard:
        parsed.perCard && typeof parsed.perCard === "object"
          ? parsed.perCard
          : {},
    };
  } catch {
    return emptyStats();
  }
}

function persist(stats: StoredStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Storage full or unavailable — study still works, we just don't persist.
  }
}

/**
 * Record a finished session: append it (capped), and fold its per-card results
 * into the running best-score index. Returns a NEW stats object (no mutation).
 */
export function saveSession(prev: StoredStats, session: Session): StoredStats {
  const sessions = [...prev.sessions, session].slice(-MAX_SESSIONS);
  const perCard: Record<string, CardStat> = { ...prev.perCard };

  for (const result of session.results) {
    const existing = perCard[result.cardId];
    const bestScore = Math.max(
      existing?.bestScore ?? 0,
      result.score ?? 0,
    );
    perCard[result.cardId] = {
      attempts: (existing?.attempts ?? 0) + 1,
      bestScore,
      lastSeen: result.answeredAt,
    };
  }

  const next: StoredStats = { sessions, perCard };
  persist(next);
  return next;
}

/** Most recent time a topic was studied, or null if never. */
export function lastStudied(
  stats: StoredStats,
  topicSlug: string,
): number | null {
  let latest: number | null = null;
  for (const session of stats.sessions) {
    if (session.topicSlug === topicSlug) {
      latest = latest === null ? session.startedAt : Math.max(latest, session.startedAt);
    }
  }
  return latest;
}

/** Best recorded score (0..1) for a card, or null if never scored. */
export function bestScoreFor(
  stats: StoredStats,
  cardId: string,
): number | null {
  const stat = stats.perCard[cardId];
  return stat && stat.attempts > 0 ? stat.bestScore : null;
}
