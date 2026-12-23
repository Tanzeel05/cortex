import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getSpacesForCurrentUser } from "@/actions/space.actions";
import { Sidebar } from "@/components/nav/sidebar";
import { Topbar } from "@/components/nav/topbar";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const spaces = await getSpacesForCurrentUser();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar spaces={spaces} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar user={session.user} />
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  );
}
