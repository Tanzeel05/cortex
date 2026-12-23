import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user.id;
}

/**
 * Every retrieval query and mutation must go through this. RAG apps that skip
 * per-tenant filtering risk one user's question surfacing another user's
 * private document content — this is the single choke point that prevents it.
 */
export async function assertSpaceOwnership(spaceId: string, userId: string) {
  const space = await prisma.space.findUnique({ where: { id: spaceId } });
  if (!space || space.userId !== userId) {
    throw new Error("Space not found or access denied.");
  }
  return space;
}
