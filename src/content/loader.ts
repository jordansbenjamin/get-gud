import type { Topic } from "../types";
import {
  isPackFormat,
  parsePackCards,
  parseTopicMarkdown,
} from "./parseMarkdown";
import { subjectFor } from "./subjects";

/**
 * Load every markdown deck under /content at build time.
 *
 * Two formats are supported:
 * - Simple decks (`## question` + `### Answer`) become one topic per file.
 * - Coach packs (mock-interview docs) are read as-is and their questions are
 *   regrouped into subject decks (all JavaScript questions merge, etc.).
 *
 * `import.meta.glob` with `?raw` inlines each file's text; `eager` makes it
 * synchronous — the content is tiny. Vite hot-reloads when a file is added.
 */
// Recursive so personal decks in content/personal/ (gitignored) load too.
const files = import.meta.glob("../../content/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** Derive a slug from a glob path: "../../content/react-hooks.md" -> "react-hooks". */
function slugFromPath(path: string): string {
  const filename = path.split("/").pop() ?? path;
  return filename.replace(/\.md$/i, "").toLowerCase();
}

/**
 * All topics, parsed and merged by slug, then sorted. Empty decks are dropped
 * so the picker never shows an unusable topic.
 */
export function loadTopics(): Topic[] {
  const topics = new Map<string, Topic>();

  const ensureTopic = (
    slug: string,
    name: string,
    description?: string,
  ): Topic => {
    const existing = topics.get(slug);
    if (existing) {
      return existing;
    }
    const created: Topic = {
      slug,
      name,
      cards: [],
      ...(description ? { description } : {}),
    };
    topics.set(slug, created);
    return created;
  };

  for (const [path, raw] of Object.entries(files)) {
    const fileSlug = slugFromPath(path);

    if (isPackFormat(raw)) {
      parsePackCards(raw).forEach((rawCard, index) => {
        const subject = subjectFor(fileSlug, rawCard.section);
        const topic = ensureTopic(
          subject.slug,
          subject.name,
          subject.description,
        );
        topic.cards.push({
          id: `${fileSlug}#${index}`,
          topicSlug: subject.slug,
          question: rawCard.question,
          answer: rawCard.answer,
          ...(rawCard.difficulty ? { difficulty: rawCard.difficulty } : {}),
        });
      });
      continue;
    }

    const parsed = parseTopicMarkdown(raw, fileSlug);
    const topic = ensureTopic(parsed.slug, parsed.name, parsed.description);
    for (const card of parsed.cards) {
      topic.cards.push({ ...card, topicSlug: parsed.slug });
    }
  }

  return [...topics.values()]
    .filter((topic) => topic.cards.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}
