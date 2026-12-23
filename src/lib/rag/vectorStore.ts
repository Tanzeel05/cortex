import { prisma } from "@/lib/prisma";
import { EMBEDDING_DIMENSIONS } from "@/lib/ai/client";

/**
 * pgvector has no native driver support in Prisma, so embeddings are written
 * and queried with raw SQL. This turns a validated float array into a safe
 * `'[0.1,0.2,...]'::vector` SQL literal — safe because every element is
 * checked to be a finite number before interpolation, never user-controlled text.
 */
function toVectorLiteral(embedding: number[]): string {
  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Expected a ${EMBEDDING_DIMENSIONS}-dimensional embedding, got ${embedding.length}`);
  }
  const values = embedding.map((n) => {
    if (typeof n !== "number" || !Number.isFinite(n)) {
      throw new Error("Embedding contains a non-finite value");
    }
    return n;
  });
  return `[${values.join(",")}]`;
}

export async function setChunkEmbedding(chunkId: string, embedding: number[]) {
  const literal = toVectorLiteral(embedding);
  await prisma.$executeRaw`UPDATE "Chunk" SET embedding = ${literal}::vector WHERE id = ${chunkId}`;
}

export async function spaceHasEmbeddings(spaceId: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ exists: boolean }[]>`
    SELECT EXISTS(
      SELECT 1 FROM "Chunk" WHERE "spaceId" = ${spaceId} AND embedding IS NOT NULL
    ) as "exists"
  `;
  return rows[0]?.exists ?? false;
}

export interface VectorMatch {
  id: string;
  documentId: string;
  filename: string;
  order: number;
  content: string;
  similarity: number;
}

export async function vectorSimilaritySearch(
  spaceId: string,
  queryEmbedding: number[],
  k = 5
): Promise<VectorMatch[]> {
  const literal = toVectorLiteral(queryEmbedding);
  return prisma.$queryRaw<VectorMatch[]>`
    SELECT c.id, c."documentId" as "documentId", c."order" as "order", c.content, d.filename,
           1 - (c.embedding <=> ${literal}::vector) AS similarity
    FROM "Chunk" c
    JOIN "Document" d ON d.id = c."documentId"
    WHERE c."spaceId" = ${spaceId} AND c.embedding IS NOT NULL
    ORDER BY c.embedding <=> ${literal}::vector
    LIMIT ${k}
  `;
}
