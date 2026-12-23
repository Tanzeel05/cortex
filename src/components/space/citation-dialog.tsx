"use client";

import { FileText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Citation } from "@/types/rag";

export function CitationDialog({ citation, onClose }: { citation: Citation | null; onClose: () => void }) {
  return (
    <Dialog open={!!citation} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {citation && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" /> {citation.filename}
              </DialogTitle>
            </DialogHeader>
            <p className="whitespace-pre-wrap rounded-lg bg-muted p-4 text-sm leading-relaxed">{citation.snippet}</p>
            <p className="mt-2 text-xs text-muted-foreground">Passage #{citation.chunkOrder + 1}</p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
