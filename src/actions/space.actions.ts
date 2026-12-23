"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUserId, assertSpaceOwnership } from "@/lib/authz";
import { createSpaceSchema, ALLOWED_MIME_TYPES, MAX_UPLOAD_BYTES } from "@/lib/validations";
import { processDocument } from "@/lib/rag/ingest";

export async function getSpacesForCurrentUser() {
  const userId = await requireUserId();
  return prisma.space.findMany({
    where: { userId },
    include: { _count: { select: { documents: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getSpaceData(spaceId: string) {
  const userId = await requireUserId();
  const space = await prisma.space.findUnique({ where: { id: spaceId } });
  if (!space || space.userId !== userId) return null;

  const documents = await prisma.document.findMany({
    where: { spaceId },
    orderBy: { createdAt: "desc" },
  });
  const conversations = await prisma.conversation.findMany({
    where: { spaceId },
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, createdAt: true },
  });

  return { space, documents, conversations };
}

export async function createSpace(input: unknown) {
  const parsed = createSpaceSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const userId = await requireUserId();
  const space = await prisma.space.create({
    data: { name: parsed.data.name, description: parsed.data.description, userId },
  });

  revalidatePath("/dashboard");
  return { space };
}

export async function deleteSpace(spaceId: string) {
  const userId = await requireUserId();
  await assertSpaceOwnership(spaceId, userId);
  await prisma.space.delete({ where: { id: spaceId } });
  revalidatePath("/dashboard");
}

export async function uploadDocument(formData: FormData) {
  const userId = await requireUserId();
  const spaceId = String(formData.get("spaceId") ?? "");
  await assertSpaceOwnership(spaceId, userId);

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "No file provided." };

  if (!ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])) {
    return { error: "Only .txt, .md, and .pdf files are supported." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: "File is too large (10 MB max)." };
  }
  if (file.size === 0) {
    return { error: "That file is empty." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const document = await prisma.document.create({
    data: { spaceId, filename: file.name, mimeType: file.type, status: "PENDING" },
  });

  try {
    await processDocument(document.id, buffer, file.type);
  } catch (err) {
    console.error("[upload] ingestion failed:", (err as Error).message);
    // processDocument already recorded the FAILED status + error message.
  }

  revalidatePath(`/spaces/${spaceId}`);
  return { documentId: document.id };
}

export async function deleteDocument(documentId: string, spaceId: string) {
  const userId = await requireUserId();
  await assertSpaceOwnership(spaceId, userId);

  const document = await prisma.document.findUnique({ where: { id: documentId } });
  if (!document || document.spaceId !== spaceId) return { error: "Document not found." };

  await prisma.document.delete({ where: { id: documentId } });
  revalidatePath(`/spaces/${spaceId}`);
  return {};
}
