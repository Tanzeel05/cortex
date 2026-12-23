"use client";

import { BrainCircuit, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage, Citation } from "@/types/rag";

export function MessageBubble({
  message,
  onOpenCitation,
}: {
  message: ChatMessage;
  onOpenCitation: (citation: Citation) => void;
}) {
  const isUser = message.role === "USER";

  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      {!isUser && (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <BrainCircuit className="h-4 w-4" />
        </div>
      )}
      <div className={cn("flex max-w-[75%] flex-col gap-2", isUser && "items-end")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
            isUser ? "bg-primary text-primary-foreground" : "bg-muted"
          )}
        >
          {message.content}
          {message.streaming && message.content === "" && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>

        {message.citations && message.citations.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.citations.map((citation, i) => (
              <button
                key={`${citation.documentId}-${citation.chunkOrder}`}
                onClick={() => onOpenCitation(citation)}
                className="rounded-full border border-border bg-background px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                [{i + 1}] {citation.filename}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
