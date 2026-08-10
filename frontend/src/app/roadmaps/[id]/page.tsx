import { RoadmapTimeline } from "@/components/roadmaps/RoadmapTimeline";

export default async function RoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  return (
    <div className="py-12 px-6">
      <RoadmapTimeline roadmapId={resolvedParams.id} />
    </div>
  );
}
