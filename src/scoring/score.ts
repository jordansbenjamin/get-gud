import type { Grade, ScoreResult } from "../types";
import { surfaceForms, tokenize } from "./normalize";

/**
 * Answer scoring: TF-IDF-weighted key-term recall blended with cosine
 * similarity. Fully client-side, no API. See normalize.ts for tokenization.
 */

const RECALL_WEIGHT = 0.7;
const COSINE_WEIGHT = 0.3;
const MAX_KEY_TERMS = 10;

/**
 * Grade thresholds, highest first. Deliberately encouraging: because scoring is
 * term-overlap, a correct paraphrase legitimately misses reference wording, so
 * bands are tuned so a solid conceptual answer lands a B rather than a C.
 */
const GRADE_BANDS: ReadonlyArray<{ min: number; grade: Grade }> = [
  { min: 0.8, grade: "S" },
  { min: 0.62, grade: "A" },
  { min: 0.45, grade: "B" },
  { min: 0.28, grade: "C" },
  { min: 0, grade: "D" },
];

export function gradeFor(score: number): Grade {
  for (const band of GRADE_BANDS) {
    if (score >= band.min) {
      return band.grade;
    }
  }
  return "D";
}

/** Inverse document frequency over a corpus of tokenized documents. */
export type IdfMap = Map<string, number>;

/**
 * Build an IDF map from every answer in the corpus. Rare terms score high,
 * ubiquitous terms score near zero — so key-term extraction favours the words
 * that actually distinguish one answer from another.
 */
export function buildIdf(documents: string[]): IdfMap {
  const total = documents.length || 1;
  const docFreq = new Map<string, number>();
  for (const doc of documents) {
    const seen = new Set(tokenize(doc));
    for (const token of seen) {
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }
  const idf: IdfMap = new Map();
  for (const [token, df] of docFreq) {
    // Smoothed IDF; +1 keeps common-term weight positive but small.
    idf.set(token, Math.log(total / (1 + df)) + 1);
  }
  return idf;
}

/** IDF weight for a token, defaulting to a mid weight for unseen terms. */
function weightOf(idf: IdfMap, token: string): number {
  const w = idf.get(token);
  return w === undefined ? 1 : Math.max(w, 0.1);
}

function termFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const token of tokens) {
    tf.set(token, (tf.get(token) ?? 0) + 1);
  }
  return tf;
}

/** Cosine similarity between two term-frequency vectors. */
function cosineSimilarity(
  a: Map<string, number>,
  b: Map<string, number>,
): number {
  let dot = 0;
  for (const [token, freq] of a) {
    const other = b.get(token);
    if (other !== undefined) {
      dot += freq * other;
    }
  }
  const magA = Math.sqrt([...a.values()].reduce((s, v) => s + v * v, 0));
  const magB = Math.sqrt([...b.values()].reduce((s, v) => s + v * v, 0));
  if (magA === 0 || magB === 0) {
    return 0;
  }
  return dot / (magA * magB);
}

/** The answer's top distinguishing terms, ranked by TF-IDF. */
function keyTerms(answerTokens: string[], idf: IdfMap): string[] {
  const tf = termFrequency(answerTokens);
  return [...tf.entries()]
    .map(([token, freq]) => ({ token, weight: freq * weightOf(idf, token) }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MAX_KEY_TERMS)
    .map((entry) => entry.token);
}

/**
 * Score an attempt against a reference answer.
 * @param attempt   the user's typed/dictated text
 * @param answer    the reference answer markdown
 * @param idf       corpus IDF from buildIdf()
 */
export function scoreAttempt(
  attempt: string,
  answer: string,
  idf: IdfMap,
): ScoreResult {
  const answerTokens = tokenize(answer);
  const attemptTokens = tokenize(attempt);
  const attemptSet = new Set(attemptTokens);
  const surfaces = surfaceForms(answer);

  const terms = keyTerms(answerTokens, idf);
  const matched: string[] = [];
  const missed: string[] = [];
  let matchedWeight = 0;
  let totalWeight = 0;

  for (const token of terms) {
    const weight = weightOf(idf, token);
    totalWeight += weight;
    const surface = surfaces.get(token) ?? token;
    if (attemptSet.has(token)) {
      matchedWeight += weight;
      matched.push(surface);
    } else {
      missed.push(surface);
    }
  }

  const recall = totalWeight > 0 ? matchedWeight / totalWeight : 0;
  const cosine = cosineSimilarity(
    termFrequency(answerTokens),
    termFrequency(attemptTokens),
  );

  // No attempt at all => zero, regardless of coincidental token overlap.
  const score = attemptTokens.length === 0
    ? 0
    : Math.min(1, RECALL_WEIGHT * recall + COSINE_WEIGHT * cosine);

  return {
    score,
    grade: gradeFor(score),
    matchedTerms: matched,
    missedTerms: missed,
  };
}
