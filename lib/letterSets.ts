// ---------------------------------------------------------------------------
// LETTER SETS — adaptive journeys that teach a few letters together
// (components/adventure/SetJourney plays them).
// ---------------------------------------------------------------------------
// The journey starts as: a frog TEST for each letter (A, B, C, D), then the
// memory game (all letters), writing each letter, the word train, and a
// letter race (all letters). In every
// game the distractors are only the set's other letters.
//
// It adapts as the child plays (see nextQueue):
//   - frog right first time (no wrong stone, no timeout) → straight on.
//   - frog wrong → the frog game keeps going until it's right (it retries
//     itself, adding time), then a FISH game for that letter. Fish right first
//     time → on to the next letter; otherwise the fish keeps going until it's
//     right, then a BALLOON game for that letter.
//   - a letter that went wrong gets a frog RE-TEST after the next letter (or,
//     if no new letter is left, after the next game) — and the same rules
//     apply to the re-test. Letters right first time aren't repeated.
// So the journey can only end once every letter's latest frog test was right
// first time.
// ---------------------------------------------------------------------------

export type StopKind = "frog" | "fish" | "balloon" | "write" | "memory" | "train" | "race";

export interface SetStop {
  kind: StopKind;
  letterId?: string;
  // frog: "test" (first time) or "retest"; fish/balloon after a mistake: "fix"
  role?: "test" | "retest" | "fix";
}

export interface LetterSet {
  id: string; // URL: /set/<id>
  letters: string[]; // in teaching order
  words: string[]; // word-train word ids (lib/wordtrain/words.ts), in order
}

export const LETTER_SETS: LetterSet[] = [
  { id: "ka-ba-ra-sa", letters: ["ka", "ba", "ra", "sa"], words: ["kab", "bus", "ras", "sar"] },
];

export function getLetterSet(id: string): LetterSet | undefined {
  return LETTER_SETS.find((s) => s.id === id);
}

export const STOP_ICON: Record<StopKind, string> = {
  frog: "🐸",
  fish: "🐠",
  balloon: "🎈",
  write: "✏️",
  memory: "🧠",
  train: "🚂",
  race: "🏎️",
};

export function buildSetStops(set: LetterSet): SetStop[] {
  return [
    ...set.letters.map((id): SetStop => ({ kind: "frog", letterId: id, role: "test" })),
    { kind: "memory" },
    ...set.letters.map((id): SetStop => ({ kind: "write", letterId: id })),
    { kind: "train" },
    { kind: "race" },
  ];
}

// The queue after the stop at `pos` finished; `clean` = right first time.
export function nextQueue(queue: SetStop[], pos: number, clean: boolean): SetStop[] {
  const stop = queue[pos];
  if (clean || !stop.letterId) return queue;
  const q = [...queue];
  const id = stop.letterId;

  if (stop.kind === "frog") {
    // Practise straight away with a fish game…
    q.splice(pos + 1, 0, { kind: "fish", letterId: id, role: "fix" });
    // …and test the letter again after the next new letter (and its practice,
    // which is inserted right after that letter's frog), else after the next game.
    const nextNew = q.findIndex((s, i) => i > pos + 1 && s.kind === "frog" && s.role === "test");
    const at = nextNew >= 0 ? nextNew + 1 : Math.min(q.length, pos + 3);
    q.splice(at, 0, { kind: "frog", letterId: id, role: "retest" });
  } else if (stop.kind === "fish" && stop.role === "fix") {
    q.splice(pos + 1, 0, { kind: "balloon", letterId: id, role: "fix" });
  }
  return q;
}
