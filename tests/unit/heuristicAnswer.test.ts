import { describe, it, expect } from "vitest";
import { composeHeuristicAnswer } from "@/lib/rag/heuristicAnswer";
import type { RetrievedChunk } from "@/types/rag";

function makeChunk(overrides: Partial<RetrievedChunk>): RetrievedChunk {
  return {
    id: "chunk_1",
    documentId: "doc_1",
    filename: "notes.txt",
    order: 0,
    content: "Some content about the topic at hand.",
    score: 1,
    ...overrides,
  };
}

describe("composeHeuristicAnswer", () => {
  it("returns a 'nothing found' message when there are no chunks", () => {
    const result = composeHeuristicAnswer("what is this?", []);
    expect(result.citations).toEqual([]);
    expect(result.answer.toLowerCase()).toContain("couldn't find");
  });

  it("builds numbered citations from up to the top 3 chunks", () => {
    const chunks = [
      makeChunk({ id: "a", filename: "a.txt", order: 0 }),
      makeChunk({ id: "b", filename: "b.txt", order: 1 }),
      makeChunk({ id: "c", filename: "c.txt", order: 2 }),
      makeChunk({ id: "d", filename: "d.txt", order: 3 }),
    ];
    const result = composeHeuristicAnswer("topic", chunks);

    expect(result.citations).toHaveLength(3);
    expect(result.citations.map((c) => c.filename)).toEqual(["a.txt", "b.txt", "c.txt"]);
    expect(result.answer).toContain("[1]");
    expect(result.answer).toContain("[2]");
    expect(result.answer).toContain("[3]");
    expect(result.answer).not.toContain("[4]");
  });

  it("includes a document-grounded snippet for each citation", () => {
    const chunks = [makeChunk({ content: "The invoice is due on the fifteenth of each month." })];
    const result = composeHeuristicAnswer("when is the invoice due", chunks);
    expect(result.citations[0].snippet).toContain("invoice is due");
  });
});
