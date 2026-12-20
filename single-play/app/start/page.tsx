import StarterGame from "@/components/starter/StarterGame";

// The adaptive starter game. The child id comes from the link: /start?id=<id>
// (also ?u= / ?uid= / ?child=) or /start/<id>.
export default function StartPage() {
  return <StarterGame />;
}
