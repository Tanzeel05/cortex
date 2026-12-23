import { prisma } from "@/lib/prisma";
import { embedQuery } from "@/lib/rag/embeddings";
import { spaceHasEmbeddings, vectorSimilaritySearch } from "@/lib/rag/vectorStore";
import { scoreChunks } from "@/lib/rag/heuristicSearch";
import type { RetrievedChunk, RetrievalMode } from "@/types/rag";

/**
 * Scoped strictly to `spaceId` at every step — this is the tenant-isolation
 * boundary for retrieval. Tries vector search first (when embeddings exist
 * and an API key is configured), and transparently falls back to lexical
 * TF-IDF search otherwise, including if the embedding call itself fails.
 */
export async function retrieveRelevantChunks(
  spaceId: string,
  question: string,
  k = 5
): Promise<{ chunks: RetrievedChunk[]; mode: RetrievalMode }> {
  const hasEmbeddings = await spaceHasEmbeddings(spaceId);

  if (hasEmbeddings) {
    const queryEmbedding = await embedQuery(question);
    if (queryEmbedding) {
      const matches = await vectorSimilaritySearch(spaceId, queryEmbedding, k);
      return {
        mode: "vector",
        chunks: matches.map((m) => ({
          id: m.id,
          documentId: m.documentId,
          filename: m.filename,
          order: m.order,
          content: m.content,
          score: m.similarity,
        })),
      };
    }
  }

  const allChunks = await prisma.chunk.findMany({
    where: { spaceId },
    select: { id: true, content: true, order: true, documentId: true, document: { select: { filename: true } } },
  });

  const scored = scoreChunks(question, allChunks);
  const scoreById = new Map(scored.map((s) => [s.id, s.score]));
  const topIds = new Set(scored.slice(0, k).map((s) => s.id));

  const chunks = allChunks
    .filter((c) => topIds.has(c.id))
    .map((c) => ({
      id: c.id,
      documentId: c.documentId,
      filename: c.document.filename,
      order: c.order,
      content: c.content,
      score: scoreById.get(c.id) ?? 0,
    }))
    .sort((a, b) => b.score - a.score);

  return { chunks, mode: "lexical" };
}
