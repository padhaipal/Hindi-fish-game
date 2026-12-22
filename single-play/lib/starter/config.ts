// ---------------------------------------------------------------------------
// STARTER GAME — every tunable number in one place.
// ---------------------------------------------------------------------------
// The starter game (/start) is a ~10 minute adaptive sequence a child plays
// BEFORE onboarding. It doubles as an ASER-style placement:
//   band 0 = beginner (below letters)   band 1 = letter   band 2 = word
//   band 3 = grade 1 text (paragraph)   band 4 = grade 2 text (story)
//
// All time limits and pass marks below are FIRST GUESSES. Tune them from the
// pilot (children tested with both the oral ASER and this game).
// ---------------------------------------------------------------------------

export type Band = 0 | 1 | 2 | 3 | 4;

export type GameKind =
  | "balloon" // pop balloons showing the heard letter (warm-up / beginner play)
  | "letterpic" // see + hear a letter, tap the picture whose word starts with it
  | "frog" // hear a letter, hop on the stone with it
  | "fish" // hear a letter, catch every fish carrying it
  | "wordpic" // read a word (no sound), tap its picture
  | "wordfish" // hear a word, catch every fish carrying it
  | "detective" // fill the missing letter / matra of a pictured word
  | "sentpic" // read a sentence (no sound), tap its picture
  | "truefalse" // 60 s: read sentences, tap ✓ or ✗
  | "builder" // put jumbled words in order to match a picture
  | "story" // read a short story, then answer questions with it hidden
  | "gapfill"; // 90 s: pick the word that fits each gap of a story

// Session clock (counts only while the page is visible).
export const SESSION_MS = 10 * 60 * 1000;
// No new round starts after this; the current one always finishes.
export const LAST_ROUND_START_MS = 9 * 60 * 1000;
// Letter games always show the target's picture at the top. In SCORED letter
// test rounds the letter itself is hidden unless this is true, so a child can't
// pass by matching shapes. (Warm-up and play rounds always show the letter.)
export const SHOW_LETTER_IN_TESTS = false;

// End the session as soon as the level is settled (true), or keep playing
// games at the child's level until the clock runs out (false).
export const END_WHEN_SETTLED = true;
// After this, play rounds avoid the long games (they can take ~1.5 min).
export const LONG_GAME_CUTOFF_MS = 8 * 60 * 1000;
export const LONG_GAMES: GameKind[] = ["story", "gapfill", "builder"];

// ---- Pass rules -------------------------------------------------------------
// Item-based rounds: pass if at least `passItems` of `items` are right (each
// within its time limit). Net-score rounds (truefalse, gapfill): pass if
// correct − wrong >= `passNet`.
export interface RoundRule {
  items: number; // items per round (net-score rounds: ignored, they're timed)
  passItems: number;
  itemMs: number; // time limit per item (0 = whole-round timer only)
  roundMs?: number; // whole-round time limit (net-score games, story reading)
  passNet?: number;
}

// Per game, per band (a game can appear at more than one band with different
// content and rules — e.g. true/false uses short sentences at band 3 and longer
// ones at band 4; builder uses longer sentences at band 4).
export const RULES: Record<string, RoundRule> = {
  // band 0/1 — letters
  "balloon@0": { items: 6, passItems: 0, itemMs: 0, roundMs: 50_000 },
  "balloon@1": { items: 6, passItems: 0, itemMs: 0, roundMs: 45_000 },
  "letterpic@0": { items: 5, passItems: 0, itemMs: 0 },
  "letterpic@1": { items: 5, passItems: 0, itemMs: 0 },
  "frog@0": { items: 5, passItems: 4, itemMs: 15_000 },
  "frog@1": { items: 5, passItems: 4, itemMs: 8_000 },
  "fish@0": { items: 4, passItems: 3, itemMs: 20_000 },
  "fish@1": { items: 5, passItems: 4, itemMs: 10_000 }, // 2 target fish per item
  // band 2 — words
  "wordpic@2": { items: 5, passItems: 4, itemMs: 8_000 },
  "wordfish@2": { items: 5, passItems: 4, itemMs: 14_000 }, // 3 target fish per item
  "detective@2": { items: 5, passItems: 4, itemMs: 15_000 },
  // band 3 — grade 1 sentences
  "sentpic@3": { items: 5, passItems: 4, itemMs: 15_000 },
  "truefalse@3": { items: 0, passItems: 0, itemMs: 0, roundMs: 60_000, passNet: 6 },
  "builder@3": { items: 4, passItems: 3, itemMs: 30_000 },
  // band 4 — grade 2 story
  "story@4": { items: 3, passItems: 2, itemMs: 20_000, roundMs: 60_000 }, // roundMs = reading limit
  "gapfill@4": { items: 0, passItems: 0, itemMs: 0, roundMs: 90_000, passNet: 5 },
  "truefalse@4": { items: 0, passItems: 0, itemMs: 0, roundMs: 60_000, passNet: 7 },
  "builder@4": { items: 3, passItems: 2, itemMs: 45_000 },
};

export function ruleFor(game: GameKind, band: Band): RoundRule {
  return RULES[`${game}@${band}`] ?? RULES[`${game}@${Math.max(1, band)}`] ?? { items: 5, passItems: 4, itemMs: 10_000 };
}

// ---- Which games test which band, and which are played for fun -------------
// Test rounds decide the level. "Play" rounds fill the rest of the 10 minutes
// at the child's level (they are still logged as evidence).
export const TEST_GAMES: Record<Exclude<Band, 0>, GameKind[]> = {
  1: ["frog", "fish"],
  2: ["wordpic", "wordfish"],
  3: ["sentpic", "truefalse", "builder"],
  4: ["story", "gapfill"],
};

export const PLAY_GAMES: Record<Band, GameKind[]> = {
  0: ["balloon", "letterpic", "fish", "frog"], // learning mode: the target letter is shown
  1: ["fish", "frog", "letterpic", "balloon", "wordfish"],
  2: ["wordfish", "wordpic", "detective"],
  3: ["sentpic", "builder", "truefalse", "detective"],
  4: ["story", "gapfill", "builder", "truefalse", "sentpic"],
};

// Guessing guard: a wrong answer faster than this is "too fast to have read".
export const GUESS_MS = 700;

// ---- Where the child goes at the end ----------------------------------------
export const BOT_URL = "https://wa.me/918528097842";
// The message the back button pre-fills in WhatsApp. {code} is replaced by the
// level code, e.g. "PPSTART-L3-H" (level 3, high confidence).
export const BOT_MESSAGE = "मैंने सारे खेल खेल लिए! 🎉 {code}";
export const END_VIDEO_SRC = "/videos/starter.mp4";
export const END_VIDEO_FALLBACK = "/videos/endgame.mp4";
