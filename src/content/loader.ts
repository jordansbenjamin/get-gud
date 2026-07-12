import type { Topic } from "../types";
import { parseTopicMarkdown } from "./parseMarkdown";

/**
 * Load every markdown deck under /content at build time.
 *
 * `import.meta.glob` with `?raw` inlines each file's text as a string. `eager`
 * makes it synchronous — 130 Q&As of text is tiny, so there's no reason to
 * lazy-load and deal with loading states. Vite hot-reloads when a file is added.
 */
const files = import.meta.glob("../../content/*.md", {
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
 * All topics, parsed and sorted. Empty decks (no valid cards) are dropped so the
 * picker never shows an unusable topic.
 */
export function loadTopics(): Topic[] {
  return Object.entries(files)
    .map(([path, raw]) => parseTopicMarkdown(raw, slugFromPath(path)))
    .filter((topic) => topic.cards.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}
