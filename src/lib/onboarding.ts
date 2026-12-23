import { prisma } from "@/lib/prisma";
import { processDocument } from "@/lib/rag/ingest";

const WELCOME_MARKDOWN = `# Welcome to Cortex

Cortex is an AI-native document intelligence workspace. Upload text, Markdown, or PDF files into a Space, then ask questions in plain English: Cortex retrieves the most relevant passages from your documents and answers with inline citations back to the source.

## How retrieval works

When you ask a question, Cortex searches your uploaded documents in one of two ways:

- Semantic search using vector embeddings (OpenAI text-embedding-3-small), when an API key is configured.
- Lexical search (TF-IDF keyword ranking), used automatically as a fallback, with no API key required.

## Try it now

Ask: "What is Cortex and how does retrieval work?" This very document is already indexed, so you should get an answer with a citation pointing right back here.

## Tips

- Upload multiple related documents into one Space to ask questions that span all of them.
- Every answer shows which document and passage it came from. Click a citation to see the exact excerpt.
- Each Space is private to your account; documents are never shared across Spaces or accounts.
`;

/** Gives a brand-new account something to query immediately instead of an empty state. */
export async function createGettingStartedSpace(userId: string) {
  const space = await prisma.space.create({
    data: {
      name: "Getting Started",
      description: "A short tour of Cortex, already indexed and ready to query.",
      userId,
    },
  });

  const document = await prisma.document.create({
    data: {
      spaceId: space.id,
      filename: "welcome.md",
      mimeType: "text/markdown",
      status: "PENDING",
    },
  });

  await processDocument(document.id, Buffer.from(WELCOME_MARKDOWN, "utf-8"), "text/markdown");

  return space;
}
