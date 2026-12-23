import { PDFParse } from "pdf-parse";
import { prisma } from "@/lib/prisma";
import { sanitizeText } from "@/lib/rag/sanitize";
import { chunkText } from "@/lib/rag/chunk";
import { embedTexts } from "@/lib/rag/embeddings";
import { setChunkEmbedding } from "@/lib/rag/vectorStore";

async function extractText(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === "application/pdf") {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }
  return buffer.toString("utf-8");
}

/**
 * Runs the full pipeline for one document: extract -> sanitize -> chunk ->
 * (optionally) embed -> persist. Always leaves the Document row in a terminal
 * status (READY or FAILED) so the UI never shows an indefinite spinner.
 */
export async function processDocument(documentId: string, buffer: Buffer, mimeType: string) {
  await prisma.document.update({ where: { id: documentId }, data: { status: "PROCESSING" } });

  try {
    const document = await prisma.document.findUniqueOrThrow({ where: { id: documentId } });

    const rawText = await extractText(buffer, mimeType);
    const clean = sanitizeText(rawText);
    if (!clean) throw new Error("No extractable text was found in this file.");

    const chunks = chunkText(clean);
    if (chunks.length === 0) throw new Error("No extractable text was found in this file.");

    const createdChunks = await prisma.$transaction(
      chunks.map((chunk) =>
        prisma.chunk.create({
          data: {
            documentId,
            spaceId: document.spaceId,
            content: chunk.content,
            order: chunk.order,
            tokenCount: chunk.tokenCount,
          },
        })
      )
    );

    const embeddings = await embedTexts(chunks.map((c) => c.content));
    if (embeddings) {
      await Promise.all(createdChunks.map((chunk, i) => setChunkEmbedding(chunk.id, embeddings[i])));
    }

    await prisma.document.update({
      where: { id: documentId },
      data: { status: "READY", charCount: clean.length, chunkCount: chunks.length },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process this document.";
    await prisma.document.update({
      where: { id: documentId },
      data: { status: "FAILED", errorMessage: message.slice(0, 500) },
    });
    throw err;
  }
}
