// ---------------------------------------------------------------------------
// STARTER GAME ENGINE — picks the next round and decides the reading level.
// ---------------------------------------------------------------------------
// Pure functions, no DOM, so it can be simulated (scripts/simulate-starter.ts).
//
// 1. WARM-UP: one easy balloon round (unscored) to teach "listen, then tap".
// 2. PLACEMENT: test rounds of ~5 items. The engine climbs while the child
//    passes; after a fail it gives a second round at the same band in a
//    DIFFERENT game, so one bad game never decides the level.
//      verdict(band) = PASS     if passed 2 rounds
//                      FAIL     if failed 2 rounds (and passed < 2)
//                      tentative/undecided otherwise
//    The level is SETTLED at L when band L is PASS (or L = 0) and band L+1 is
//    FAIL (or L = 4).
// 3. PLAY: the rest of the 10 minutes is spent on games at the child's level
//    (beginners: letter-learning games). Two failed play rounds in a row at a
//    test game of that band nudge the level down one.
//    With END_WHEN_SETTLED (the default) there is no play phase: the session
//    ends as soon as the level is settled.
// 4. DONE when the level is settled, or when the clock passes
//    LAST_ROUND_START_MS (the current round always finishes first).
// ---------------------------------------------------------------------------
import {
  END_WHEN_SETTLED,
  LONG_GAMES,
  LONG_GAME_CUTOFF_MS,
  Band,
  GameKind,
  LAST_ROUND_START_MS,
  PLAY_GAMES,
  TEST_GAMES,
} from "./config";

export type Role = "warmup" | "test" | "play";

export interface RoundSpec {
  game: GameKind;
  band: Band;
  role: Role;
  index: number; // 0-based round number in the session
}

export interface RoundRecord extends RoundSpec {
  pass: boolean | null; // null = unscored (warm-up, balloons)
  correct: number;
  wrong: number;
  total: number; // items attempted
  net?: number; // correct − wrong (timed games)
  ms: number; // how long the round took
  guessy?: boolean; // many too-fast wrong answers
}

export interface EngineState {
  rounds: RoundRecord[];
  settled: Band | null; // the placement result once decided
  playBand: Band | null; // band used for play rounds (can be nudged down)
  nudged: boolean;
}

export type Verdict = "PASS" | "FAIL" | "TPASS" | "TFAIL" | "MIXED" | "NONE";

export function initialState(): EngineState {
  return { rounds: [], settled: null, playBand: null, nudged: false };
}

// Scored rounds at a band (test rounds; play rounds of a test game count too).
function scored(state: EngineState, band: Band): RoundRecord[] {
  return state.rounds.filter(
    (r) => r.band === band && r.pass !== null && r.role !== "warmup" && (r.role === "test" || isTestGame(r.game, band))
  );
}

function isTestGame(game: GameKind, band: Band): boolean {
  return band > 0 && TEST_GAMES[band as 1 | 2 | 3 | 4].includes(game);
}

export function verdict(state: EngineState, band: Band): Verdict {
  const rs = scored(state, band);
  const p = rs.filter((r) => r.pass).length;
  const f = rs.length - p;
  if (p >= 2) return "PASS";
  if (f >= 2) return "FAIL";
  // A clean pass here plus a pass at a harder band confirms this band.
  if (p === 1 && f === 0 && band < 4 && higherPass(state, band)) return "PASS";
  if (p === 1 && f === 0) return "TPASS";
  if (f === 1 && p === 0) return "TFAIL";
  if (p === 1 && f === 1) return "MIXED";
  return "NONE";
}

function higherPass(state: EngineState, band: Band): boolean {
  for (let b = band + 1; b <= 4; b++) if (scored(state, b as Band).some((r) => r.pass)) return true;
  return false;
}

// Highest band with at least one pass that hasn't been ruled out.
function topBand(state: EngineState): Band {
  for (let b = 4; b >= 1; b--) {
    const v = verdict(state, b as Band);
    if (v === "PASS" || v === "TPASS" || v === "MIXED") return b as Band;
  }
  return 0;
}

// Placement step: either the band to test next, or the settled level.
export function placement(state: EngineState): { test: Band } | { level: Band } {
  const top = topBand(state);
  if (top < 4 && verdict(state, (top + 1) as Band) !== "FAIL") return { test: (top + 1) as Band };
  if (top === 0) return { level: 0 };
  if (verdict(state, top) === "PASS") return { level: top };
  return { test: top };
}

// The reported level + confidence: H(igh) / M(edium) / L(ow).
export function result(state: EngineState): { level: Band; confidence: "H" | "M" | "L"; settled: boolean } {
  if (state.settled === null) {
    return { level: topBand(state), confidence: "L", settled: false };
  }
  let mixed = false;
  for (let b = 1; b <= 4; b++) {
    const rs = scored(state, b as Band);
    if (rs.some((r) => r.pass) && rs.some((r) => !r.pass)) mixed = true;
  }
  const level = state.nudged && state.playBand !== null ? state.playBand : state.settled;
  return { level, confidence: mixed || state.nudged ? "M" : "H", settled: true };
}

export function levelCode(state: EngineState): string {
  const r = result(state);
  return `PPSTART-L${r.level}-${r.confidence}`;
}

// ---- choosing games ---------------------------------------------------------
type Rng = () => number;

function pick<T>(xs: T[], rng: Rng): T {
  return xs[Math.floor(rng() * xs.length)];
}

function chooseGame(state: EngineState, candidates: GameKind[], rng: Rng, preferUnusedAt?: Band): GameKind {
  const last = state.rounds[state.rounds.length - 1]?.game;
  let pool = candidates.filter((g) => g !== last);
  if (pool.length === 0) pool = candidates;
  if (preferUnusedAt !== undefined) {
    const usedHere = new Set(state.rounds.filter((r) => r.band === preferUnusedAt && r.role === "test").map((r) => r.game));
    const fresh = pool.filter((g) => !usedHere.has(g));
    if (fresh.length) pool = fresh;
  }
  const count = (g: GameKind) => state.rounds.filter((r) => r.game === g).length;
  const least = Math.min(...pool.map(count));
  return pick(pool.filter((g) => count(g) === least), rng);
}

// Decide the next round, or null when the session is over. May update
// state.settled / state.playBand (returns a new state object).
export function nextRound(
  state: EngineState,
  elapsedMs: number,
  rng: Rng = Math.random
): { state: EngineState; spec: RoundSpec | null } {
  const index = state.rounds.length;
  if (elapsedMs >= LAST_ROUND_START_MS) return { state, spec: null };

  if (index === 0) {
    return { state, spec: { game: "balloon", band: 1, role: "warmup", index } };
  }

  let s = state;
  if (s.settled === null) {
    const p = placement(s);
    if ("test" in p) {
      const band = p.test as 1 | 2 | 3 | 4;
      const game = chooseGame(s, TEST_GAMES[band], rng, band);
      return { state: s, spec: { game, band, role: "test", index } };
    }
    s = { ...s, settled: p.level, playBand: p.level };
    if (END_WHEN_SETTLED) return { state: s, spec: null };
  }
  if (END_WHEN_SETTLED) return { state: s, spec: null };

  const band = s.playBand ?? 0;
  // Near the end, prefer short games so the session doesn't overrun.
  let pool = PLAY_GAMES[band];
  if (elapsedMs >= LONG_GAME_CUTOFF_MS) {
    const short = pool.filter((g) => !LONG_GAMES.includes(g));
    if (short.length) pool = short;
  }
  const game = chooseGame(s, pool, rng);
  // A game played above its own band keeps its own content level
  // (e.g. "detective" in a band-3 session uses band-2 words).
  const natural = naturalBand(game, band);
  return { state: s, spec: { game, band: natural, role: "play", index } };
}

export function naturalBand(game: GameKind, band: Band): Band {
  switch (game) {
    case "balloon":
    case "letterpic":
    case "frog":
    case "fish":
      return band === 0 ? 0 : 1;
    case "wordpic":
    case "wordfish":
    case "detective":
      return 2;
    case "sentpic":
      return 3;
    case "truefalse":
    case "builder":
      return band >= 4 ? 4 : 3;
    case "story":
    case "gapfill":
      return 4;
  }
}

// Store a finished round; applies the play-phase nudge.
export function recordRound(state: EngineState, rec: RoundRecord): EngineState {
  const s: EngineState = { ...state, rounds: [...state.rounds, rec] };
  if (rec.role === "play" && s.playBand !== null && s.playBand > 0 && rec.band === s.playBand && isTestGame(rec.game, s.playBand)) {
    const recent = s.rounds.filter((r) => r.role === "play" && r.band === s.playBand && isTestGame(r.game, s.playBand!) && r.pass !== null);
    const lastTwo = recent.slice(-2);
    if (lastTwo.length === 2 && lastTwo.every((r) => !r.pass)) {
      s.playBand = (s.playBand - 1) as Band;
      s.nudged = true;
    }
  }
  return s;
}
