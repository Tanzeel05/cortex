"use client";

import { useEffect, useRef, useState } from "react";
import { History, Send, Sparkles, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";
import { getConversationMessages } from "@/actions/chat.actions";
import { CITATIONS_DELIMITER } from "@/lib/rag/streamProtocol";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MessageBubble } from "@/components/space/message-bubble";
import { CitationDialog } from "@/components/space/citation-dialog";
import type { ChatMessage, Citation, RetrievalMode } from "@/types/rag";

type ConversationSummary = { id: string; title: string; createdAt: Date };

export function ChatPanel({
  spaceId,
  hasReadyDocuments,
  initialConversations,
}: {
  spaceId: string;
  hasReadyDocuments: boolean;
  initialConversations: ConversationSummary[];
}) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastMode, setLastMode] = useState<RetrievalMode | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function loadConversation(id: string) {
    const rows = await getConversationMessages(id, spaceId);
    if (!rows) {
      toast.error("Couldn't load that conversation.");
      return;
    }
    setConversationId(id);
    setMessages(
      rows.map((r) => ({
        id: r.id,
        role: r.role,
        content: r.content,
        citations: (r.citations as Citation[] | null) ?? null,
      }))
    );
  }

  function startNewConversation() {
    setConversationId(null);
    setMessages([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || isStreaming) return;

    setInput("");
    const userMessage: ChatMessage = { id: `local-${Date.now()}`, role: "USER", content: question };
    const assistantMessage: ChatMessage = { id: `local-${Date.now()}-a`, role: "ASSISTANT", content: "", streaming: true };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setIsStreaming(true);

    try {
      const res = await fetch(`/api/spaces/${spaceId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, question }),
      });

      if (!res.ok || !res.body) {
        throw new Error(await res.text().catch(() => "Request failed"));
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (value) buffer += decoder.decode(value, { stream: true });

        const delimIdx = buffer.indexOf(CITATIONS_DELIMITER);
        const visibleText = delimIdx !== -1 ? buffer.slice(0, delimIdx) : buffer;

        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMessage.id ? { ...m, content: visibleText, streaming: !done } : m))
        );

        if (done) {
          if (delimIdx !== -1) {
            try {
              const trailer = JSON.parse(buffer.slice(delimIdx + CITATIONS_DELIMITER.length)) as {
                conversationId: string;
                mode: RetrievalMode;
                citations: Citation[];
              };
              setConversationId(trailer.conversationId);
              setLastMode(trailer.mode);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMessage.id ? { ...m, citations: trailer.citations, streaming: false } : m
                )
              );
            } catch {
              // trailer failed to parse; the visible answer is already shown, so this is non-fatal
            }
          }
          break;
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong generating a response.");
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id ? { ...m, content: "Sorry, something went wrong.", streaming: false } : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <div className="flex h-full flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Sparkles className="h-4 w-4 text-primary" /> Ask your documents
          {lastMode && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-normal text-secondary-foreground">
              {lastMode === "vector" ? "semantic search" : "keyword search"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={startNewConversation}>
            <MessageSquarePlus className="h-4 w-4" /> New
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <History className="h-4 w-4" /> History
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Past conversations</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {initialConversations.length === 0 ? (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">No conversations yet</div>
              ) : (
                initialConversations.map((c) => (
                  <DropdownMenuItem key={c.id} onClick={() => loadConversation(c.id)}>
                    <span className="truncate">{c.title}</span>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Sparkles className="h-6 w-6 text-primary" />
            <p>Ask a question about the documents in this space.</p>
            {!hasReadyDocuments && <p className="text-xs">Upload a document first to get grounded answers.</p>}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} onOpenCitation={setActiveCitation} />
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-border p-4">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about your documents..."
          disabled={isStreaming}
        />
        <Button type="submit" size="icon" disabled={isStreaming || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>

      <CitationDialog citation={activeCitation} onClose={() => setActiveCitation(null)} />
    </div>
  );
}
