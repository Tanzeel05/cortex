import { Loader2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { DocumentStatus } from "@prisma/client";

const CONFIG: Record<DocumentStatus, { label: string; variant: "secondary" | "success" | "destructive" | "outline"; icon: typeof Clock }> = {
  PENDING: { label: "Pending", variant: "outline", icon: Clock },
  PROCESSING: { label: "Processing", variant: "secondary", icon: Loader2 },
  READY: { label: "Ready", variant: "success", icon: CheckCircle2 },
  FAILED: { label: "Failed", variant: "destructive", icon: XCircle },
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const { label, variant, icon: Icon } = CONFIG[status];
  return (
    <Badge variant={variant} className="gap-1">
      <Icon className={`h-3 w-3 ${status === "PROCESSING" ? "animate-spin" : ""}`} /> {label}
    </Badge>
  );
}
