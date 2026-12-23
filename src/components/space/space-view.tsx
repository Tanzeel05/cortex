"use client";

import { DocumentPanel } from "@/components/space/document-panel";
import { ChatPanel } from "@/components/space/chat-panel";
import type { Document, Space } from "@prisma/client";

export function SpaceView({
  space,
  documents,
  conversations,
}: {
  space: Space;
  documents: Document[];
  conversations: { id: string; title: string; createdAt: Date }[];
}) {
  const hasReadyDocuments = documents.some((d) => d.status === "READY");

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-6 py-4">
        <h1 className="text-lg font-semibold">{space.name}</h1>
        {space.description && <p className="text-sm text-muted-foreground">{space.description}</p>}
      </div>
      <div className="flex flex-1 overflow-hidden">
        <DocumentPanel spaceId={space.id} documents={documents} />
        <ChatPanel spaceId={space.id} hasReadyDocuments={hasReadyDocuments} initialConversations={conversations} />
      </div>
    </div>
  );
}
