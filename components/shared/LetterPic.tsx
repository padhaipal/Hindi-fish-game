// The picture for a letter's word — a hand-drawn SVG where the emoji is wrong
// or missing, otherwise the letter's emoji. Every game shows letter pictures
// through this, so a picture only ever needs fixing in one place.

import type { CSSProperties, ReactElement } from "react";
import { getLetter } from "@/lib/letters";
import AnaarIcon from "@/components/shared/AnaarIcon";
import LattuIcon from "@/components/shared/LattuIcon";
import ThelaIcon from "@/components/shared/ThelaIcon";
import { AuratIcon, ImliIcon, JalebiIcon, OkhliIcon, ShatkonIcon, ThermosIcon } from "@/components/shared/letterIcons";

const ICONS: Record<string, (p: { size?: number }) => ReactElement> = {
  a: AnaarIcon,
  i: ImliIcon,
  o: OkhliIcon,
  au: AuratIcon,
  ja: JalebiIcon,
  tha: ThermosIcon,
  ttha: ThelaIcon,
  la: LattuIcon,
  shha: ShatkonIcon,
};

export function hasLetterIcon(letterId: string) {
  return letterId in ICONS;
}

export default function LetterPic({
  letterId,
  size,
  className,
  style,
}: {
  letterId: string;
  size: number; // px for the drawn pictures
  className?: string; // for the emoji fallback (sets its font-size)
  style?: CSSProperties;
}) {
  const Icon = ICONS[letterId];
  if (Icon) return <Icon size={size} />;
  return (
    <span className={className} style={style}>
      {getLetter(letterId).emoji}
    </span>
  );
}
