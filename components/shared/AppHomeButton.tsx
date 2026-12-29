"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OFFLINE_APP } from "@/lib/appMode";

// Offline app only: a small home button on every game page, so a child (or the
// field worker) can always get back to the main menu. Hidden on the menu itself.
export default function AppHomeButton() {
  const path = usePathname();
  if (!OFFLINE_APP || path === "/" || path === "") return null;
  return (
    <Link href="/" className="appHomeButton" aria-label="मुख्य मेनू">
      🏠
    </Link>
  );
}
