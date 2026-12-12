// ---------------------------------------------------------------------------
// LETTER SETS — journeys that teach a few letters together, with spaced
// repetition (components/adventure/SetJourney plays them).
// ---------------------------------------------------------------------------
// Each new letter is introduced with all four games (frog → fish → balloon →
// write), with distractors drawn ONLY from the set, and earlier letters come
// back in short reviews between the introductions. Then mixed games (balloon,
// memory, writing, word train) use all the letters, and a strict FINAL CHECK
// asks for each letter once more (frog game, shuffled order).
//
// Mastery: frog and fish start at 20s and add 5s after each failed try. A game
// passed only after a failure is played again at 20s a few stops later; in the
// final check, a single wrong stone or a timeout sends that letter's check back
// to the end. So the journey can only end once every letter has been picked out
// first time, at 20s, among the other letters of the set.
// ---------------------------------------------------------------------------

export type StopKind = "frog" | "fish" | "balloon" | "write" | "memory" | "train";

export interface SetStop {
  kind: StopKind;
  letterId?: string; // the target letter (single-letter stops)
  targets?: string[]; // balloon: one target per pop (mixed review)
  check?: boolean; // part of the final check (a replay goes to the very end)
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
};

function shuffled<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// The flow for a 4-letter set [A, B, C, D]:
//   A: frog fish balloon write      B: frog fish balloon write
//   review: frog A, frog B
//   C: frog fish balloon write
//   review: fish A, fish B, fish C
//   D: frog fish balloon write
//   review: frog C, frog D
//   balloon (one of each letter) · memory (all 4) · write A B C D · word train
//   final check: frog for each letter, shuffled
export function buildSetStops(set: LetterSet): SetStop[] {
  const [A, B, C, D] = set.letters;
  const intro = (id: string): SetStop[] => [
    { kind: "frog", letterId: id },
    { kind: "fish", letterId: id },
    { kind: "balloon", letterId: id },
    { kind: "write", letterId: id },
  ];
  return [
    ...intro(A),
    ...intro(B),
    { kind: "frog", letterId: A },
    { kind: "frog", letterId: B },
    ...intro(C),
    { kind: "fish", letterId: A },
    { kind: "fish", letterId: B },
    { kind: "fish", letterId: C },
    ...intro(D),
    { kind: "frog", letterId: C },
    { kind: "frog", letterId: D },
    { kind: "balloon", targets: shuffled(set.letters) },
    { kind: "memory" },
    ...set.letters.map((id): SetStop => ({ kind: "write", letterId: id })),
    { kind: "train" },
    ...shuffled(set.letters).map((id): SetStop => ({ kind: "frog", letterId: id, check: true })),
  ];
}
