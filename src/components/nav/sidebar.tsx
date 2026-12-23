"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Plus, BrainCircuit, FolderClosed } from "lucide-react";
import { cn } from "@/lib/utils";
import type { getSpacesForCurrentUser } from "@/actions/space.actions";
import { CreateSpaceDialog } from "@/components/dashboard/create-space-dialog";

type Spaces = Awaited<ReturnType<typeof getSpacesForCurrentUser>>;

export function Sidebar({ spaces }: { spaces: Spaces }) {
  const pathname = usePathname();
  const [creating, setCreating] = useState(false);

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4 font-semibold">
        <BrainCircuit className="h-5 w-5 text-primary" /> Cortex
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin p-3">
        <Link
          href="/dashboard"
          className={cn(
            "mb-3 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors hover:bg-secondary",
            pathname === "/dashboard" && "bg-secondary"
          )}
        >
          <LayoutDashboard className="h-4 w-4" /> Dashboard
        </Link>

        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Spaces</span>
          <button onClick={() => setCreating(true)} className="text-muted-foreground hover:text-foreground" aria-label="New space">
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-0.5">
          {spaces.map((space) => {
            const href = `/spaces/${space.id}`;
            return (
              <Link
                key={space.id}
                href={href}
                className={cn(
                  "flex items-center gap-2 truncate rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-secondary",
                  pathname === href && "bg-secondary font-medium"
                )}
              >
                <FolderClosed className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{space.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <CreateSpaceDialog open={creating} onOpenChange={setCreating} />
    </aside>
  );
}
