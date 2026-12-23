"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Plus, FileText } from "lucide-react";
import type { getSpacesForCurrentUser } from "@/actions/space.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CreateSpaceDialog } from "@/components/dashboard/create-space-dialog";

type Spaces = Awaited<ReturnType<typeof getSpacesForCurrentUser>>;

export function DashboardContent({ spaces }: { spaces: Spaces }) {
  const [creating, setCreating] = useState(false);

  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your spaces</h1>
          <p className="text-sm text-muted-foreground">Upload documents, then ask questions and get cited answers.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> New space
        </Button>
      </div>

      {spaces.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <p className="text-sm text-muted-foreground">No spaces yet.</p>
            <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> Create one
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((space) => (
            <Link key={space.id} href={`/spaces/${space.id}`}>
              <Card className="h-full transition-shadow hover:shadow-md">
                <CardHeader>
                  <CardTitle className="truncate">{space.name}</CardTitle>
                  {space.description && <CardDescription className="line-clamp-2">{space.description}</CardDescription>}
                </CardHeader>
                <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" /> {space._count.documents} document{space._count.documents === 1 ? "" : "s"}
                  </span>
                  <span>Updated {formatDistanceToNow(new Date(space.updatedAt), { addSuffix: true })}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <CreateSpaceDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
