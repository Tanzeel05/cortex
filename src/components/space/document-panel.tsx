"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Upload, Trash2, FileText, Loader2 } from "lucide-react";
import { uploadDocument, deleteDocument } from "@/actions/space.actions";
import { Button } from "@/components/ui/button";
import { DocumentStatusBadge } from "@/components/space/document-status-badge";
import type { Document } from "@prisma/client";

const ACCEPT = ".txt,.md,.pdf,text/plain,text/markdown,application/pdf";

export function DocumentPanel({ spaceId, documents }: { spaceId: string; documents: Document[] }) {
  const [isUploading, setIsUploading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.set("spaceId", spaceId);
        formData.set("file", file);
        const result = await uploadDocument(formData);
        if (result?.error) toast.error(`${file.name}: ${result.error}`);
      }
      router.refresh();
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleDelete(documentId: string) {
    startTransition(async () => {
      const result = await deleteDocument(documentId, spaceId);
      if (result?.error) toast.error(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex h-full w-80 shrink-0 flex-col border-r border-border">
      <div className="border-b border-border p-4">
        <h2 className="mb-3 text-sm font-semibold">Documents</h2>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <Button
          variant="outline"
          className="w-full"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {isUploading ? "Uploading..." : "Upload .txt, .md, or .pdf"}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-3">
        {documents.length === 0 ? (
          <p className="px-1 py-6 text-center text-sm text-muted-foreground">No documents yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {documents.map((doc) => (
              <div key={doc.id} className="group rounded-lg border border-border bg-card p-3">
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate text-sm font-medium" title={doc.filename}>
                      {doc.filename}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    disabled={isPending}
                    className="shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                    aria-label={`Delete ${doc.filename}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <DocumentStatusBadge status={doc.status} />
                  {doc.status === "READY" && (
                    <span className="text-xs text-muted-foreground">
                      {doc.charCount.toLocaleString()} chars · {doc.chunkCount} chunks
                    </span>
                  )}
                </div>
                {doc.status === "FAILED" && doc.errorMessage && (
                  <p className="mt-1.5 text-xs text-destructive">{doc.errorMessage}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
