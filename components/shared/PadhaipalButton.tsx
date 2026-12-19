import Link from "next/link";
import { OFFLINE_APP } from "@/lib/appMode";

// The big end-of-game button. On the website it goes back to the PadhaiPal
// WhatsApp bot; in the offline app (no bot) it goes to the games' main menu.
const PADHAIPAL_URL = "https://wa.me/918528097842";

export default function PadhaipalButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  if (OFFLINE_APP) {
    return (
      <Link className="bigButton" href="/" onClick={onClick}>
        🏠 मुख्य मेनू
      </Link>
    );
  }
  return (
    <a className="bigButton" href={PADHAIPAL_URL} onClick={onClick}>
      {children}
    </a>
  );
}
