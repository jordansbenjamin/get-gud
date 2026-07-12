/**
 * Text normalization for answer scoring. All pure functions.
 *
 * The goal: turn free-form prose into a bag of comparable tokens so a typed or
 * dictated attempt can be matched against a reference answer, tolerant of
 * wording, plurals, and common abbreviations.
 */

/** Very common words that carry no topic signal. */
const STOPWORDS: ReadonlySet<string> = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "else", "of", "to", "in",
  "on", "at", "by", "for", "with", "as", "is", "are", "was", "were", "be",
  "been", "being", "it", "its", "this", "that", "these", "those", "you", "your",
  "we", "they", "them", "he", "she", "i", "me", "my", "our", "us", "so", "not",
  "no", "do", "does", "did", "can", "will", "would", "should", "could", "has",
  "have", "had", "which", "who", "what", "when", "where", "why", "how", "into",
  "from", "up", "out", "about", "than", "there", "their", "also", "just", "more",
  "some", "any", "all", "each", "one", "two", "other", "such", "only", "over",
  "after", "before", "same", "both", "because", "while", "here",
]);

/** Small tech-domain synonym map so equivalent terms collapse together. */
const SYNONYMS: Readonly<Record<string, string>> = {
  js: "javascript",
  ts: "typescript",
  fn: "function",
  func: "function",
  funcs: "function",
  args: "argument",
  arg: "argument",
  params: "parameter",
  param: "parameter",
  props: "property",
  prop: "property",
  vars: "variable",
  "var": "variable",
  async: "asynchronous",
  sync: "synchronous",
  dom: "dom",
  ui: "interface",
};

/** Light suffix stemmer — crude but good enough to unify plurals/tenses. */
function stem(word: string): string {
  if (word.length <= 4) {
    return word;
  }
  if (word.endsWith("ies")) {
    return `${word.slice(0, -3)}y`;
  }
  for (const suffix of ["ing", "edly", "ally", "ment"]) {
    if (word.length - suffix.length >= 3 && word.endsWith(suffix)) {
      return word.slice(0, -suffix.length);
    }
  }
  for (const suffix of ["ed", "es", "ly", "s"]) {
    if (word.length - suffix.length >= 3 && word.endsWith(suffix)) {
      return word.slice(0, -suffix.length);
    }
  }
  return word;
}

/**
 * Normalize a single raw word to its canonical token, or "" to drop it.
 * Keeps intra-word symbols like the `+` in `c++` by stripping only edges.
 */
export function normalizeWord(raw: string): string {
  const lowered = raw.toLowerCase().replace(/^[^a-z0-9+#]+|[^a-z0-9+#]+$/g, "");
  if (!lowered || STOPWORDS.has(lowered)) {
    return "";
  }
  const synonym = SYNONYMS[lowered];
  if (synonym) {
    return synonym;
  }
  const stemmed = stem(lowered);
  return STOPWORDS.has(stemmed) ? "" : stemmed;
}

/** Split text into raw word-ish chunks (before normalization). */
function rawWords(text: string): string[] {
  // Strip code fences/backticks noise but keep the code words themselves.
  const cleaned = text.replace(/`+/g, " ");
  return cleaned.split(/[\s.,;:!?()[\]{}"'/\\|<>=]+/).filter(Boolean);
}

/** Tokenize text into normalized tokens (stopwords/empties removed). */
export function tokenize(text: string): string[] {
  const tokens: string[] = [];
  for (const word of rawWords(text)) {
    const token = normalizeWord(word);
    if (token) {
      tokens.push(token);
    }
  }
  return tokens;
}

/**
 * Map each normalized token to a readable surface form (first occurrence),
 * so UI chips show "closures" rather than the stemmed "closure".
 */
export function surfaceForms(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const word of rawWords(text)) {
    const token = normalizeWord(word);
    if (token && !map.has(token)) {
      const surface = word.replace(/^[^a-zA-Z0-9+#]+|[^a-zA-Z0-9+#]+$/g, "");
      map.set(token, surface || word);
    }
  }
  return map;
}
