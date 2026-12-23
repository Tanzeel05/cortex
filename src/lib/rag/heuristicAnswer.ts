import { extractSnippet } from "@/lib/rag/heuristicSearch";
import type { RetrievedChunk, Citation } from "@/types/rag";

/**
 * Non-AI answer path: extractive, not generative. Surfaces the most relevant
 * snippets verbatim with citations, rather than fabricating prose — a
 * deliberately honest fallback instead of a worse imitation of the AI path.
 */
export function composeHeuristicAnswer(
  question: string,
  chunks: RetrievedChunk[]
): { answer: string; citations: Citation[] } {
  if (chunks.length === 0) {
    return {
      answer:
        "I couldn't find anything relevant to that in your documents yet. Try uploading a document, or rephrase your question.",
      citations: [],
    };
  }

  const top = chunks.slice(0, 3);
  const citations: Citation[] = top.map((c) => ({
    documentId: c.documentId,
    filename: c.filename,
    chunkOrder: c.order,
    snippet: extractSnippet(c.content, question),
  }));

  const lines = citations.map((c, i) => `[${i + 1}] ${c.snippet}`);
  return {
    answer: `Based on your documents:\n\n${lines.join("\n\n")}`,
    citations,
  };
}
