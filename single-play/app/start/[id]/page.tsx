import StarterGame from "@/components/starter/StarterGame";

// /start/<child id> — same game, child id in the path.
export default async function StartWithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StarterGame childId={decodeURIComponent(id)} />;
}
