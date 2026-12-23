import { describe, it, expect } from "vitest";
import { scoreChunks, extractSnippet } from "@/lib/rag/heuristicSearch";

const CORPUS = [
  { id: "cats", content: "Cats are small carnivorous mammals. Cats enjoy sleeping and chasing mice." },
  { id: "dogs", content: "Dogs are loyal companions often used for herding and guarding property." },
  { id: "space", content: "The solar system contains eight planets orbiting the sun." },
];

describe("scoreChunks", () => {
  it("ranks the most relevant chunk first", () => {
    const results = scoreChunks("tell me about cats", CORPUS);
    expect(results[0].id).toBe("cats");
  });

  it("returns an empty array for an empty query", () => {
    expect(scoreChunks("", CORPUS)).toEqual([]);
  });

  it("returns an empty array when there are no chunks", () => {
    expect(scoreChunks("cats", [])).toEqual([]);
  });

  it("excludes chunks with zero relevance", () => {
    const results = scoreChunks("planets orbiting", CORPUS);
    expect(results.map((r) => r.id)).not.toContain("dogs");
    expect(results.map((r) => r.id)).not.toContain("cats");
  });

  it("is case-insensitive", () => {
    const lower = scoreChunks("cats", CORPUS);
    const upper = scoreChunks("CATS", CORPUS);
    expect(upper.map((r) => r.id)).toEqual(lower.map((r) => r.id));
  });
});

describe("extractSnippet", () => {
  it("centers the snippet around the first matching query term", () => {
    const content = "x".repeat(300) + " the target phrase appears here " + "y".repeat(300);
    const snippet = extractSnippet(content, "target phrase", 80);
    expect(snippet).toContain("target phrase");
    expect(snippet.length).toBeLessThan(content.length);
  });

  it("falls back to the start of the content when there is no match", () => {
    const content = "completely unrelated content ".repeat(20);
    const snippet = extractSnippet(content, "nonexistent query term", 50);
    expect(content.startsWith(snippet.replace("...", ""))).toBe(true);
  });

  it("returns short content unchanged", () => {
    const content = "short text";
    expect(extractSnippet(content, "short", 280)).toBe(content);
  });
});
