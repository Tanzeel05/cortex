import { notFound } from "next/navigation";
import { getSpaceData } from "@/actions/space.actions";
import { SpaceView } from "@/components/space/space-view";

export default async function SpacePage({ params }: { params: Promise<{ spaceId: string }> }) {
  const { spaceId } = await params;
  const data = await getSpaceData(spaceId);
  if (!data) notFound();

  return <SpaceView space={data.space} documents={data.documents} conversations={data.conversations} />;
}
