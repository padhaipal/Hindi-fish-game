import { notFound } from "next/navigation";
import RaceGame from "@/components/race/RaceGame";
import { LETTER_SETS } from "@/lib/letterSets";

// The letter race on its own for a letter set (e.g. /race/ka-ba-ra-sa) — a deep link for the bot.
export function generateStaticParams() {
  return LETTER_SETS.map((s) => ({ id: s.id }));
}

export const dynamicParams = false;

export default async function RacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const set = LETTER_SETS.find((s) => s.id === id);
  if (!set) notFound();
  return <RaceGame letterIds={set.letters} />;
}
