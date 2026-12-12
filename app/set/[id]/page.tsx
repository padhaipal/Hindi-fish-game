import { notFound } from "next/navigation";
import SetJourney from "@/components/adventure/SetJourney";
import { LETTER_SETS } from "@/lib/letterSets";

// One static page per letter set (e.g. /set/ka-ba-ra-sa) — a deep link for the bot.
export function generateStaticParams() {
  return LETTER_SETS.map((s) => ({ id: s.id }));
}

export const dynamicParams = false;

export default async function SetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!LETTER_SETS.some((s) => s.id === id)) notFound();
  return <SetJourney setId={id} />;
}
