"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId, assertSpaceOwnership } from "@/lib/authz";

export async function getConversationMessages(conversationId: string, spaceId: string) {
  const userId = await requireUserId();
  await assertSpaceOwnership(spaceId, userId);

  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conversation || conversation.spaceId !== spaceId) return null;

  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
}
