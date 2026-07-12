import { describe, expect, it } from "vitest";
import { buildIdf, gradeFor, scoreAttempt } from "./score";

// A small corpus mirroring the sample deck, so IDF behaves realistically.
const CORPUS = [
  "A closure is a function bundled with its lexical environment, keeping access to outer variables after the function returns.",
  "The event loop lets single-threaded JavaScript run asynchronous callbacks without blocking the call stack.",
  "Strict equality compares value and type without coercion, while loose equality coerces types first.",
  "let and const are block scoped whereas var is function scoped and hoisted.",
];
const idf = buildIdf(CORPUS);

const CLOSURE_ANSWER = CORPUS[0] as string;

describe("gradeFor", () => {
  it("maps scores to the expected rank bands", () => {
    expect(gradeFor(0.9)).toBe("S");
    expect(gradeFor(0.7)).toBe("A");
    expect(gradeFor(0.5)).toBe("B");
    expect(gradeFor(0.35)).toBe("C");
    expect(gradeFor(0.1)).toBe("D");
  });
});

describe("buildIdf", () => {
  it("gives ubiquitous terms less weight than rare ones", () => {
    // "function" appears in multiple docs; "lexical" in one.
    const fnWeight = idf.get("function") ?? 0;
    const lexicalWeight = idf.get("lexical") ?? 0;
    expect(lexicalWeight).toBeGreaterThan(fnWeight);
  });
});

describe("scoreAttempt", () => {
  it("scores a near-perfect answer highly (A or S)", () => {
    const result = scoreAttempt(CLOSURE_ANSWER, CLOSURE_ANSWER, idf);
    expect(result.score).toBeGreaterThanOrEqual(0.7);
    expect(["A", "S"]).toContain(result.grade);
    expect(result.missedTerms).toHaveLength(0);
  });

  it("gives a solid-but-partial answer a middle grade", () => {
    const attempt =
      "A closure is a function that remembers variables from its outer scope.";
    const result = scoreAttempt(attempt, CLOSURE_ANSWER, idf);
    expect(result.score).toBeGreaterThan(0.3);
    expect(result.score).toBeLessThan(0.95);
    expect(result.matchedTerms.length).toBeGreaterThan(0);
  });

  it("scores unrelated gibberish as D", () => {
    const result = scoreAttempt(
      "banana purple staircase yesterday",
      CLOSURE_ANSWER,
      idf,
    );
    expect(result.grade).toBe("D");
    expect(result.matchedTerms).toHaveLength(0);
  });

  it("scores an empty attempt as zero", () => {
    const result = scoreAttempt("", CLOSURE_ANSWER, idf);
    expect(result.score).toBe(0);
    expect(result.grade).toBe("D");
  });

  it("matches on stems but reports readable surface forms", () => {
    // "closures" (plural) should match the stem of "closure".
    const result = scoreAttempt(
      "closures capture lexical environment and variables",
      CLOSURE_ANSWER,
      idf,
    );
    const allTerms = [...result.matchedTerms, ...result.missedTerms];
    // Surface form comes from the answer text ("closure", not the stem).
    expect(allTerms.some((t) => t.toLowerCase().startsWith("closure"))).toBe(
      true,
    );
    expect(result.matchedTerms).toContain(
      result.matchedTerms.find((t) => t.toLowerCase().includes("lexical")),
    );
  });
});
