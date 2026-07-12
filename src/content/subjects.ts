/**
 * Maps coach-pack questions to study subjects.
 *
 * The Mock Interview packs are organized by subject sections (JavaScript Core,
 * CSS, React, ...), so their questions route by section header. The themed
 * packs (TypeScript, Debugging, ...) are each a single subject, so every
 * question in them routes by the pack itself. Subjects with the same slug merge
 * across files, so all JavaScript questions land in one deck.
 */

export interface Subject {
  slug: string;
  name: string;
  description?: string;
}

const SUBJECTS = {
  javascript: {
    slug: "javascript",
    name: "JavaScript",
    description: "Core language questions",
  },
  "browser-web": {
    slug: "browser-web",
    name: "Browser & Web",
    description: "How the browser and web platform work",
  },
  css: { slug: "css", name: "CSS", description: "Layout, styling, the cascade" },
  react: {
    slug: "react",
    name: "React",
    description: "Hooks, rendering, component patterns",
  },
  performance: {
    slug: "performance",
    name: "Performance",
    description: "Speed, loading, optimisation",
  },
  accessibility: {
    slug: "accessibility",
    name: "Accessibility",
    description: "Inclusive, a11y-friendly UI",
  },
  backend: {
    slug: "backend",
    name: "Backend",
    description: "Node, APIs, and data",
  },
  testing: {
    slug: "testing",
    name: "Testing",
    description: "Unit, integration, and E2E",
  },
  architecture: {
    slug: "architecture",
    name: "Architecture & Depth",
    description: "Design decisions and follow-up depth",
  },
  typescript: {
    slug: "typescript",
    name: "TypeScript",
    description: "Types, generics, and safety",
  },
  debugging: {
    slug: "debugging",
    name: "Debugging",
    description: "Systematic diagnosis out loud",
  },
  "feature-implementation": {
    slug: "feature-implementation",
    name: "Feature Implementation",
    description: "Walk me through building X",
  },
  "problem-solving": {
    slug: "problem-solving",
    name: "Problem Solving",
    description: "Ambiguity, being stuck, changing scope",
  },
  reasoning: {
    slug: "reasoning",
    name: "Reasoning & Tool Choice",
    description: "Why X, what would you use, tradeoffs",
  },
  resume: {
    slug: "resume",
    name: "Resume & Projects",
    description: "Deep dives on your own work",
  },
} satisfies Record<string, Subject>;

/** Route a Mock-pack question to a subject via its section heading. */
function subjectFromSection(section: string): Subject {
  const s = section.toLowerCase();
  if (/javascript/.test(s)) return SUBJECTS.javascript;
  if (/browser|web fundamental/.test(s)) return SUBJECTS["browser-web"];
  if (/\bcss\b/.test(s)) return SUBJECTS.css;
  if (/react/.test(s)) return SUBJECTS.react;
  if (/performance/.test(s)) return SUBJECTS.performance;
  if (/accessib/.test(s)) return SUBJECTS.accessibility;
  if (/backend/.test(s)) return SUBJECTS.backend;
  if (/testing/.test(s)) return SUBJECTS.testing;
  if (/architecture/.test(s)) return SUBJECTS.architecture;
  if (/resum|résum/.test(s)) return SUBJECTS.resume;
  return SUBJECTS.javascript;
}

/**
 * Determine the subject for a pack question, given the source file slug and the
 * question's current section heading.
 */
export function subjectFor(fileSlug: string, section: string): Subject {
  // Normalize away separators so filename matching survives renames
  // (mock_pack_a / mock-pack-a both match "mockpack").
  const f = fileSlug.toLowerCase().replace(/[-_\s]/g, "");
  if (f.includes("mockpack")) {
    return subjectFromSection(section);
  }
  if (f.includes("debugging")) return SUBJECTS.debugging;
  if (f.includes("resume")) return SUBJECTS.resume;
  if (f.includes("typescript")) return SUBJECTS.typescript;
  if (f.includes("reasoning")) return SUBJECTS.reasoning;
  if (f.includes("midlevel") || f.includes("architecture")) {
    return SUBJECTS.architecture;
  }
  if (f.includes("featureimplementation")) {
    return SUBJECTS["feature-implementation"];
  }
  if (f.includes("workingthroughproblems")) {
    return SUBJECTS["problem-solving"];
  }
  return subjectFromSection(section);
}
