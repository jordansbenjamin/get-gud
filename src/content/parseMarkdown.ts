import type { Card, Difficulty, Topic } from "../types";

/**
 * Tolerant parser for one topic markdown file.
 *
 * Format (all deliberately forgiving — see README):
 *   ---
 *   topic: JavaScript
 *   description: Core language questions
 *   ---
 *   ## What is a closure?        <- `## ` heading starts a new card (the question)
 *   ...context extends question...
 *   ### Hint                     <- optional; `Hint:` / `**Hint**` variants tolerated
 *   ...
 *   ### Answer                   <- required; a card without one is skipped + warned
 *   ...
 *
 * Never throws on malformed content — one bad card must not kill a 130-card import.
 */

interface Frontmatter {
  topic?: string;
  description?: string;
}

/** Split leading `--- ... ---` frontmatter from the body. */
function splitFrontmatter(raw: string): { meta: Frontmatter; body: string } {
  const normalized = raw.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) {
    return { meta: {}, body: normalized };
  }

  const meta: Frontmatter = {};
  const frontmatterBody = match[1] ?? "";
  for (const line of frontmatterBody.split("\n")) {
    const kv = line.match(/^([A-Za-z_-]+)\s*:\s*(.*)$/);
    if (!kv || kv[1] === undefined) {
      continue;
    }
    const key = kv[1].toLowerCase();
    const value = (kv[2] ?? "").trim();
    if (key === "topic") {
      meta.topic = value;
    } else if (key === "description") {
      meta.description = value;
    }
  }

  return { meta, body: normalized.slice(match[0].length) };
}

/** Normalize a `### ` subsection title: strip bold, lowercase, drop trailing colon. */
function sectionKind(headingText: string): "hint" | "answer" | "other" {
  const cleaned = headingText
    .replace(/\*\*/g, "")
    .replace(/:$/, "")
    .trim()
    .toLowerCase();
  if (cleaned === "hint" || cleaned === "hints") {
    return "hint";
  }
  if (cleaned === "answer" || cleaned === "answers") {
    return "answer";
  }
  return "other";
}

/** Strip leading `Q:`, `Q1.`, `1)`, `1.` style prefixes from a question heading. */
function cleanQuestion(heading: string): string {
  return heading.replace(/^\s*(?:q\s*)?\d*\s*[.):]\s*/i, "").trim();
}

/** Parse the lines of a single card block (already split on `## `). */
function parseCardBlock(
  headingText: string,
  lines: string[],
  topicSlug: string,
  index: number,
): Card | null {
  const questionParts: string[] = [cleanQuestion(headingText)];
  const hintParts: string[] = [];
  const answerParts: string[] = [];
  let bucket: "question" | "hint" | "answer" = "question";

  for (const line of lines) {
    const subheading = line.match(/^###\s+(.*)$/);
    if (subheading) {
      const kind = sectionKind(subheading[1] ?? "");
      if (kind === "hint") {
        bucket = "hint";
        continue;
      }
      if (kind === "answer") {
        bucket = "answer";
        continue;
      }
      // Unknown subheading (e.g. "### Example"): keep it as content in the
      // current bucket so richer answers survive intact.
    }

    if (bucket === "question") {
      questionParts.push(line);
    } else if (bucket === "hint") {
      hintParts.push(line);
    } else {
      answerParts.push(line);
    }
  }

  const question = questionParts.join("\n").trim();
  const answer = answerParts.join("\n").trim();
  const hint = hintParts.join("\n").trim();

  if (!answer) {
    console.warn(
      `[get-gud] Skipping card without an Answer: "${question.slice(0, 60)}" in topic "${topicSlug}"`,
    );
    return null;
  }

  return {
    id: `${topicSlug}#${index}`,
    topicSlug,
    question,
    answer,
    ...(hint ? { hint } : {}),
  };
}

/** Convert a file slug into a readable fallback topic name ("react-hooks" -> "React Hooks"). */
function humanizeSlug(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Parse one markdown file into a Topic.
 * @param raw       the file's raw text
 * @param fileSlug  slug derived from the filename (e.g. "javascript")
 */
export function parseTopicMarkdown(raw: string, fileSlug: string): Topic {
  const { meta, body } = splitFrontmatter(raw);
  const slug = fileSlug.toLowerCase();
  const name = meta.topic?.trim() || humanizeSlug(slug);

  const lines = body.split("\n");
  const cards: Card[] = [];
  let currentHeading: string | null = null;
  let currentLines: string[] = [];
  let cardIndex = 0;

  const flush = (): void => {
    if (currentHeading === null) {
      return;
    }
    const card = parseCardBlock(currentHeading, currentLines, slug, cardIndex);
    cardIndex += 1;
    if (card) {
      cards.push(card);
    }
  };

  for (const line of lines) {
    // `## ` starts a new card, but `### ` (subsection) must not.
    const cardHeading = line.match(/^##(?!#)\s+(.*)$/);
    if (cardHeading) {
      flush();
      currentHeading = cardHeading[1] ?? "";
      currentLines = [];
    } else if (currentHeading !== null) {
      currentLines.push(line);
    }
  }
  flush();

  return {
    slug,
    name,
    ...(meta.description ? { description: meta.description } : {}),
    cards,
  };
}

/* ------------------------------------------------------------------ *
 * Coach-pack format (the "Pensure" mock interview docs)
 *
 *   ## Section 1 — JavaScript Core     <- section (routes to a subject)
 *   ### Q1. What is a closure? 🟢       <- question (difficulty emoji stripped)
 *   **Model answer — what Jordan says:**
 *   "..."                              <- the answer
 *   **What to listen for (coach):**
 *   - ...                              <- appended to the answer as notes
 *
 * These files are read as-is (never modified); the loader groups the extracted
 * cards into subject decks. See subjects.ts.
 * ------------------------------------------------------------------ */

/** A question extracted from a pack, tagged with its section for routing. */
export interface RawPackCard {
  section: string;
  question: string;
  answer: string;
  difficulty?: Difficulty;
}

const MODEL_ANSWER_RE = /\*\*Model answer[^\n]*?\*\*/i;
const LISTEN_FOR_RE = /\*\*What to listen for[^\n]*?\*\*/i;
// Difficulty pips that trail question headings.
const DIFFICULTY_RE = /[\s\u{1F534}\u{1F535}\u{1F7E0}\u{1F7E1}\u{1F7E2}]+$/u;

/** True if this file uses the coach-pack format rather than the simple format. */
export function isPackFormat(raw: string): boolean {
  return MODEL_ANSWER_RE.test(raw);
}

function cleanPackQuestion(heading: string): string {
  return heading
    .replace(/^Q\d+\s*[.)]\s*/i, "")
    .replace(DIFFICULTY_RE, "")
    .trim();
}

/** Read the difficulty pip from a question heading (🟢 core / 🟡 applied / 🔵 stretch). */
function detectDifficulty(heading: string): Difficulty | undefined {
  if (/\u{1F7E2}/u.test(heading)) return "core"; // 🟢
  if (/\u{1F7E1}/u.test(heading)) return "applied"; // 🟡
  if (/\u{1F535}/u.test(heading)) return "stretch"; // 🔵
  return undefined;
}

function stripWrappingQuotes(text: string): string {
  return text.replace(/^\s*["“”]/, "").replace(/["“”]\s*$/, "").trim();
}

/** Split a question block into model answer + listen-for notes. */
function buildPackAnswer(block: string): string | null {
  const modelMatch = block.match(MODEL_ANSWER_RE);
  if (!modelMatch) {
    return null;
  }
  const afterModel = block.slice(
    (modelMatch.index ?? 0) + modelMatch[0].length,
  );
  const listenMatch = afterModel.match(LISTEN_FOR_RE);
  const modelText = listenMatch
    ? afterModel.slice(0, listenMatch.index)
    : afterModel;
  const listenText = listenMatch
    ? afterModel.slice((listenMatch.index ?? 0) + listenMatch[0].length)
    : "";

  const model = stripWrappingQuotes(modelText.trim());
  const listen = listenText.trim();
  if (!model && !listen) {
    return null;
  }
  return listen ? `${model}\n\n**What to listen for:**\n\n${listen}` : model;
}

/** Extract every question from a coach-pack file (source file untouched). */
export function parsePackCards(raw: string): RawPackCard[] {
  const { body } = splitFrontmatter(raw);
  const lines = body.split("\n");
  const cards: RawPackCard[] = [];

  let section = "";
  let heading: string | null = null;
  let buffer: string[] = [];

  const flush = (): void => {
    if (heading !== null) {
      const answer = buildPackAnswer(buffer.join("\n"));
      if (answer) {
        const difficulty = detectDifficulty(heading);
        cards.push({
          section,
          question: cleanPackQuestion(heading),
          answer,
          ...(difficulty ? { difficulty } : {}),
        });
      }
    }
    heading = null;
    buffer = [];
  };

  for (const line of lines) {
    const question = line.match(/^###\s+(.*)$/);
    if (question) {
      flush();
      heading = question[1] ?? "";
      continue;
    }
    const sectionHeading = line.match(/^##\s+(.*)$/);
    if (sectionHeading) {
      flush();
      section = (sectionHeading[1] ?? "").trim();
      continue;
    }
    if (/^#\s+/.test(line)) {
      // H1 (# PART / # Title): a boundary that resets section context.
      flush();
      section = "";
      continue;
    }
    if (heading !== null) {
      buffer.push(line);
    }
  }
  flush();

  return cards;
}
