import type { Card, Topic } from "../types";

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
