import JugIcon from "./JugIcon";
import RugIcon from "./RugIcon";
import TopIcon from "./TopIcon";

// The picture for a word. A few words have no emoji that really looks like
// them, so those are drawn; every other word shows its emoji.
export default function WordPicture({ word, emoji, size }: { word: string; emoji: string; size: number }) {
  if (word === "jug") return <JugIcon size={size} />;
  if (word === "rug") return <RugIcon size={size} />;
  if (word === "top") return <TopIcon size={size} />;
  return <>{emoji}</>;
}
