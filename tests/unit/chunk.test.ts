import { describe, it, expect } from "vitest";
import { chunkText, estimateTokenCount } from "@/lib/rag/chunk";

describe("chunkText", () => {
  it("returns an empty array for empty or whitespace-only input", () => {
    expect(chunkText("")).toEqual([]);
    expect(chunkText("   \n\n  ")).toEqual([]);
  });

  it("returns a single chunk when text fits within the target size", () => {
    const text = "A short document about cats and dogs.";
    const chunks = chunkText(text, 1800, 250);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].content).toBe(text);
    expect(chunks[0].order).toBe(0);
  });

  it("splits long text into multiple overlapping chunks", () => {
    const paragraph = "The quick brown fox jumps over the lazy dog. ";
    const text = paragraph.repeat(200); // ~9400 chars
    const chunks = chunkText(text, 1800, 250);

    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c, i) => expect(c.order).toBe(i));

    // consecutive chunks should overlap: a slice near the end of one chunk
    // should reappear near the start of the next
    for (let i = 0; i < chunks.length - 1; i++) {
      const probe = chunks[i].content.slice(-20);
      expect(chunks[i + 1].content).toContain(probe);
    }
  });

  it("never splits in the middle of a word when a break point is available", () => {
    const words = Array.from({ length: 500 }, (_, i) => `word${i}`).join(" ");
    const chunks = chunkText(words, 1800, 250);
    for (const chunk of chunks) {
      expect(chunk.content.startsWith(" ")).toBe(false);
      expect(chunk.content.endsWith(" ")).toBe(false);
    }
  });

  it("makes forward progress even with pathological overlap settings", () => {
    const text = "x".repeat(5000);
    const chunks = chunkText(text, 100, 99);
    expect(chunks.length).toBeGreaterThan(0);
    expect(chunks.length).toBeLessThan(5000); // must terminate, not loop per-character
  });
});

describe("estimateTokenCount", () => {
  it("scales roughly with text length", () => {
    expect(estimateTokenCount("")).toBeGreaterThanOrEqual(1);
    expect(estimateTokenCount("a".repeat(400))).toBe(100);
  });
});
