import { getSpacesForCurrentUser } from "@/actions/space.actions";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export default async function DashboardPage() {
  const spaces = await getSpacesForCurrentUser();

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <DashboardContent spaces={spaces} />
    </div>
  );
}
