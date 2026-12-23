import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { assertSpaceOwnership } from "@/lib/authz";
import { askQuestionSchema } from "@/lib/validations";
import { retrieveRelevantChunks } from "@/lib/rag/retrieve";
import { composeHeuristicAnswer } from "@/lib/rag/heuristicAnswer";
import { streamAnswer, chunksToCitations } from "@/lib/rag/streamAnswer";
import { getOpenAIClient } from "@/lib/ai/client";
import { CITATIONS_DELIMITER } from "@/lib/rag/streamProtocol";
import type { Citation, RetrievalMode } from "@/types/rag";
import type { Prisma } from "@prisma/client";

export async function POST(req: Request, { params }: { params: Promise<{ spaceId: string }> }) {
  const { spaceId } = await params;
  const session = await auth();
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = askQuestionSchema.safeParse({ ...body, spaceId });
  if (!parsed.success) {
    return new Response(parsed.error.issues[0]?.message ?? "Invalid input", { status: 400 });
  }

  try {
    await assertSpaceOwnership(spaceId, session.user.id);
  } catch {
    return new Response("Forbidden", { status: 403 });
  }

  const { question } = parsed.data;

  let conversation = parsed.data.conversationId
    ? await prisma.conversation.findUnique({ where: { id: parsed.data.conversationId } })
    : null;
  if (!conversation || conversation.spaceId !== spaceId) {
    conversation = await prisma.conversation.create({
      data: { spaceId, title: question.slice(0, 80) },
    });
  }
  const conversationId = conversation.id;

  await prisma.message.create({ data: { conversationId, role: "USER", content: question } });

  const { chunks, mode } = await retrieveRelevantChunks(spaceId, question);
  const client = getOpenAIClient();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullText = "";
      let citations: Citation[] = [];

      try {
        if (client) {
          for await (const token of streamAnswer(question, chunks)) {
            fullText += token;
            controller.enqueue(encoder.encode(token));
          }
          citations = chunksToCitations(chunks);
        } else {
          const result = composeHeuristicAnswer(question, chunks);
          fullText = result.answer;
          citations = result.citations;
          controller.enqueue(encoder.encode(fullText));
        }
      } catch (err) {
        console.error("[chat] answer generation failed:", (err as Error).message);
        if (!fullText) {
          fullText = "Sorry, something went wrong generating a response. Please try again.";
          controller.enqueue(encoder.encode(fullText));
        }
      }

      const trailer: { conversationId: string; mode: RetrievalMode; citations: Citation[] } = {
        conversationId,
        mode,
        citations,
      };
      controller.enqueue(encoder.encode(`${CITATIONS_DELIMITER}${JSON.stringify(trailer)}`));

      await prisma.message.create({
        data: {
          conversationId,
          role: "ASSISTANT",
          content: fullText,
          citations: citations as unknown as Prisma.InputJsonValue,
        },
      });

      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
